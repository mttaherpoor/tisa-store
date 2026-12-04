from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def snapshot_products(apps, schema_editor):
    OrderItem = apps.get_model('orders', 'OrderItem')
    alias = schema_editor.connection.alias
    for item in OrderItem.objects.using(alias).select_related('product').iterator():
        item.product_title = item.product.title
        item.product_slug = item.product.slug
        item.save(using=alias, update_fields=['product_title', 'product_slug'])


class Migration(migrations.Migration):
    dependencies = [
        ('orders', '0008_alter_order_datetime_created'),
        ('products', '0014_alter_videofile_file'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]
    operations = [
        migrations.AddField(model_name='orderitem', name='product_title', field=models.CharField(max_length=255, default=''), preserve_default=False),
        migrations.AddField(model_name='orderitem', name='product_slug', field=models.CharField(max_length=255, default=''), preserve_default=False),
        migrations.RunPython(snapshot_products, migrations.RunPython.noop),
        migrations.AlterField(model_name='orderitem', name='product', field=models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='order_items', to='products.product')),
        migrations.AlterField(model_name='order', name='user', field=models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to=settings.AUTH_USER_MODEL, verbose_name='User')),
    ]
