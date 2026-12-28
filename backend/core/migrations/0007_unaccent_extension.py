from django.contrib.postgres.operations import UnaccentExtension
from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0006_add_transfer_and_deposit_time"),
    ]

    operations = [
        UnaccentExtension(),
    ]
