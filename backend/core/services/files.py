from django.db.models import BooleanField, ExpressionWrapper, Model, Q, QuerySet


def without_file_contents(qs: QuerySet, file_fields: tuple[str, ...]) -> QuerySet:
    """Replace file contents with has_<field> flags computed by the database."""
    flags = {
        "has_" + field: ExpressionWrapper(
            Q(**{field + "__isnull": False}) & ~Q(**{field: b""}), output_field=BooleanField()
        )
        for field in file_fields
    }
    return qs.annotate(**flags).defer(*file_fields)


def has_file(obj: Model, field: str) -> bool:
    """Return whether a file is stored, using the database flag when present."""
    flag = "has_" + field
    return bool(obj.__dict__[flag] if flag in obj.__dict__ else getattr(obj, field))
