/**
 * BALLIVE Push Notification Service
 *
 * Registers the device for real FCM push (via expo-notifications' native device
 * token, not Expo's relay service, so the paired Firebase Cloud Function can
 * call the FCM Admin SDK directly), stores the token against the authenticated
 * user in Realtime Database, and exposes the in-app notification inbox backed
 * by the same database — Firebase Auth + Realtime Database stay the single
 * source of truth, matching the rest of the app's architecture.
 *
 * Sending is NOT implemented here — see functions/index.js for the server-side
 * engine. This file only covers device registration, foreground/tap handling,
 * and reading the inbox.
 */
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { ref, set, remove, update, onValue } from 'firebase/database';
import { firebaseDb } from '../config/firebase';

export type NotificationType =
  | 'match_upcoming'
  | 'match_live'
  | 'match_finished'
  | 'follow_update'
  | 'announcement';

export interface InboxNotification {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  matchupJson?: string;
  competitionId?: string;
  createdAt: number;
  read: boolean;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function sanitizeTokenKey(token: string): string {
  return token.replace(/[.#$\[\]/]/g, '_');
}

let activeToken: { uid: string; token: string } | null = null;

/** Requests permission, obtains a real FCM device token, and stores it for this user. */
export async function registerForPushNotifications(uid: string): Promise<void> {
  try {
    if (!Device.isDevice) {
      console.warn('[notificationService] Push notifications require a physical device.');
      return;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.warn('[notificationService] Notification permission was not granted.');
      return;
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'BALLIVE',
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 200, 200, 200],
        lightColor: '#7952FC',
      });
    }

    const { data: token } = await Notifications.getDevicePushTokenAsync();
    activeToken = { uid, token };

    await set(ref(firebaseDb, `deviceTokens/${uid}/${sanitizeTokenKey(token)}`), {
      token,
      platform: Platform.OS,
      updatedAt: Date.now(),
    });
  } catch (err) {
    console.warn('[notificationService] Failed to register for push notifications:', err);
  }
}

/** Removes this device's token on logout so it stops receiving pushes for the signed-out account. */
export async function unregisterPushToken(): Promise<void> {
  if (!activeToken) return;
  const { uid, token } = activeToken;
  activeToken = null;
  try {
    await remove(ref(firebaseDb, `deviceTokens/${uid}/${sanitizeTokenKey(token)}`));
  } catch {
    // best-effort cleanup only
  }
}

/** Subscribes to the authenticated user's notification inbox, newest first. */
export function subscribeToNotificationInbox(
  uid: string,
  callback: (notifications: InboxNotification[]) => void
): () => void {
  const inboxRef = ref(firebaseDb, `notifications/${uid}`);
  const unsubscribe = onValue(inboxRef, snapshot => {
    const value = snapshot.val() || {};
    const list: InboxNotification[] = Object.entries(value).map(([id, raw]) => {
      const v = raw as Record<string, unknown>;
      return {
        id,
        title: (v.title as string) || '',
        body: (v.body as string) || '',
        type: (v.type as NotificationType) || 'announcement',
        matchupJson: v.matchupJson as string | undefined,
        competitionId: v.competitionId as string | undefined,
        createdAt: (v.createdAt as number) || 0,
        read: Boolean(v.read),
      };
    });
    list.sort((a, b) => b.createdAt - a.createdAt);
    callback(list);
  });
  return unsubscribe;
}

export async function markNotificationRead(uid: string, notificationId: string): Promise<void> {
  try {
    await update(ref(firebaseDb, `notifications/${uid}/${notificationId}`), { read: true });
  } catch {
    // non-fatal: local list already reflects the tap
  }
}

/** Fires when the user taps a push notification (foreground, background, or cold start). */
export function addNotificationResponseListener(
  onTap: (data: Record<string, any>) => void
): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener(response => {
    onTap(response.notification.request.content.data || {});
  });
  return () => sub.remove();
}
