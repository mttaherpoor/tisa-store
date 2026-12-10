from django.core.management.base import BaseCommand, CommandError
from django.db import connections


class Command(BaseCommand):
    help = 'Read-only checks for order, payment and product migration prerequisites.'

    def add_arguments(self, parser):
        parser.add_argument('--database', default='default')

    def handle(self, *args, **options):
        connection = connections[options['database']]
        required = {'products_product', 'orders_order'}
        tables = set(connection.introspection.table_names())
        if required - tables:
            raise CommandError('Required legacy tables are missing; inspect the target database before proceeding.')
        checks = {
            'products': 'SELECT COUNT(*) FROM products_product',
            'orders': 'SELECT COUNT(*) FROM orders_order',
            'duplicate_slug_groups': 'SELECT COUNT(*) FROM (SELECT slug FROM products_product GROUP BY slug HAVING COUNT(*) > 1) AS duplicates',
            'duplicate_authority_groups': "SELECT COUNT(*) FROM (SELECT zarinpal_authority FROM orders_order WHERE zarinpal_authority <> '' GROUP BY zarinpal_authority HAVING COUNT(*) > 1) AS duplicates",
            'unclassified_authorities': "SELECT COUNT(*) FROM orders_order WHERE zarinpal_authority <> '' AND SUBSTR(zarinpal_authority, 1, 1) NOT IN ('A', 'S')",
            'inventory_above_one': 'SELECT COUNT(*) FROM products_product WHERE inventory > 1',
        }
        results = {}
        with connection.cursor() as cursor:
            for name, query in checks.items():
                cursor.execute(query)
                results[name] = cursor.fetchone()[0]
                self.stdout.write(f'{name}: {results[name]}')
        if any(results[name] for name in ('duplicate_slug_groups', 'duplicate_authority_groups', 'unclassified_authorities')):
            raise CommandError('Migration preflight found data requiring investigation; no rows were changed.')
        self.stdout.write('Preflight passed. Counts do not replace backup verification or migration rehearsal.')
