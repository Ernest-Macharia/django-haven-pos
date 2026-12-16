import json
import re
import secrets
import uuid
from datetime import datetime
from decimal import Decimal, InvalidOperation

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.db import transaction
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_POST
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .models import Hotel, HotelSettings, Product, RegisterShift, Sale, SaleLine, StaffProfile, StockMovement

User = get_user_model()
MANAGERS = (StaffProfile.Role.ADMINISTRATOR, StaffProfile.Role.MANAGER)
PERMISSIONS = {
    'manage_catalog', 'delete_products', 'adjust_stock', 'resolve_sales',
    'manage_settings', 'manage_staff', 'manage_shift', 'view_all_sales',
}


def is_admin(user):
    return user.is_superuser or (hasattr(user, 'staff_profile') and user.staff_profile.role == StaffProfile.Role.ADMINISTRATOR)


def has_permission(user, permission):
    if is_admin(user):
        return True
    return hasattr(user, 'staff_profile') and permission in user.staff_profile.permissions


def user_hotel(user):
    return user.staff_profile.hotel


def local_username_exists(username):
    return User.objects.filter(username__iexact=username).exists() or User.objects.filter(username__iendswith=f'__{username}').exists()


@require_GET
def health(request):
    return JsonResponse({'ok': True, 'framework': 'django'})


def json_body(request):
    try:
        return json.loads(request.body or b'{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return {}


def user_data(user):
    if not user.is_authenticated:
        return None
    profile = getattr(user, 'staff_profile', None)
    if profile is None:
        return None
    prefix = f'{profile.hotel.code.lower()}__'
    username = user.get_username()
    if username.lower().startswith(prefix):
        username = username[len(prefix):]
    return {'id': profile.pk, 'username': username, 'name': profile.display_name, 'role': profile.role, 'active': user.is_active,
            'isAdmin': is_admin(user), 'permissions': profile.permissions, 'hotelCode': profile.hotel.code, 'hotelName': profile.hotel.settings.name}


@ensure_csrf_cookie
@require_GET
def auth_status(request):
    active_staff = request.user.is_authenticated and user_data(request.user) is not None
    has_staff = StaffProfile.objects.exists()
    return JsonResponse({'authenticated': active_staff, 'needsSetup': not has_staff, 'canRegisterHotel': True,
                         'user': user_data(request.user) if active_staff else None, 'csrfToken': get_token(request)})


@csrf_protect
@require_POST
def register_hotel(request):
    return create_hotel_account(request, json_body(request))


def create_hotel_account(request, data):
    hotel_name = str(data.get('hotelName', data.get('hotel', ''))).strip()
    location = str(data.get('location', '')).strip()
    username = str(data.get('username', '')).strip().lower()
    display_name = str(data.get('name', '')).strip()
    password = str(data.get('password', ''))
    if not hotel_name or len(hotel_name) > 160:
        return JsonResponse({'error': 'Enter the hotel or business name.'}, status=400)
    if not re.fullmatch(r'[a-z0-9_.-]{3,50}', username):
        return JsonResponse({'error': 'Choose a username with at least 3 letters or numbers.'}, status=400)
    if len(password) < 8:
        return JsonResponse({'error': 'Use a password with at least 8 characters.'}, status=400)
    if not display_name:
        return JsonResponse({'error': 'Enter the administrator’s name.'}, status=400)
    if local_username_exists(username):
        return JsonResponse({'error': 'That username is already in use. Choose a unique username.'}, status=409)
    with transaction.atomic():
        code = f'HTL-{secrets.token_hex(3).upper()}'
        while Hotel.objects.filter(code=code).exists():
            code = f'HTL-{secrets.token_hex(3).upper()}'
        hotel = Hotel.objects.create(name=hotel_name, code=code)
        user = User.objects.create_user(username=username, password=password, first_name=display_name, is_staff=True)
        StaffProfile.objects.create(user=user, hotel=hotel, display_name=display_name[:120], role=StaffProfile.Role.ADMINISTRATOR)
        HotelSettings.objects.create(hotel=hotel, name=hotel_name, location=location[:160] or 'Nairobi, Kenya')
        RegisterShift.objects.create(hotel=hotel, is_open=False)
    login(request, user)
    return JsonResponse({'user': user_data(user), 'hotelCode': code}, status=201)


@csrf_protect
@require_POST
def auth_setup(request):
    data = json_body(request)
    data.setdefault('hotelName', 'The Haven Hotel')
    return create_hotel_account(request, data)


@csrf_protect
@require_POST
def auth_login(request):
    data = json_body(request)
    local_username = str(data.get('username', '')).strip().lower()
    password = str(data.get('password', ''))
    candidates = User.objects.filter(username__iexact=local_username)
    candidates = candidates | User.objects.filter(username__iendswith=f'__{local_username}', staff_profile__isnull=False)
    matching_users = [authenticate(request, username=candidate.username, password=password)
                      for candidate in candidates.distinct()]
    matching_users = [user for user in matching_users if user and user.is_active and hasattr(user, 'staff_profile')]
    if len(matching_users) != 1:
        error = 'Username or password is incorrect.' if not matching_users else 'More than one account matches those credentials. Contact your hotel administrator to make usernames unique.'
        return JsonResponse({'error': error}, status=400)
    user = matching_users[0]
    login(request, user)
    return JsonResponse({'user': user_data(user)})


@csrf_protect
@require_POST
def auth_logout(request):
    if request.user.is_authenticated and hasattr(request.user, 'staff_profile'):
        shift = RegisterShift.objects.filter(hotel=request.user.staff_profile.hotel, is_open=True).first()
        if shift:
            shift.is_open = False
            shift.closed_at = timezone.now()
            shift.save(update_fields=['is_open', 'closed_at'])
    logout(request)
    return JsonResponse({'ok': True})


def ensure_defaults(hotel):
    HotelSettings.objects.get_or_create(hotel=hotel, defaults={'name': hotel.name})
    RegisterShift.objects.get_or_create(hotel=hotel, defaults={'is_open': False})


def settings_data(hotel):
    settings, _ = HotelSettings.objects.get_or_create(hotel=hotel, defaults={'name': hotel.name})
    return {'name': settings.name, 'location': settings.location, 'taxRate': float(settings.tax_rate), 'taxEnabled': settings.tax_enabled, 'currency': settings.currency,
            'businessPin': settings.business_pin, 'address': settings.address, 'phone': settings.phone, 'receiptFooter': settings.receipt_footer,
            'hotelCode': hotel.code}


def product_data(product):
    return {'id': product.pk, 'name': product.name, 'category': product.category, 'price': product.price,
            'desc': product.description, 'icon': product.icon, 'color': product.color, 'photo': product.photo, 'tag': product.tag, 'stock': product.stock,
            'taxRate': float(product.tax_rate) if product.tax_rate is not None else None,
            'updatedAt': product.updated_at.isoformat() if product.updated_at else None}


def staff_data(profile):
    prefix = f'{profile.hotel.code.lower()}__'
    username = profile.user.username[len(prefix):] if profile.user.username.lower().startswith(prefix) else profile.user.username
    return {'id': profile.pk, 'name': profile.display_name, 'role': profile.role, 'active': profile.user.is_active, 'username': username, 'permissions': profile.permissions}


def shift_data(hotel):
    shift, _ = RegisterShift.objects.get_or_create(hotel=hotel, defaults={'is_open': False})
    return {'open': shift.is_open, 'startedAt': shift.started_at.isoformat() if shift.started_at else None, 'closedAt': shift.closed_at.isoformat() if shift.closed_at else None}


def sale_data(sale):
    lines = list(sale.items.all())
    tax_groups = {}
    for line in lines:
        rate = float(line.tax_rate)
        tax_groups[rate] = tax_groups.get(rate, 0) + line.tax_amount
    if sale.tax == 0:
        tax_groups = {}
    elif sum(tax_groups.values()) != sale.tax:
        tax_groups = {float(sale.tax_rate): sale.tax}
    return {
        'id': sale.reference,
        'items': [{'id': line.product_id, 'name': line.product_name, 'qty': line.quantity, 'price': line.unit_price,
                   'taxRate': float(line.tax_rate), 'tax': line.tax_amount} for line in lines],
        'subtotal': sale.subtotal, 'tax': sale.tax, 'taxRate': float(sale.tax_rate), 'total': sale.total,
        'payment': sale.payment, 'staff': sale.staff_name,
        'taxBreakdown': [{'rate': rate, 'amount': amount} for rate, amount in sorted(tax_groups.items())],
        'hotel': {'name': sale.hotel_name, 'location': sale.hotel_location, 'currency': sale.currency,
                  'businessPin': sale.hotel_business_pin, 'address': sale.hotel_address, 'phone': sale.hotel_phone, 'receiptFooter': sale.receipt_footer},
        'status': sale.status, 'resolutionReason': sale.resolution_reason,
        'resolvedAt': sale.resolved_at.isoformat() if sale.resolved_at else None,
        'resolvedBy': (sale.resolved_by.staff_profile.display_name if sale.resolved_by and hasattr(sale.resolved_by, 'staff_profile') else sale.resolved_by.get_username() if sale.resolved_by else None),
        'date': sale.created_at.isoformat(),
    }


def stock_movement_data(movement):
    staff = 'System'
    if movement.created_by:
        staff = movement.created_by.staff_profile.display_name if hasattr(movement.created_by, 'staff_profile') else movement.created_by.get_username()
    return {'id': movement.pk, 'product': movement.product_name, 'kind': movement.kind, 'delta': movement.delta,
            'previousStock': movement.previous_stock, 'newStock': movement.new_stock, 'reason': movement.reason,
            'staff': staff,
            'saleId': movement.sale.reference if movement.sale else None, 'date': movement.created_at.isoformat()}


def bootstrap_data(request):
    hotel = user_hotel(request.user)
    ensure_defaults(hotel)
    sales = Sale.objects.filter(hotel=hotel).prefetch_related('items')
    profile = request.user.staff_profile
    if not has_permission(request.user, 'view_all_sales'):
        sales = sales.filter(created_by=request.user)
    return {
        'products': [product_data(p) for p in Product.objects.filter(hotel=hotel, active=True)],
        'sales': [sale_data(s) for s in sales[:500]],
        'team': [staff_data(p) for p in StaffProfile.objects.filter(hotel=hotel).select_related('user').order_by('display_name')] if has_permission(request.user, 'manage_staff') else [],
        'settings': settings_data(hotel), 'shift': shift_data(hotel), 'currentUser': user_data(request.user),
        'stockMovements': [stock_movement_data(m) for m in StockMovement.objects.filter(hotel=hotel).select_related('created_by', 'sale')[:100]] if has_permission(request.user, 'adjust_stock') else [],
    }


@api_view(['GET'])
def bootstrap(request):
    return Response(bootstrap_data(request))


@api_view(['GET'])
def list_products(request):
    hotel = user_hotel(request.user)
    return Response({'products': [product_data(product) for product in Product.objects.filter(hotel=hotel, active=True)]})


@api_view(['GET'])
def stock_movements(request):
    if not has_permission(request.user, 'adjust_stock'):
        return Response({'error': 'You do not have permission to view stock history.'}, status=403)
    hotel = user_hotel(request.user)
    return Response({'stockMovements': [stock_movement_data(m) for m in StockMovement.objects.filter(hotel=hotel).select_related('created_by', 'sale')[:200]]})


@api_view(['POST'])
def import_legacy(request):
    if not is_admin(request.user):
        return Response({'error': 'Only a manager can import existing browser data.'}, status=403)
    hotel = user_hotel(request.user)
    if hotel.code != 'HAVEN-LEGACY':
        return Response(bootstrap_data(request))
    ensure_defaults(hotel)
    with transaction.atomic():
        settings = HotelSettings.objects.select_for_update().get(hotel=hotel)
        if settings.legacy_imported:
            return Response(bootstrap_data(request))
        local_products = request.data.get('products')
        if isinstance(local_products, list):
            for item in local_products:
                product_id = item.get('id')
                if not product_id or not item.get('name'):
                    continue
                category = {'Kitchen': 'Food', 'Bar': 'Beverages'}.get(item.get('category'), item.get('category', 'Food'))
                if category not in Product.Category.values:
                    continue
                Product.objects.update_or_create(hotel=hotel, pk=product_id, defaults={
                    'name': str(item['name'])[:140], 'category': category,
                    'price': max(0, int(item.get('price', 0))), 'description': str(item.get('desc', ''))[:240],
                    'icon': str(item.get('icon', '✳'))[:20], 'color': str(item.get('color', 'sage'))[:20],
                    'photo': item.get('photo', '') if item.get('photo', '') in Product.Photo.values else '',
                    'tag': str(item.get('tag', ''))[:40], 'stock': item.get('stock'),
                })
        local_settings = request.data.get('settings') or {}
        if local_settings.get('name'):
            settings.name = str(local_settings['name'])[:160]
            settings.location = str(local_settings.get('location', ''))[:160]
            settings.tax_rate = Decimal(str(local_settings.get('taxRate', 16)))
            settings.tax_enabled = bool(local_settings.get('taxEnabled', False))
            settings.currency = str(local_settings.get('currency', 'KSh'))[:8]
            settings.save()
        for person in request.data.get('team', []):
            name = str(person.get('name', '')).strip()
            if not name or StaffProfile.objects.filter(hotel=hotel, display_name=name).exists():
                continue
            username = f"legacy_{person.get('id', uuid.uuid4().hex[:8])}"[:50]
            # Browser-only staff profiles had no credentials; keep them inactive until an administrator recreates them with a password.
            user = User.objects.create(username=username, is_active=False)
            user.set_unusable_password()
            user.save()
            role = person.get('role') if person.get('role') in StaffProfile.Role.values else StaffProfile.Role.CASHIER
            StaffProfile.objects.create(user=user, hotel=hotel, display_name=name[:120], role=role)
        for old_sale in request.data.get('sales', []):
            reference = str(old_sale.get('id') or f"HV-{uuid.uuid4().hex[:7]}")[:20]
            if Sale.objects.filter(hotel=hotel, reference=reference).exists():
                continue
            receipt_hotel = old_sale.get('hotel') or {}
            sale = Sale.objects.create(hotel=hotel,
                reference=reference, staff_name=str(old_sale.get('staff') or 'Imported sale')[:120],
                payment=({'M-Pesa': Sale.Payment.MPESA_MOBILE, 'Card': 'Legacy Card'}.get(old_sale.get('payment')) or (old_sale.get('payment') if old_sale.get('payment') in Sale.Payment.values else Sale.Payment.CASH)),
                subtotal=max(0, int(old_sale.get('subtotal', 0))), tax=max(0, int(old_sale.get('tax', 0))),
                tax_rate=Decimal(str(old_sale.get('taxRate', 16))), total=max(0, int(old_sale.get('total', 0))),
                hotel_name=str(receipt_hotel.get('name') or settings.name)[:160], hotel_location=str(receipt_hotel.get('location') or settings.location)[:160],
                currency=str(receipt_hotel.get('currency') or settings.currency)[:8], created_by=request.user,
                hotel_business_pin=str(receipt_hotel.get('businessPin', ''))[:30], hotel_address=str(receipt_hotel.get('address', ''))[:240],
                hotel_phone=str(receipt_hotel.get('phone', ''))[:40], receipt_footer=str(receipt_hotel.get('receiptFooter', ''))[:240],
            )
            old_date = parse_datetime(str(old_sale.get('date', '')))
            if old_date:
                Sale.objects.filter(pk=sale.pk).update(created_at=old_date)
            for item in old_sale.get('items', []):
                SaleLine.objects.create(sale=sale, product=Product.objects.filter(hotel=hotel, pk=item.get('id')).first(),
                                        product_name=str(item.get('name', 'Item'))[:140], quantity=max(1, int(item.get('qty', 1))),
                                        unit_price=max(0, int(item.get('price', 0))), tax_rate=Decimal(str(old_sale.get('taxRate', 16))))
        old_shift = request.data.get('shift') or {}
        shift = RegisterShift.objects.get(hotel=hotel)
        if 'open' in old_shift:
            shift.is_open = bool(old_shift['open'])
            shift.save(update_fields=['is_open'])
        settings.legacy_imported = True
        settings.save(update_fields=['legacy_imported'])
    return Response(bootstrap_data(request))


@api_view(['POST'])
def create_sale(request):
    if request.data.get('payment') not in Sale.Payment.values:
        return Response({'error': 'Choose a valid payment method.'}, status=400)
    lines = request.data.get('items')
    if not isinstance(lines, list) or not lines:
        return Response({'error': 'Add at least one item to the sale.'}, status=400)
    hotel = user_hotel(request.user)
    ensure_defaults(hotel)
    try:
        with transaction.atomic():
            shift = RegisterShift.objects.select_for_update().get(hotel=hotel)
            if not shift.is_open:
                return Response({'error': 'Start your shift before completing a sale.'}, status=409)
            resolved = []
            subtotal = 0
            for line in sorted(lines, key=lambda item: int(item.get('id', 0))):
                quantity = int(line.get('qty', 0))
                if quantity < 1:
                    return Response({'error': 'Sale quantities must be greater than zero.'}, status=400)
                product = Product.objects.select_for_update().filter(hotel=hotel, pk=int(line['id']), active=True).first()
                if not product:
                    return Response({'error': 'An item in this sale is no longer available.'}, status=404)
                if product.stock is not None and product.stock < quantity:
                    return Response({'error': f'Not enough stock for {product.name}.'}, status=409)
                resolved.append((product, quantity))
                subtotal += product.price * quantity
            settings = HotelSettings.objects.select_for_update().get(hotel=hotel)
            sale_lines = []
            tax = 0
            for product, quantity in resolved:
                rate = (product.tax_rate if product.tax_rate is not None else settings.tax_rate) if settings.tax_enabled else Decimal('0')
                line_subtotal = product.price * quantity
                line_tax = int((Decimal(line_subtotal) * rate / Decimal(100)).quantize(Decimal('1')))
                sale_lines.append((product, quantity, rate, line_tax))
                tax += line_tax
            sale = Sale.objects.create(hotel=hotel,
                reference='HV-' + uuid.uuid4().hex[:7].upper(), created_by=request.user,
                staff_name=request.user.staff_profile.display_name, payment=request.data['payment'],
                subtotal=subtotal, tax=tax, tax_rate=settings.tax_rate if settings.tax_enabled else Decimal('0'), total=subtotal + tax,
                hotel_name=settings.name, hotel_location=settings.location, currency=settings.currency,
                hotel_business_pin=settings.business_pin, hotel_address=settings.address, hotel_phone=settings.phone,
                receipt_footer=settings.receipt_footer,
            )
            for product, quantity, rate, line_tax in sale_lines:
                SaleLine.objects.create(sale=sale, product=product, product_name=product.name, quantity=quantity, unit_price=product.price, tax_rate=rate, tax_amount=line_tax)
                if product.stock is not None:
                    previous_stock = product.stock
                    product.stock -= quantity
                    product.save(update_fields=['stock'])
                    StockMovement.objects.create(hotel=hotel, product=product, product_name=product.name, kind=StockMovement.Kind.SALE,
                        delta=-quantity, previous_stock=previous_stock, new_stock=product.stock, reason=f'Sale {sale.reference}', sale=sale, created_by=request.user)
    except (ValueError, TypeError, KeyError, InvalidOperation):
        return Response({'error': 'The sale contains invalid item values.'}, status=400)
    return Response({'sale': sale_data(sale), **bootstrap_data(request)}, status=201)


@api_view(['POST'])
def create_product(request):
    if not has_permission(request.user, 'manage_catalog'):
        return Response({'error': 'You do not have permission to add catalog items.'}, status=403)
    data = request.data
    try:
        category = data.get('category')
        category = {'Kitchen': 'Food', 'Bar': 'Beverages'}.get(category, category)
        if category not in Product.Category.values or not str(data.get('name', '')).strip() or int(data.get('price', 0)) <= 0:
            raise ValueError()
        product_tax = data.get('taxRate')
        product_tax = None if product_tax in (None, '') else Decimal(str(product_tax))
        if product_tax is not None and not (0 <= product_tax <= 100):
            raise ValueError()
        product = Product.objects.create(hotel=user_hotel(request.user),
            name=str(data['name']).strip()[:140], category=category, price=int(data['price']),
            description=str(data.get('desc', ''))[:240], icon=str(data.get('icon', '✳'))[:20],
            color=str(data.get('color', 'sage'))[:20], tag=str(data.get('tag', ''))[:40],
            photo=data.get('photo', '') if data.get('photo', '') in Product.Photo.values else '',
            stock=max(0, int(data.get('stock', 0))),
            tax_rate=product_tax,
        )
    except (ValueError, TypeError, InvalidOperation):
        return Response({'error': 'Enter an item name, valid category, and positive price.'}, status=400)
    return Response({'product': product_data(product)}, status=201)


@api_view(['PATCH'])
def update_product(request, product_id):
    if not has_permission(request.user, 'manage_catalog'):
        return Response({'error': 'You do not have permission to edit catalog items.'}, status=403)
    try:
        product = Product.objects.get(hotel=user_hotel(request.user), pk=product_id, active=True)
        name = str(request.data.get('name', product.name)).strip()
        price = int(request.data.get('price', product.price))
        description = str(request.data.get('desc', product.description)).strip()
        raw_tax_rate = request.data.get('taxRate', product.tax_rate)
        tax_rate = None if raw_tax_rate in (None, '') else Decimal(str(raw_tax_rate))
        if not name or price <= 0 or (tax_rate is not None and not 0 <= tax_rate <= 100):
            raise ValueError()
        product.name = name[:140]
        product.description = description[:240]
        product.price = price
        product.tax_rate = tax_rate
        product.photo = request.data.get('photo', product.photo) if request.data.get('photo', product.photo) in Product.Photo.values else product.photo
        product.save(update_fields=['name', 'description', 'price', 'tax_rate', 'photo', 'updated_at'])
    except Product.DoesNotExist:
        return Response({'error': 'Catalog item not found.'}, status=404)
    except (ValueError, TypeError, InvalidOperation):
        return Response({'error': 'Enter an item name, positive price, and valid tax rate.'}, status=400)
    return Response({'product': product_data(product)})


@api_view(['DELETE'])
def delete_product(request, product_id):
    if not has_permission(request.user, 'delete_products'):
        return Response({'error': 'Administrator permission is required to delete catalog items.'}, status=403)
    try:
        product = Product.objects.get(hotel=user_hotel(request.user), pk=product_id, active=True)
    except Product.DoesNotExist:
        return Response({'error': 'Catalog item not found.'}, status=404)
    product.active = False
    product.save(update_fields=['active', 'updated_at'])
    return Response({'deleted': product.pk})


@api_view(['PATCH'])
def adjust_stock(request, product_id):
    if not has_permission(request.user, 'adjust_stock'):
        return Response({'error': 'You do not have permission to adjust stock.'}, status=403)
    try:
        delta = int(request.data.get('delta', 0))
        reason = str(request.data.get('reason', '')).strip()
        if delta == 0 or len(reason) < 3:
            return Response({'error': 'Enter a reason of at least 3 characters and a non-zero adjustment.'}, status=400)
        with transaction.atomic():
            product = Product.objects.select_for_update().get(hotel=user_hotel(request.user), pk=product_id, active=True)
            if product.stock is None:
                return Response({'error': 'Stock is not tracked for this service.'}, status=400)
            previous_stock = product.stock
            product.stock = max(0, product.stock + delta)
            actual_delta = product.stock - previous_stock
            if actual_delta == 0:
                return Response({'error': 'Stock cannot be reduced below zero.'}, status=400)
            product.save(update_fields=['stock'])
            StockMovement.objects.create(hotel=product.hotel, product=product, product_name=product.name, kind=StockMovement.Kind.ADJUSTMENT,
                delta=actual_delta, previous_stock=previous_stock, new_stock=product.stock, reason=reason[:240], created_by=request.user)
    except (ValueError, Product.DoesNotExist):
        return Response({'error': 'Item not found or stock adjustment is invalid.'}, status=404)
    return Response({'product': product_data(product)})


@api_view(['POST'])
def resolve_sale(request, reference):
    if not has_permission(request.user, 'resolve_sales'):
        return Response({'error': 'You do not have permission to approve voids or refunds.'}, status=403)
    action = str(request.data.get('action', '')).lower()
    reason = str(request.data.get('reason', '')).strip()
    if action not in ('void', 'refund'):
        return Response({'error': 'Choose void or refund.'}, status=400)
    if len(reason) < 3:
        return Response({'error': 'Enter a reason of at least 3 characters.'}, status=400)
    try:
        with transaction.atomic():
            hotel = user_hotel(request.user)
            sale = Sale.objects.select_for_update().get(hotel=hotel, reference=reference)
            if sale.status != Sale.Status.COMPLETED:
                return Response({'error': f'This sale is already marked {sale.status.lower()}.'}, status=409)
            sale.status = Sale.Status.VOIDED if action == 'void' else Sale.Status.REFUNDED
            sale.resolved_at = timezone.now()
            sale.resolved_by = request.user
            sale.resolution_reason = reason[:240]
            sale.save(update_fields=['status', 'resolved_at', 'resolved_by', 'resolution_reason'])
            restock = action == 'void' or bool(request.data.get('restock', True))
            for line in sale.items.select_related('product').all():
                product = line.product
                if not restock or not product or product.stock is None:
                    continue
                product = Product.objects.select_for_update().get(hotel=hotel, pk=product.pk)
                previous_stock = product.stock
                product.stock += line.quantity
                product.save(update_fields=['stock'])
                StockMovement.objects.create(hotel=hotel, product=product, product_name=line.product_name,
                    kind=StockMovement.Kind.VOID if action == 'void' else StockMovement.Kind.REFUND,
                    delta=line.quantity, previous_stock=previous_stock, new_stock=product.stock,
                    reason=f'{sale.status}: {reason}'[:240], sale=sale, created_by=request.user)
    except Sale.DoesNotExist:
        return Response({'error': 'Sale not found.'}, status=404)
    return Response({'sale': sale_data(sale), **bootstrap_data(request)})


@api_view(['PUT'])
def save_settings(request):
    if not has_permission(request.user, 'manage_settings'):
        return Response({'error': 'You do not have permission to change hotel settings.'}, status=403)
    try:
        rate = Decimal(str(request.data.get('taxRate', 0)))
        if rate < 0 or rate > 100 or not str(request.data.get('name', '')).strip():
            raise ValueError()
        hotel = user_hotel(request.user)
        settings, _ = HotelSettings.objects.get_or_create(hotel=hotel, defaults={'name': hotel.name})
        settings.name = str(request.data['name']).strip()[:160]
        settings.location = str(request.data.get('location', '')).strip()[:160]
        settings.tax_rate = rate
        settings.tax_enabled = bool(request.data.get('taxEnabled', False))
        settings.currency = str(request.data.get('currency', 'KSh'))[:8]
        settings.business_pin = str(request.data.get('businessPin', '')).strip()[:30]
        settings.address = str(request.data.get('address', '')).strip()[:240]
        settings.phone = str(request.data.get('phone', '')).strip()[:40]
        settings.receipt_footer = str(request.data.get('receiptFooter', '')).strip()[:240]
        settings.save()
        hotel.name = settings.name
        hotel.save(update_fields=['name'])
    except (ValueError, InvalidOperation):
        return Response({'error': 'Enter a hotel name and valid tax rate.'}, status=400)
    return Response({'settings': settings_data(user_hotel(request.user))})


@api_view(['POST'])
def create_staff(request):
    if not has_permission(request.user, 'manage_staff'):
        return Response({'error': 'You do not have permission to add staff.'}, status=403)
    username = str(request.data.get('username', '')).strip().lower()
    name = str(request.data.get('name', '')).strip()
    password = str(request.data.get('password', ''))
    role = request.data.get('role')
    if not re.fullmatch(r'[a-z0-9_.-]{3,50}', username) or len(password) < 8 or not name or role not in StaffProfile.Role.values:
        return Response({'error': 'Provide a valid name, username, role, and password of at least 8 characters.'}, status=400)
    hotel = user_hotel(request.user)
    if local_username_exists(username):
        return Response({'error': 'That username is already in use across hotels. Choose a unique username.'}, status=409)
    if role == StaffProfile.Role.ADMINISTRATOR and not is_admin(request.user):
        return Response({'error': 'Only an administrator can create another administrator account.'}, status=403)
    user = User.objects.create_user(username=username, password=password, first_name=name)
    profile = StaffProfile.objects.create(user=user, hotel=hotel, display_name=name[:120], role=role)
    return Response({'person': staff_data(profile)}, status=201)


@api_view(['PATCH'])
def update_staff(request, staff_id):
    if not has_permission(request.user, 'manage_staff'):
        return Response({'error': 'You do not have permission to update staff.'}, status=403)
    try:
        profile = StaffProfile.objects.select_related('user').get(hotel=user_hotel(request.user), pk=staff_id)
    except StaffProfile.DoesNotExist:
        return Response({'error': 'Staff member not found.'}, status=404)
    if 'permissions' in request.data:
        if not is_admin(request.user):
            return Response({'error': 'Only an administrator can grant staff permissions.'}, status=403)
        permissions = request.data.get('permissions')
        if not isinstance(permissions, list) or any(permission not in PERMISSIONS for permission in permissions):
            return Response({'error': 'The staff permission list is invalid.'}, status=400)
        profile.permissions = sorted(set(permissions))
        profile.save(update_fields=['permissions'])
    if 'active' in request.data:
        active = bool(request.data['active'])
        if not active and StaffProfile.objects.filter(hotel=user_hotel(request.user), user__is_active=True).count() <= 1:
            return Response({'error': 'Keep at least one staff account active.'}, status=409)
        if not active and profile.role in MANAGERS and StaffProfile.objects.filter(hotel=user_hotel(request.user), role__in=MANAGERS, user__is_active=True).count() <= 1:
            return Response({'error': 'Keep at least one manager or administrator active.'}, status=409)
        profile.user.is_active = active
        profile.user.save(update_fields=['is_active'])
    return Response({'person': staff_data(profile)})


@api_view(['PUT'])
def update_shift(request):
    opened = bool(request.data.get('open'))
    if not opened and not has_permission(request.user, 'manage_shift'):
        return Response({'error': 'You do not have permission to open or close the register.'}, status=403)
    hotel = user_hotel(request.user)
    ensure_defaults(hotel)
    shift = RegisterShift.objects.get(hotel=hotel)
    if opened and shift.is_open:
        return Response({'shift': shift_data(hotel)})
    shift.is_open = opened
    shift.opened_by = request.user if opened else shift.opened_by
    shift.started_at = timezone.now() if opened else shift.started_at
    shift.closed_at = None if opened else timezone.now()
    shift.save()
    return Response({'shift': shift_data(hotel)})
