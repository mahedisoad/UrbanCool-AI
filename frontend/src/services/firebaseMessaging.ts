import { getApp, getApps, initializeApp } from 'firebase/app'
import { getMessaging, getToken, onMessage, type MessagePayload } from 'firebase/messaging'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.toString() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.toString() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.toString() || '',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.toString() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.toString() || '',
}

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY?.toString() || ''

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.messagingSenderId &&
      firebaseConfig.appId &&
      VAPID_KEY,
  )
}

function getFirebaseAppInstance() {
  if (!isFirebaseConfigured()) return null
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
}

export async function requestFcmToken(): Promise<string> {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase web push config is missing in frontend/.env.')
  }
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('Web push notifications are not supported in this browser.')
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notification permission was blocked. Enable it in browser site settings.'
        : 'Notification permission was not granted.',
    )
  }

  const swParams = new URLSearchParams({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
  })
  const registration = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?${swParams.toString()}`,
  )

  const app = getFirebaseAppInstance()
  if (!app) throw new Error('Firebase app failed to initialize.')
  const messaging = getMessaging(app)
  const token = await getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: registration,
  })
  if (!token) {
    throw new Error('Could not obtain an FCM registration token.')
  }
  return token
}

export function subscribeForegroundMessages(
  handler: (payload: MessagePayload) => void,
): (() => void) | null {
  const app = getFirebaseAppInstance()
  if (!app || !('Notification' in window)) return null
  try {
    const messaging = getMessaging(app)
    return onMessage(messaging, handler)
  } catch {
    return null
  }
}
