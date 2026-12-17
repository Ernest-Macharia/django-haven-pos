from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient
from io import StringIO
from unittest.mock import patch

from .models import Hotel, HotelSettings, Product, RegisterShift, Sale, SaleLine, StaffProfile, StockMovement


class HotelPosFlowTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.hotel = Hotel.objects.create(name='Test Hotel', code='TEST-ONE')
        self.manager = User.objects.create_user(username='manager', password='a-strong-password')
        StaffProfile.objects.create(user=self.manager, hotel=self.hotel, display_name='Hotel Manager', role=StaffProfile.Role.MANAGER,
                                    permissions=['manage_catalog', 'adjust_stock', 'resolve_sales', 'manage_settings', 'manage_staff', 'view_all_sales'])
        self.cashier = User.objects.create_user(username='cashier', password='a-strong-password')
        StaffProfile.objects.create(user=self.cashier, hotel=self.hotel, display_name='Hotel Cashier', role=StaffProfile.Role.CASHIER)
        HotelSettings.objects.create(hotel=self.hotel, tax_rate=16, name='Test Hotel')
        RegisterShift.objects.create(hotel=self.hotel, is_open=True)
        self.client = APIClient()
        self.client.force_authenticate(self.manager)
        self.product = Product.objects.create(hotel=self.hotel, name='Tea', category=Product.Category.FOOD, price=100, stock=5)

    def test_checkout_uses_item_tax_saves_receipt_details_and_audits_stock(self):
        settings = HotelSettings.objects.get(hotel=self.hotel)
        settings.address = 'Main Street'
        settings.business_pin = 'P123456'
        settings.save()
        self.product.tax_rate = 0
        self.product.save()

        response = self.client.post('/api/sales', {'items': [{'id': self.product.pk, 'qty': 2}], 'payment': Sale.Payment.CASH}, format='json')

        self.assertEqual(response.status_code, 201)
        sale = Sale.objects.get()
        self.assertEqual((sale.subtotal, sale.tax, sale.total), (200, 0, 200))
        self.assertEqual(sale.hotel_address, 'Main Street')
        self.assertEqual(sale.hotel_business_pin, 'P123456')
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)
        movement = StockMovement.objects.get(kind=StockMovement.Kind.SALE)
        self.assertEqual((movement.delta, movement.previous_stock, movement.new_stock), (-2, 5, 3))
        self.assertEqual(SaleLine.objects.get().tax_rate, 0)

    def test_product_admin_add_delete_is_reflected_by_catalog_endpoint(self):
        added = Product.objects.create(hotel=self.hotel, name='Juice', category=Product.Category.BEVERAGES, price=250, stock=8)
        response = self.client.get('/api/products/list')
        self.assertIn(added.pk, [item['id'] for item in response.data['products']])

        added.delete()
        response = self.client.get('/api/products/list')
        self.assertNotIn(added.pk, [item['id'] for item in response.data['products']])

    def test_administrator_can_add_product_through_catalog_api(self):
        response = self.client.post('/api/products', {
            'name': 'Ugali', 'category': 'Food', 'price': 50, 'stock': 20,
            'desc': 'Hotel item', 'icon': '🍽️', 'color': 'peach', 'photo': 'ugali',
            'taxRate': None,
        }, format='json')

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['product']['name'], 'Ugali')
        self.assertEqual(response.data['product']['photo'], 'ugali')

    def test_stock_adjustment_requires_reason_and_records_staff(self):
        invalid = self.client.patch(f'/api/products/{self.product.pk}/stock', {'delta': 1}, format='json')
        self.assertEqual(invalid.status_code, 400)
        response = self.client.patch(f'/api/products/{self.product.pk}/stock', {'delta': 2, 'reason': 'Delivery received'}, format='json')
        self.assertEqual(response.status_code, 200)
        movement = StockMovement.objects.get(kind=StockMovement.Kind.ADJUSTMENT)
        self.assertEqual(movement.created_by, self.manager)
        self.assertEqual((movement.delta, movement.previous_stock, movement.new_stock), (2, 5, 7))

    def test_only_manager_can_void_and_resolution_is_one_time(self):
        Sale.objects.create(hotel=self.hotel, reference='HV-TEST123', created_by=self.manager, staff_name='Hotel Manager', payment=Sale.Payment.CASH,
                            subtotal=100, tax=16, tax_rate=16, total=116, hotel_name='Test Hotel')
        self.client.force_authenticate(self.cashier)
        denied = self.client.post('/api/sales/HV-TEST123/resolve', {'action': 'void', 'reason': 'Wrong item'}, format='json')
        self.assertEqual(denied.status_code, 403)

        self.client.force_authenticate(self.manager)
        approved = self.client.post('/api/sales/HV-TEST123/resolve', {'action': 'void', 'reason': 'Wrong item'}, format='json')
        self.assertEqual(approved.status_code, 200)
        self.assertEqual(approved.data['sale']['status'], Sale.Status.VOIDED)
        repeated = self.client.post('/api/sales/HV-TEST123/resolve', {'action': 'refund', 'reason': 'Customer request'}, format='json')
        self.assertEqual(repeated.status_code, 409)

    def test_product_delete_is_hidden_from_staff_until_admin_grants_it(self):
        self.assertEqual(self.client.delete(f'/api/products/{self.product.pk}/delete', {}).status_code, 403)
        cashier_profile_id = StaffProfile.objects.get(user=self.cashier).pk
        manager_cannot_grant = self.client.patch(f'/api/staff/{cashier_profile_id}', {'permissions': ['delete_products']}, format='json')
        self.assertEqual(manager_cannot_grant.status_code, 403)

        self.client.force_authenticate(self.cashier)
        denied = self.client.delete(f'/api/products/{self.product.pk}/delete', {})
        self.assertEqual(denied.status_code, 403)

        User = get_user_model()
        administrator = User.objects.create_user(username='admin', password='a-strong-password', is_staff=True)
        StaffProfile.objects.create(user=administrator, hotel=self.hotel, display_name='Hotel Administrator', role=StaffProfile.Role.ADMINISTRATOR)
        self.client.force_authenticate(administrator)
        granted = self.client.patch(f'/api/staff/{cashier_profile_id}',
                                    {'permissions': ['delete_products']}, format='json')
        self.assertEqual(granted.status_code, 200)

        self.client.force_authenticate(get_user_model().objects.get(pk=self.cashier.pk))
        deleted = self.client.delete(f'/api/products/{self.product.pk}/delete', {})
        self.assertEqual(deleted.status_code, 200)
        self.product.refresh_from_db()
        self.assertFalse(self.product.active)

    def test_cashier_defaults_are_limited_to_sales_and_read_only_catalog(self):
        self.client.force_authenticate(self.cashier)
        self.assertEqual(self.client.post('/api/products', {'name': 'Coffee', 'category': 'Beverages', 'price': 200}, format='json').status_code, 403)
        self.assertEqual(self.client.patch(f'/api/products/{self.product.pk}/stock', {'delta': 1, 'reason': 'Delivery'}, format='json').status_code, 403)
        self.assertEqual(self.client.put('/api/settings', {'name': 'New name', 'taxRate': 16}, format='json').status_code, 403)
        self.assertEqual(self.client.put('/api/shift', {'open': False}, format='json').status_code, 403)
        self.assertEqual(self.client.post('/api/staff', {'name': 'Another User', 'username': 'another', 'password': 'a-strong-password', 'role': 'Cashier'}, format='json').status_code, 403)
        bootstrap = self.client.get('/api/bootstrap')
        self.assertEqual(bootstrap.data['team'], [])

    def test_platform_superuser_bootstrap_is_idempotent_and_does_not_reset_password(self):
        values = {
            'PLATFORM_SUPERUSER_USERNAME': 'platform-owner',
            'PLATFORM_SUPERUSER_EMAIL': 'platform@example.com',
            'PLATFORM_SUPERUSER_PASSWORD': 'long-unique-platform-password-2030',
        }
        with patch.dict('os.environ', values):
            call_command('bootstrap_platform_superuser', stdout=StringIO())

        platform_user = get_user_model().objects.get(username='platform-owner')
        self.assertTrue(platform_user.is_superuser)
        self.assertTrue(platform_user.is_staff)
        original_password = values['PLATFORM_SUPERUSER_PASSWORD']

        values['PLATFORM_SUPERUSER_PASSWORD'] = 'another-long-unique-password-2030'
        with patch.dict('os.environ', values):
            call_command('bootstrap_platform_superuser', stdout=StringIO())

        platform_user.refresh_from_db()
        self.assertTrue(platform_user.check_password(original_password))
