from django.db import migrations
from django.utils import timezone


PRODUCTS = [
    (1, 'Grilled salmon bowl', 'Kitchen', 1850, 'Herb rice · seasonal greens', '🐟', 'peach', 'Popular', 20),
    (2, 'Garden breakfast', 'Kitchen', 1250, 'Eggs · toast · avocado', '🍳', 'sage', '', 20),
    (3, 'Classic beef burger', 'Kitchen', 1450, 'Aged cheddar · fries', '🍔', 'yellow', '', 20),
    (4, 'Penne primavera', 'Kitchen', 1350, 'Tomato · basil · parmesan', '🍝', 'lilac', '', 20),
    (5, 'Club sandwich', 'Kitchen', 1100, 'Chicken · egg · crisp fries', '🥪', 'blue', '', 20),
    (6, 'Seasonal fruit plate', 'Kitchen', 750, 'Freshly cut · local produce', '🍊', 'peach', '', 20),
    (7, 'Fresh mango juice', 'Bar', 450, 'Pressed to order · 300ml', '🥭', 'yellow', '', 20),
    (8, 'House lemonade', 'Bar', 400, 'Mint · fresh lemon', '🍋', 'sage', '', 20),
    (9, 'Iced cappuccino', 'Bar', 500, 'Double shot · oat milk', '☕', 'lilac', '', 20),
    (10, 'Sparkling water', 'Bar', 300, 'Still or sparkling · 500ml', '🫧', 'blue', '', 20),
    (11, 'Laundry service', 'Services', 900, 'Per garment · standard', '🧺', 'blue', '', None),
    (12, 'Airport transfer', 'Services', 3500, 'One way · private car', '🚘', 'peach', '', None),
    (13, 'Spa day pass', 'Services', 2500, 'Pool · sauna · gym', '🧖', 'lilac', '', None),
    (14, 'Late checkout', 'Services', 2000, 'Until 2:00 PM', '🕑', 'sage', '', None),
]


def seed(apps, schema_editor):
    Product = apps.get_model('pos', 'Product')
    HotelSettings = apps.get_model('pos', 'HotelSettings')
    RegisterShift = apps.get_model('pos', 'RegisterShift')
    for pk, name, category, price, description, icon, color, tag, stock in PRODUCTS:
        Product.objects.get_or_create(pk=pk, defaults={
            'name': name, 'category': category, 'price': price, 'description': description,
            'icon': icon, 'color': color, 'tag': tag, 'stock': stock,
        })
    HotelSettings.objects.get_or_create(pk=1, defaults={'name': 'The Haven Hotel', 'location': 'Nairobi, Kenya', 'tax_rate': 16, 'currency': 'KSh'})
    RegisterShift.objects.get_or_create(pk=1, defaults={'is_open': True, 'started_at': timezone.now()})


class Migration(migrations.Migration):
    dependencies = [('pos', '0001_initial')]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
