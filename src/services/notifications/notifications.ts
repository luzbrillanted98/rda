import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

type NotificationPermissionStatus = 'granted' | 'denied' | 'undetermined';

const DAILY_REMINDER_ID_KEY = 'daily_reminder_id';
const NOTIFICATIONS_PROMPTED_KEY = 'notifications_prompted';

const REMINDER_TITLE = 'Karar veremiyor musun?';
const REMINDER_BODY = 'DeciSpin ile hemen karar ver!';
const REMINDER_HOUR = 19;
const REMINDER_MINUTE = 0;

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
});

async function configureAndroidChannel() {
    if (Platform.OS !== 'android') return;
    await Notifications.setNotificationChannelAsync('daily-reminders', {
        name: 'Daily Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
    });
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
    const { status } = await Notifications.getPermissionsAsync();
    return status as NotificationPermissionStatus;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
    const { status } = await Notifications.requestPermissionsAsync();
    return status as NotificationPermissionStatus;
}

export async function ensureDailyReminderScheduled(): Promise<boolean> {
    const status = await getNotificationPermissionStatus();
    if (status !== 'granted') return false;

    await configureAndroidChannel();

    const existingId = await AsyncStorage.getItem(DAILY_REMINDER_ID_KEY);
    if (existingId) return true;

    const content: Notifications.NotificationContentInput & { channelId?: string } = {
        title: REMINDER_TITLE,
        body: REMINDER_BODY,
        ...(Platform.OS === 'android' ? { channelId: 'daily-reminders' } : {}),
    };

    const trigger: Notifications.NotificationTriggerInput = Platform.select({
        android: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: REMINDER_HOUR,
            minute: REMINDER_MINUTE,
        },
        ios: {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            hour: REMINDER_HOUR,
            minute: REMINDER_MINUTE,
            repeats: true,
        },
        default: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: REMINDER_HOUR,
            minute: REMINDER_MINUTE,
        },
    }) as Notifications.NotificationTriggerInput;

    const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger,
    });

    await AsyncStorage.setItem(DAILY_REMINDER_ID_KEY, id);
    return true;
}

export async function cancelDailyReminder(): Promise<void> {
    const existingId = await AsyncStorage.getItem(DAILY_REMINDER_ID_KEY);
    if (existingId) {
        await Notifications.cancelScheduledNotificationAsync(existingId);
        await AsyncStorage.removeItem(DAILY_REMINDER_ID_KEY);
    }
}

export async function enableDailyReminder(): Promise<boolean> {
    const status = await requestNotificationPermission();
    if (status !== 'granted') return false;
    return ensureDailyReminderScheduled();
}

export async function promptNotificationsIfNeeded(): Promise<void> {
    const prompted = await AsyncStorage.getItem(NOTIFICATIONS_PROMPTED_KEY);
    if (prompted) return;

    const status = await requestNotificationPermission();
    await AsyncStorage.setItem(NOTIFICATIONS_PROMPTED_KEY, '1');

    if (status === 'granted') {
        await ensureDailyReminderScheduled();
    }
}