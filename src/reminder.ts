import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance, IosAuthorizationStatus } from 'expo-notifications';
import type { Strings } from './i18n';
import { newYearsEve } from './season';
import { SHOTS } from './shot';

/** Holds the year of the New Year's Eve a reminder is scheduled for. */
const KEY = 'tersten.reminder';
const CHANNEL = 'reminders';
/** A fixed identifier, so asking twice still leaves one notification. */
const ID = 'new-year';

// Shown as a banner even when the app is open at that moment.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** offer: can be asked for. set: scheduled. off: notifications are turned off for the app. */
export type Reminder = 'offer' | 'set' | 'off';

const allowed = (p: Notifications.NotificationPermissionsStatus) =>
  p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL;

/** Null when there is nothing to offer: out of season, the evening has passed, or no notifications here. */
export async function reminderState(): Promise<Reminder | null> {
  const eve = newYearsEve();
  if (!eve || SHOTS || Platform.OS === 'web') return null;
  try {
    return (await AsyncStorage.getItem(KEY)) === String(eve.getFullYear()) ? 'set' : 'offer';
  } catch {
    return null;
  }
}

/**
 * Schedules one local notification for New Year's Eve, asking for permission first. Nothing is
 * sent to a server. Never throws.
 */
export async function setReminder(t: Strings): Promise<Reminder | null> {
  const eve = newYearsEve();
  if (!eve) return null;
  try {
    // Android 13+ only shows the permission prompt once a channel exists.
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, { name: t.remindChannel, importance: AndroidImportance.DEFAULT });
    }
    let p = await Notifications.getPermissionsAsync();
    if (!allowed(p)) p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } });
    if (!allowed(p)) return 'off';
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: t.notifTitle, body: t.notifBody, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: eve, channelId: CHANNEL },
    });
    await AsyncStorage.setItem(KEY, String(eve.getFullYear()));
    return 'set';
  } catch {
    return 'offer';
  }
}

/** Takes the scheduled reminder back. Never throws. */
export async function cancelReminder(): Promise<Reminder> {
  try {
    await Notifications.cancelScheduledNotificationAsync(ID);
    await AsyncStorage.removeItem(KEY);
    return 'offer';
  } catch {
    return 'set';
  }
}
