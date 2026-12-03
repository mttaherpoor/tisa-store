from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('orders', '0007_order_checkout_key')]

    operations = [
        migrations.AlterField(
            model_name='order',
            name='datetime_created',
            field=models.DateTimeField(auto_now_add=True, verbose_name='ایجاد‌شد'),
        ),
    ]
