import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { clearHistory } from '@/services/storage/historyStorage';
import { clearAIHistory } from '@/services/storage/aiHistoryStorage';
import { clearSavedWheels } from '@/services/storage/savedWheelsStorage';
import { invalidateHapticsCache } from '@/services/haptics/haptics';
import {
  cancelDailyReminder,
  enableDailyReminder,
  getNotificationPermissionStatus,
} from '@/services/notifications/notifications';

// ─── Types ───────────────────────────────────────────────────────────────────

type Settings = {
  haptics: boolean;
  saveHistory: boolean;
  showResultAnimation: boolean;
  autoSaveAI: boolean;
  notifications: boolean;
};

const SETTINGS_KEY = 'app_settings';

const DEFAULT_SETTINGS: Settings = {
  haptics: true,
  saveHistory: true,
  showResultAnimation: true,
  autoSaveAI: true,
  notifications: true,
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function SectionLabel({ title }: { title: string }) {
  return (
    <View style={styles.sectionLabelRow}>
      <View style={styles.sectionLabelLine} />
      <Text style={styles.sectionLabelText}>{title}</Text>
      <View style={styles.sectionLabelLine} />
    </View>
  );
}

function SettingRow({
  icon,
  iconColor,
  title,
  subtitle,
  value,
  onValueChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconColor + '18' }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: theme.colors.border,
          true: theme.colors.primary + 'AA',
        }}
        thumbColor={value ? theme.colors.primary : theme.colors.textMuted}
      />
    </View>
  );
}

function ActionRow({
  icon,
  iconColor,
  title,
  subtitle,
  onPress,
  danger,
  loading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  danger?: boolean;
  loading?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={[styles.settingRow, loading && styles.rowDisabled]}
      onPress={onPress}
      disabled={loading}
    >
      <View style={[styles.settingIcon, { backgroundColor: iconColor + '18' }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingTitle, danger && { color: theme.colors.danger }]}>
          {title}
        </Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons
        name={loading ? 'reload-outline' : 'chevron-forward'}
        size={16}
        color={theme.colors.textMuted}
      />
    </TouchableOpacity>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [clearingWheel, setClearingWheel] = useState(false);
  const [clearingAI, setClearingAI] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');

  useEffect(() => {
    loadSettings();
    refreshNotificationStatus();
  }, []);

  const refreshNotificationStatus = async () => {
    const status = await getNotificationPermissionStatus();
    setNotificationStatus(status);
  };

  const loadSettings = async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
      }
    } catch {}
  };

  const updateSetting = async <K extends keyof Settings>(key: K, value: Settings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
      if (key === 'haptics') invalidateHapticsCache();
    } catch {}
  };

  const updateNotifications = async (value: boolean) => {
    if (value) {
      const granted = await enableDailyReminder();
      await refreshNotificationStatus();

      if (!granted) {
        const updated = { ...settings, notifications: false };
        setSettings(updated);
        await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));

        Alert.alert(
          'Notifications disabled',
          'Please enable notifications in system settings to receive daily reminders.',
          [
            { text: 'Open Settings', onPress: () => Linking.openSettings() },
            { text: 'OK', style: 'cancel' },
          ]
        );
        return;
      }
    } else {
      await cancelDailyReminder();
    }

    await updateSetting('notifications', value);
  };

  const onClearWheelHistory = () => {
    Alert.alert('Clear Wheel History', 'All your past spin results will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setClearingWheel(true);
          await clearHistory();
          setClearingWheel(false);
          Alert.alert('Done', 'Wheel history cleared.');
        },
      },
    ]);
  };

  const onClearAIHistory = () => {
    Alert.alert('Clear AI History', 'All your past AI sessions will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setClearingAI(true);
          await clearAIHistory();
          setClearingAI(false);
          Alert.alert('Done', 'AI history cleared.');
        },
      },
    ]);
  };

  const onClearSavedWheels = () => {
    Alert.alert('Clear Saved Wheels', 'All your saved wheels will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          setClearingWheel(true);
          await clearSavedWheels();
          setClearingWheel(false);
          Alert.alert('Done', 'Saved wheels cleared.');
        },
      },
    ]);
  };

  const onClearAll = () => {
    Alert.alert(
      'Clear All Data',
      'This will delete all your wheel history, AI history, saved wheels, and reset settings to defaults. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Everything',
          style: 'destructive',
          onPress: async () => {
            setClearingAll(true);
            await clearHistory();
            await clearAIHistory();
            await clearSavedWheels();
            await AsyncStorage.removeItem(SETTINGS_KEY);
            setSettings(DEFAULT_SETTINGS);
            setClearingAll(false);
            Alert.alert('Done', 'All data cleared and settings reset.');
          },
        },
      ]
    );
  };

  const onRateApp = () => {
    Linking.openURL('https://play.google.com/store/apps/details?id=com.decispin.app');
  };

  const onContact = () => {
    router.push('/settings/contact');
  };

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>SETTINGS</Text>
          </View>
          <Text style={styles.title}>Control your{'\n'}experience</Text>
        </View>

        {/* Preferences */}
        <SectionLabel title="PREFERENCES" />
        <View style={styles.card}>
          <SettingRow
            icon="phone-portrait-outline"
            iconColor={theme.colors.primary}
            title="Haptic Feedback"
            subtitle="Vibration on spin and interactions"
            value={settings.haptics}
            onValueChange={(v) => updateSetting('haptics', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="notifications-outline"
            iconColor="#5B7CFF"
            title="Daily Reminder"
            subtitle="Send a reminder every day at 19:00"
            value={settings.notifications}
            onValueChange={updateNotifications}
          />
          {notificationStatus === 'denied' && (
            <>
              <View style={styles.rowDivider} />
              <ActionRow
                icon="settings-outline"
                iconColor="#5B7CFF"
                title="Enable Notifications"
                subtitle="Open system settings to allow reminders"
                onPress={() => Linking.openSettings()}
              />
            </>
          )}
          <View style={styles.rowDivider} />
          <SettingRow
            icon="time-outline"
            iconColor="#A78BFA"
            title="Save Spin History"
            subtitle="Store results after each spin"
            value={settings.saveHistory}
            onValueChange={(v) => updateSetting('saveHistory', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="sparkles-outline"
            iconColor="#34D399"
            title="Auto-save AI Sessions"
            subtitle="Save AI suggestions to history"
            value={settings.autoSaveAI}
            onValueChange={(v) => updateSetting('autoSaveAI', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="trophy-outline"
            iconColor="#F59E0B"
            title="Result Animation"
            subtitle="Show winner animation on result screen"
            value={settings.showResultAnimation}
            onValueChange={(v) => updateSetting('showResultAnimation', v)}
          />
        </View>

        {/* Data */}
        <SectionLabel title="DATA & STORAGE" />
        <View style={styles.card}>
          <ActionRow
            icon="time-outline"
            iconColor="#A78BFA"
            title="Clear Wheel History"
            subtitle="Delete all past spin results"
            onPress={onClearWheelHistory}
            loading={clearingWheel}
            danger
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="sparkles-outline"
            iconColor="#34D399"
            title="Clear AI History"
            subtitle="Delete all past AI sessions"
            onPress={onClearAIHistory}
            loading={clearingAI}
            danger
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="bookmark-outline"
            iconColor="#F59E0B"
            title="Clear Saved Wheels"
            subtitle="Delete all your saved wheels"
            onPress={onClearSavedWheels}
            loading={clearingWheel}
            danger
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="trash-outline"
            iconColor={theme.colors.danger}
            title="Clear All Data"
            subtitle="Reset everything to factory defaults"
            onPress={onClearAll}
            loading={clearingAll}
            danger
          />
        </View>

        {/* Support */}
        <SectionLabel title="SUPPORT" />
        <View style={styles.card}>
          <ActionRow
            icon="star-outline"
            iconColor="#F59E0B"
            title="Rate the App"
            subtitle="Help us grow with a review"
            onPress={onRateApp}
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="mail-outline"
            iconColor={theme.colors.primary}
            title="Contact Us"
            subtitle="Send feedback or report an issue"
            onPress={onContact}
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="lock-closed-outline"
            iconColor={theme.colors.primary}
            title="Privacy Policy"
            subtitle="Read our privacy policy"
            onPress={() => Linking.openURL('https://waveforgecontact.github.io/PrivacyPolicy/')}
          />
        </View>

        {/* About */}
        <SectionLabel title="ABOUT" />
        <View style={styles.card}>
          <InfoRow label="App Name" value="DeciSpin" />
          <View style={styles.rowDivider} />
          <InfoRow label="Version" value="1.0.0" />
          <View style={styles.rowDivider} />
          <InfoRow label="Developer" value="WaveForge" />
        </View>

        {/* Attributions */}
        <SectionLabel title="ATTRIBUTIONS" />
        <View style={styles.card}>
          <InfoRow label="TV &amp; Movies" value="Powered by TheTVDB" />
          <View style={styles.rowDivider} />
          <InfoRow label="Music" value="Powered by Last.fm" />
          <View style={styles.rowDivider} />
          <InfoRow label="Movies" value="Powered by TMDB" />
          <View style={styles.rowDivider} />
          <InfoRow label="Games" value="Powered by FreeToGame" />
          <View style={styles.rowDivider} />
          <InfoRow label="Food" value="Powered by TheMealDB" />
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Made with ❤️ by WaveForge</Text>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },

  header: {
    marginBottom: theme.spacing.xl,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  title: {
    color: theme.colors.text,
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 40,
    letterSpacing: -0.5,
  },

  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  sectionLabelLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  sectionLabelText: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
    ...theme.shadow.card,
  },
  rowDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginLeft: 62,
  },
  rowDisabled: {
    opacity: 0.5,
  },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
    marginBottom: 2,
  },
  settingSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
  },
  infoLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },
  infoValue: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '800',
  },

  footer: {
    alignItems: 'center',
    marginTop: theme.spacing.xl,
  },
  footerText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
});