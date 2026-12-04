from django.db import migrations
from django.db.models import Count


def import_attempts(apps, schema_editor):
    Order = apps.get_model('orders', 'Order')
    Attempt = apps.get_model('payment', 'PaymentAttempt')
    alias = schema_editor.connection.alias
    orders = Order.objects.using(alias).exclude(zarinpal_authority='')
    if orders.values('zarinpal_authority').annotate(count=Count('pk')).filter(count__gt=1).exists():
        raise RuntimeError('Duplicate payment authorities require manual investigation before migration.')
    for order in orders.iterator():
        authority = order.zarinpal_authority
        if not authority.startswith(('A', 'S')):
            raise RuntimeError(f'Cannot identify gateway environment for order {order.pk}; investigate before migration.')
        amount = sum(item.quantity * item.price for item in order.items.using(alias).all()) * 10
        Attempt.objects.using(alias).create(order=order, authority=authority, amount=amount,
            sandbox=authority.startswith('S'), status='paid' if order.is_paid else 'ready',
            ref_id=order.zarinpal_ref_id, gateway_data=order.zarinpal_data)


class Migration(migrations.Migration):
    dependencies = [('payment', '0001_initial')]
    operations = [migrations.RunPython(import_attempts, migrations.RunPython.noop)]
