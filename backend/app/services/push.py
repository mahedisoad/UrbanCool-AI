from dataclasses import dataclass

from firebase_admin import messaging
from firebase_admin.exceptions import FirebaseError

from app.services.firebase_init import get_firebase_app


@dataclass(frozen=True)
class PushResult:
    """Result of sending a single FCM message."""

    ok: bool
    invalid_token: bool = False
    error: str | None = None


def send_fcm_push(
    *,
    fcm_token: str,
    title: str,
    body: str,
    alert_type: str,
    url: str = "/alerts",
) -> PushResult:
    """Send an FCM push notification via Firebase Admin SDK."""
    get_firebase_app()
    msg = messaging.Message(
        notification=messaging.Notification(title=title, body=body),
        data={"type": alert_type, "url": url},
        token=fcm_token,
    )
    try:
        messaging.send(msg)
        return PushResult(ok=True)
    except messaging.UnregisteredError:
        return PushResult(ok=False, invalid_token=True, error="Token unregistered")
    except FirebaseError as exc:
        err_msg = str(exc)
        invalid = "registration-token-not-registered" in err_msg.lower() or (
            "invalid argument" in err_msg.lower()
        )
        return PushResult(ok=False, invalid_token=invalid, error=err_msg)
