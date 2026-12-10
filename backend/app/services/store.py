import hashlib
from datetime import UTC, datetime

from firebase_admin import firestore

from app.services.firebase_init import get_firebase_app

SUBSCRIPTIONS_COL = "subscriptions"
COOLDOWNS_COL = "alert_cooldowns"
HISTORY_COL = "alert_history"


def token_to_id(fcm_token: str) -> str:
    """Derive a stable, non-secret document ID from an FCM token."""
    return hashlib.sha256(fcm_token.encode("utf-8")).hexdigest()[:24]


def _db():
    get_firebase_app()
    return firestore.client()


def upsert_subscription(
    *,
    fcm_token: str,
    lat: float,
    lon: float,
    location_name: str,
    prefs: dict,
) -> str:
    """Create or update a push subscription in Firestore and return token_id."""
    token_id = token_to_id(fcm_token)
    now_iso = datetime.now(UTC).isoformat()
    doc_ref = _db().collection(SUBSCRIPTIONS_COL).document(token_id)
    existing = doc_ref.get()
    payload = {
        "token_id": token_id,
        "fcm_token": fcm_token,
        "lat": round(lat, 3),
        "lon": round(lon, 3),
        "location_name": location_name,
        "prefs": prefs,
        "updated_at": now_iso,
    }
    if not existing.exists:
        payload["created_at"] = now_iso
    doc_ref.set(payload, merge=True)
    return token_id


def update_subscription_prefs(
    *,
    token_id: str,
    lat: float | None = None,
    lon: float | None = None,
    location_name: str | None = None,
    prefs: dict | None = None,
) -> bool:
    """Update preferences or location for an existing subscription."""
    doc_ref = _db().collection(SUBSCRIPTIONS_COL).document(token_id)
    if not doc_ref.get().exists:
        return False
    updates: dict = {"updated_at": datetime.now(UTC).isoformat()}
    if lat is not None:
        updates["lat"] = round(lat, 3)
    if lon is not None:
        updates["lon"] = round(lon, 3)
    if location_name is not None:
        updates["location_name"] = location_name
    if prefs is not None:
        updates["prefs"] = prefs
    doc_ref.update(updates)
    return True


def get_subscription(token_id: str) -> dict | None:
    """Fetch a subscription document by token_id."""
    snap = _db().collection(SUBSCRIPTIONS_COL).document(token_id).get()
    return snap.to_dict() if snap.exists else None


def list_subscriptions() -> list[dict]:
    """List all active push subscriptions."""
    return [doc.to_dict() for doc in _db().collection(SUBSCRIPTIONS_COL).stream()]


def delete_subscription(token_id: str) -> bool:
    """Delete subscription, cooldowns, and alert history for a user."""
    db = _db()
    sub_ref = db.collection(SUBSCRIPTIONS_COL).document(token_id)
    existed = sub_ref.get().exists
    sub_ref.delete()

    # Delete history entries for this token_id
    hist_docs = db.collection(HISTORY_COL).where("token_id", "==", token_id).stream()
    for doc in hist_docs:
        doc.reference.delete()

    # Delete cooldown docs for this token_id
    cd_docs = db.collection(COOLDOWNS_COL).where("token_id", "==", token_id).stream()
    for doc in cd_docs:
        doc.reference.delete()

    return existed


def get_cooldown_timestamp(token_id: str, dedupe_key: str) -> datetime | None:
    """Return last sent UTC datetime for a token_id + dedupe_key, or None."""
    doc_id = f"{token_id}_{dedupe_key}"
    snap = _db().collection(COOLDOWNS_COL).document(doc_id).get()
    if not snap.exists:
        return None
    raw = (snap.to_dict() or {}).get("sent_at")
    if not raw:
        return None
    return datetime.fromisoformat(raw)


def set_cooldown_timestamp(token_id: str, dedupe_key: str, sent_at: datetime) -> None:
    """Record last sent UTC datetime for cooldown/dedupe."""
    doc_id = f"{token_id}_{dedupe_key}"
    _db().collection(COOLDOWNS_COL).document(doc_id).set(
        {
            "token_id": token_id,
            "dedupe_key": dedupe_key,
            "sent_at": sent_at.isoformat(),
        }
    )


def add_alert_history(
    *,
    token_id: str,
    alert_type: str,
    title: str,
    body: str,
    location_name: str,
    sent_at: datetime,
) -> None:
    """Append an alert record to Firestore history."""
    _db().collection(HISTORY_COL).add(
        {
            "token_id": token_id,
            "type": alert_type,
            "title": title,
            "body": body,
            "location_name": location_name,
            "sent_at": sent_at.isoformat(),
        }
    )


def get_alert_history(token_id: str, limit: int = 50) -> list[dict]:
    """Return last 50 alert history items for token_id, newest first."""
    docs = (
        _db()
        .collection(HISTORY_COL)
        .where("token_id", "==", token_id)
        .stream()
    )
    items: list[dict] = []
    for doc in docs:
        d = doc.to_dict() or {}
        d["id"] = doc.id
        items.append(d)
    items.sort(key=lambda x: str(x.get("sent_at", "")), reverse=True)
    return items[:limit]
