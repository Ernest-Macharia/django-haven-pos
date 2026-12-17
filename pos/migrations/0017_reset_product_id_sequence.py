from django.core.management.color import no_style
from django.db import migrations


def reset_product_id_sequence(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return

    Product = apps.get_model('pos', 'Product')
    statements = schema_editor.connection.ops.sequence_reset_sql(no_style(), [Product])
    for statement in statements:
        schema_editor.execute(statement)


class Migration(migrations.Migration):
    dependencies = [('pos', '0016_alter_product_photo')]

    operations = [migrations.RunPython(reset_product_id_sequence, migrations.RunPython.noop)]
