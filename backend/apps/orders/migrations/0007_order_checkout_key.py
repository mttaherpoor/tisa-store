from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('orders', '0006_alter_order_address_alter_order_datetime_created_and_more')]
    operations = [migrations.AddField(model_name='order', name='checkout_key', field=models.UUIDField(null=True, blank=True, unique=True, editable=False))]
