from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0004_add_personal_tables"),
    ]

    operations = [
        migrations.AddField(
            model_name="personaldeposit",
            name="companies",
            field=models.ManyToManyField(blank=True, related_name="%(class)ss", to="core.company"),
        ),
        migrations.AddField(
            model_name="personaldeposit",
            name="invoice_number",
            field=models.CharField(blank=True, default="", max_length=50),
        ),
        migrations.AddField(
            model_name="transfer",
            name="companies",
            field=models.ManyToManyField(blank=True, related_name="%(class)ss", to="core.company"),
        ),
        migrations.AddField(
            model_name="transfer",
            name="invoice_number",
            field=models.CharField(blank=True, default="", max_length=50),
        ),
    ]
