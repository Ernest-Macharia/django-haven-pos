from django.db import migrations


def archive_old_service_products(apps, schema_editor):
    Product = apps.get_model('pos', 'Product')
    Product.objects.filter(category='Services').update(category='Food', active=False)


class Migration(migrations.Migration):

    dependencies = [('pos', '0005_alter_product_category')]

    operations = [migrations.RunPython(archive_old_service_products, migrations.RunPython.noop)]
