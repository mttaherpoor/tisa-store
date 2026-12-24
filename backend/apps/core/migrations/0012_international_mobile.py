import django.core.validators
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('core', '0011_profile_image_storage')]

    operations = [
        migrations.RemoveConstraint(model_name='customuser', name='valid_iran_mobile'),
        migrations.AlterField(
            model_name='customuser', name='mobile',
            field=models.CharField(max_length=16, unique=True, validators=[django.core.validators.RegexValidator(r'\A(?:09[0-9]{9}|\+[1-9][0-9]{7,14})\Z')]),
        ),
        migrations.AlterField(model_name='telegramlink', name='mobile', field=models.CharField(max_length=16)),
        migrations.AddConstraint(
            model_name='customuser',
            constraint=models.CheckConstraint(condition=models.Q(mobile__regex=r'^(09[0-9]{9}|\+[1-9][0-9]{7,14})$'), name='valid_international_mobile'),
        ),
    ]
