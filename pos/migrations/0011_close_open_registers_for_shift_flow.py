from django.db import migrations
from django.utils import timezone


def close_open_registers(apps, schema_editor):
    RegisterShift = apps.get_model('pos', 'RegisterShift')
    RegisterShift.objects.filter(is_open=True).update(
        is_open=False,
        closed_at=timezone.now(),
    )


class Migration(migrations.Migration):

    dependencies = [
        ('pos', '0010_alter_registershift_is_open'),
    ]

    operations = [
        migrations.RunPython(close_open_registers, migrations.RunPython.noop),
    ]
