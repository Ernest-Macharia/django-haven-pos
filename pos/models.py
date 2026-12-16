from django.conf import settings
from django.db import models


class Hotel(models.Model):
    name = models.CharField(max_length=160)
    code = models.CharField(max_length=16, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'{self.name} ({self.code})'


class StaffProfile(models.Model):
    class Role(models.TextChoices):
        ADMINISTRATOR = 'Administrator', 'Administrator'
        MANAGER = 'Manager', 'Manager'
        SUPERVISOR = 'Supervisor', 'Supervisor'
        WAITER = 'Waiter', 'Waiter'
        WAITRESS = 'Waitress', 'Waitress'
        CASHIER = 'Cashier', 'Cashier'

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='staff_profile')
    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='staff')
    display_name = models.CharField(max_length=120)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.CASHIER)
    permissions = models.JSONField(default=list, blank=True)

    def __str__(self):
        return self.display_name


class Product(models.Model):
    class Category(models.TextChoices):
        FOOD = 'Food', 'Food'
        BEVERAGES = 'Beverages', 'Beverages'

    class Photo(models.TextChoices):
        UGALI = 'ugali', 'Ugali'
        NYAMA = 'nyama', 'Nyama'
        SUKUMA_WIKI = 'sukuma-wiki', 'Sukuma Wiki'
        GITHERI = 'githeri', 'Githeri'
        CHAPATI = 'chapati', 'Chapati'
        PILAU = 'pilau', 'Pilau'
        KACHUMBARI = 'kachumbari', 'Kachumbari'
        MATUMBO = 'matumbo', 'Matumbo'
        MATOKE = 'matoke', 'Matoke'
        SAMOSA = 'samosa', 'Samosa'
        MANDAZI = 'mandazi', 'Mandazi'
        BEANS = 'beans', 'Beans'
        GREENS = 'greens', 'Greens'
        CABBAGE = 'cabbage', 'Cabbage'
        SAUSAGE = 'sausage', 'Sausage'
        SAMAKI = 'samaki', 'Samaki'
        MBAAZI = 'mbaazi', 'Mbaazi'
        NDEGU = 'ndegu', 'Ndegu'
        MINJI = 'minji', 'Minji'
        TEA = 'tea', 'Tea'
        WATER = 'water', 'Water'
        JUICE = 'juice', 'Juice'
        SODA = 'soda', 'Soda'
        COFFEE = 'coffee', 'Coffee'
        STRONG_TEA = 'strong-tea', 'Strong Tea'
        BREAD = 'bread', 'Bread'
        CHIPS = 'chips', 'Chips'
        EGGS = 'eggs', 'Eggs'
        PANCAKE = 'pancake', 'Pancake'
        CHICKEN = 'chicken', 'Chicken'

    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='products')
    name = models.CharField(max_length=140)
    category = models.CharField(max_length=20, choices=Category.choices)
    price = models.PositiveIntegerField()
    description = models.CharField(max_length=240, blank=True)
    icon = models.CharField(max_length=20, default='✳')
    color = models.CharField(max_length=20, default='sage')
    photo = models.CharField(max_length=32, choices=Photo.choices, blank=True)
    tag = models.CharField(max_length=40, blank=True)
    stock = models.PositiveIntegerField(null=True, blank=True)
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True, help_text='Blank uses the hotel default; 0 is tax exempt.')
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['category', 'name']

    def __str__(self):
        return self.name


class HotelSettings(models.Model):
    hotel = models.OneToOneField(Hotel, on_delete=models.CASCADE, related_name='settings')
    name = models.CharField(max_length=160, default='The Haven Hotel')
    location = models.CharField(max_length=160, blank=True, default='Nairobi, Kenya')
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_enabled = models.BooleanField(default=False)
    currency = models.CharField(max_length=8, default='KSh')
    business_pin = models.CharField(max_length=30, blank=True)
    address = models.CharField(max_length=240, blank=True)
    phone = models.CharField(max_length=40, blank=True)
    receipt_footer = models.CharField(max_length=240, blank=True, default='Thank you for choosing us.')
    legacy_imported = models.BooleanField(default=False)

    def __str__(self):
        return self.name


class RegisterShift(models.Model):
    hotel = models.OneToOneField(Hotel, on_delete=models.CASCADE, related_name='register_shift')
    is_open = models.BooleanField(default=False)
    started_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    opened_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='opened_shifts')


class Sale(models.Model):
    class Status(models.TextChoices):
        COMPLETED = 'Completed', 'Completed'
        VOIDED = 'Voided', 'Voided'
        REFUNDED = 'Refunded', 'Refunded'

    class Payment(models.TextChoices):
        CASH = 'Cash', 'Cash'
        MPESA_TILL = 'M-Pesa Till', 'M-Pesa Till'
        MPESA_MOBILE = 'M-Pesa Mobile', 'M-Pesa Mobile'

    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='sales')
    reference = models.CharField(max_length=20)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL)
    staff_name = models.CharField(max_length=120)
    payment = models.CharField(max_length=20, choices=Payment.choices)
    subtotal = models.PositiveIntegerField()
    tax = models.PositiveIntegerField()
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2)
    total = models.PositiveIntegerField()
    hotel_name = models.CharField(max_length=160)
    hotel_location = models.CharField(max_length=160, blank=True)
    currency = models.CharField(max_length=8, default='KSh')
    hotel_business_pin = models.CharField(max_length=30, blank=True)
    hotel_address = models.CharField(max_length=240, blank=True)
    hotel_phone = models.CharField(max_length=40, blank=True)
    receipt_footer = models.CharField(max_length=240, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.COMPLETED)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name='resolved_sales')
    resolution_reason = models.CharField(max_length=240, blank=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [models.UniqueConstraint(fields=['hotel', 'reference'], name='unique_sale_reference_per_hotel')]


class SaleLine(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items')
    product = models.ForeignKey(Product, null=True, blank=True, on_delete=models.SET_NULL)
    product_name = models.CharField(max_length=140)
    quantity = models.PositiveIntegerField()
    unit_price = models.PositiveIntegerField()
    tax_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    tax_amount = models.PositiveIntegerField(default=0)


class StockMovement(models.Model):
    class Kind(models.TextChoices):
        ADJUSTMENT = 'Adjustment', 'Manual adjustment'
        SALE = 'Sale', 'Sale'
        VOID = 'Void', 'Sale voided'
        REFUND = 'Refund', 'Sale refunded'

    hotel = models.ForeignKey(Hotel, on_delete=models.CASCADE, related_name='stock_movements')
    product = models.ForeignKey(Product, null=True, blank=True, on_delete=models.SET_NULL, related_name='stock_movements')
    product_name = models.CharField(max_length=140)
    kind = models.CharField(max_length=16, choices=Kind.choices)
    delta = models.IntegerField()
    previous_stock = models.PositiveIntegerField(null=True, blank=True)
    new_stock = models.PositiveIntegerField(null=True, blank=True)
    reason = models.CharField(max_length=240)
    sale = models.ForeignKey(Sale, null=True, blank=True, on_delete=models.SET_NULL, related_name='stock_movements')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']


class AppState(models.Model):
    key = models.CharField(max_length=40, unique=True)
    value = models.JSONField(default=dict)
