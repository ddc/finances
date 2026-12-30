import os
import tempfile

os.environ.setdefault("LOG_DIRECTORY", tempfile.gettempdir())
os.environ.setdefault("LOG_STREAM_HANDLER", "False")
os.environ.setdefault("DJANGO_DEBUG", "true")

from finances.settings import *  # noqa: E402, F401, F403  # NOSONAR - Django requires wildcard import for test settings

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}
