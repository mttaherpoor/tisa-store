from django.db import migrations, models
from django.db.models import Count


def check_duplicate_slugs(apps, schema_editor):
    Product = apps.get_model('products', 'Product')
    duplicates = list(Product.objects.using(schema_editor.connection.alias).values('slug').annotate(count=Count('pk')).filter(count__gt=1).order_by('slug')[:20])
    if duplicates:
        raise RuntimeError(f'Duplicate product slugs require manual resolution; no links were changed: {duplicates!r}')


class Migration(migrations.Migration):
    dependencies = [('products', '0014_alter_videofile_file')]
    operations = [
        migrations.RunPython(check_duplicate_slugs, migrations.RunPython.noop),
        migrations.AlterField(model_name='product', name='slug', field=models.SlugField(unique=True)),
    ]
