import json
from pathlib import Path

import firebase_admin
from firebase_admin import credentials

from app.config import settings


def get_firebase_app() -> firebase_admin.App:
    """Return initialized Firebase Admin app using path or JSON env var."""
    try:
        return firebase_admin.get_app()
    except ValueError:
        pass

    cred = None
    if settings.firebase_service_account_path:
        path = Path(settings.firebase_service_account_path)
        if not path.is_absolute():
            # Also check relative to backend/ directory
            backend_rel = Path(__file__).resolve().parents[2] / path
            if backend_rel.exists():
                path = backend_rel
        if path.exists():
            cred = credentials.Certificate(str(path))

    if cred is None and settings.firebase_service_account_json:
        info = json.loads(settings.firebase_service_account_json)
        cred = credentials.Certificate(info)

    if cred is None:
        raise RuntimeError(
            "Firebase credentials not configured. Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON."
        )

    return firebase_admin.initialize_app(cred)
