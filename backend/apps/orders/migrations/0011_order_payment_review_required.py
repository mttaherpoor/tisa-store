from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('orders', '0010_alter_order_user')]
    operations = [
        migrations.AddField(
            model_name='order', name='payment_review_required',
            field=models.BooleanField(default=False, editable=False),
        ),
    ]
