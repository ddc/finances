from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0005_add_company_and_invoice"),
    ]

    operations = [
        migrations.AddField(
            model_name="personaldeposit",
            name="deposit_time",
            field=models.TimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="transfer",
            name="transfer_time",
            field=models.TimeField(blank=True, null=True),
        ),
    ]
