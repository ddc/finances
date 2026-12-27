import core.models
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0003_add_deposit_spread"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="PersonalDepositSource",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=core.models.generate_uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("code", models.CharField(max_length=50, unique=True)),
                ("label", models.CharField(max_length=50)),
            ],
            options={
                "ordering": ["label"],
            },
        ),
        migrations.CreateModel(
            name="PersonalExpenseCategory",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=core.models.generate_uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("code", models.CharField(max_length=50, unique=True)),
                ("label", models.CharField(max_length=50)),
            ],
            options={
                "verbose_name_plural": "Personal Expense Categories",
                "ordering": ["label"],
            },
        ),
        migrations.CreateModel(
            name="PersonalDeposit",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=core.models.generate_uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("deposit_date", models.DateField()),
                ("amount", models.DecimalField(decimal_places=2, max_digits=10)),
                ("description", models.TextField(blank=True, default="")),
                ("deposit_file", models.BinaryField(blank=True, null=True)),
                (
                    "deposit_filename",
                    models.CharField(blank=True, default="", max_length=255),
                ),
                (
                    "created_by",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="personal_deposits",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "source",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="deposits",
                        to="core.personaldepositsource",
                    ),
                ),
            ],
            options={
                "abstract": False,
            },
        ),
        migrations.CreateModel(
            name="PersonalExpenseSubCategory",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=core.models.generate_uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("code", models.CharField(max_length=50)),
                ("label", models.CharField(max_length=50)),
                (
                    "parent",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="sub_categories",
                        to="core.personalexpensecategory",
                    ),
                ),
            ],
            options={
                "verbose_name_plural": "Personal Expense Sub Categories",
                "ordering": ["label"],
                "unique_together": {("parent", "code")},
            },
        ),
        migrations.CreateModel(
            name="PersonalExpense",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=core.models.generate_uuid7,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("expense_date", models.DateField()),
                ("description", models.TextField(blank=True, default="")),
                ("amount", models.DecimalField(decimal_places=2, max_digits=10)),
                ("receipt_file", models.BinaryField(blank=True, null=True)),
                (
                    "receipt_filename",
                    models.CharField(blank=True, default="", max_length=255),
                ),
                ("nfe_file", models.BinaryField(blank=True, null=True)),
                (
                    "nfe_filename",
                    models.CharField(blank=True, default="", max_length=255),
                ),
                ("payment_file", models.BinaryField(blank=True, null=True)),
                (
                    "payment_filename",
                    models.CharField(blank=True, default="", max_length=255),
                ),
                (
                    "created_by",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="personal_expenses",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
                (
                    "category",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="expenses",
                        to="core.personalexpensecategory",
                    ),
                ),
                (
                    "sub_category",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="expenses",
                        to="core.personalexpensesubcategory",
                    ),
                ),
            ],
            options={
                "abstract": False,
            },
        ),
    ]
