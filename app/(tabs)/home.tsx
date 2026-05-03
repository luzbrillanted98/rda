import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { getSavedWheels } from '@/services/storage/savedWheelsStorage';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import type { SavedWheel } from '@/modules/saved-wheels/types';
import { promptNotificationsIfNeeded } from '@/services/notifications/notifications';

type PresetWheel = {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  categoryType: 'food' | 'shows' | 'activities' | 'games' | 'music' | 'books';
};

const presetWheels: PresetWheel[] = [
  {
    id: 'shows',
    title: 'TV Shows & Movies',
    subtitle: 'Pick something to watch',
    icon: 'film-outline',
    categoryType: 'shows',
  },
  {
    id: 'music',
    title: 'Music',
    subtitle: 'Find something to listen',
    icon: 'musical-notes-outline',
    categoryType: 'music',
  },
  {
    id: 'games',
    title: 'Games',
    subtitle: 'Choose a game to play',
    icon: 'game-controller-outline',
    categoryType: 'games',
  },
  {
    id: 'books',
    title: 'Books',
    subtitle: 'Pick something to read',
    icon: 'book-outline',
    categoryType: 'books',
  },
  {
    id: 'food',
    title: 'Food',
    subtitle: 'What should I eat?',
    icon: 'restaurant-outline',
    categoryType: 'food',
  },
  {
    id: 'activities',
    title: 'Activities',
    subtitle: 'Find something to do',
    icon: 'walk-outline',
    categoryType: 'activities',
  },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return '☀️  Good morning';
  if (h >= 12 && h < 18) return '🌤  Good afternoon';
  if (h >= 18 && h < 22) return '🌙  Good evening';
  return '🌃  Good night';
}

export default function HomeScreen() {
  const resetDraft = useWheelDraftStore((state) => state.resetDraft);
  const [savedWheels, setSavedWheels] = useState<SavedWheel[]>([]);
  const [greeting, setGreeting] = useState<string>(getGreeting());
  const loadSavedWheel = useWheelDraftStore((state) => state.loadSavedWheel);

  useEffect(() => {
    promptNotificationsIfNeeded();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setGreeting(getGreeting());

      const run = async () => {
        const data = await getSavedWheels();
        if (active) {
          setSavedWheels(data.slice(0, 3));
        }
      };

      run();

      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <View>
              <Text style={styles.greetingLabel}>{greeting}</Text>
              <Text style={styles.pageTitle}>What are we{'\n'}deciding today?</Text>
            </View>
            <View style={styles.headerBadge}>
              <Ionicons name="flash" size={16} color={theme.colors.primary} />
            </View>
          </View>

          <View style={styles.statRow}>
            <View style={styles.statChip}>
              <Ionicons name="radio-button-on-outline" size={13} color={theme.colors.primary} />
              <Text style={styles.statChipText}>Spin the wheel</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Ionicons name="sparkles-outline" size={13} color="#F59E0B" />
              <Text style={styles.statChipText}>AI-powered</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Ionicons name="bookmark-outline" size={13} color="#22C55E" />
              <Text style={styles.statChipText}>Save & reuse</Text>
            </View>
          </View>
        </View>

        <View style={styles.heroGrid}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.heroCard, styles.heroCardPrimary, styles.heroCardLeft]}
            onPress={() => { resetDraft(); router.push('/wheel/create'); }}
          >
            <View style={styles.heroIconWrap}>
              <Ionicons name="radio-button-on-outline" size={24} color="#fff" />
            </View>

            <Text style={styles.heroCardTitle}>Wheel</Text>
            <Text style={styles.heroCardText}>Build a custom decision wheel and spin instantly.</Text>

            <View style={styles.heroActionRow}>
              <Text style={styles.heroActionText}>Create now</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.heroCard, styles.heroCardSecondary]}
            onPress={() => router.push('/ai')}
          >
            <View style={[styles.heroIconWrap, styles.heroIconWrapSecondary]}>
              <Ionicons name="sparkles-outline" size={24} color="#fff" />
            </View>

            <Text style={styles.heroCardTitle}>AI</Text>
            <Text style={styles.heroCardText}>Get smarter suggestions when you cannot decide.</Text>

            <View style={styles.heroActionRow}>
              <Text style={styles.heroActionText}>Open AI</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Preset Wheels</Text>
              <Text style={styles.sectionSubtitle}>Start quickly with ready-made categories</Text>
            </View>

            <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/discover')}>
              <Text style={styles.sectionLink}>See all</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
            {presetWheels.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                style={styles.presetCard}
                onPress={() =>
                  router.push({
                    pathname: '/discover/category',
                    params: { type: item.categoryType },
                  })
                }
              >
                <View style={styles.presetIconWrap}>
                  <Ionicons name={item.icon} size={22} color={theme.colors.primary} />
                </View>

                <Text style={styles.presetTitle}>{item.title}</Text>
                <Text style={styles.presetSubtitle}>{item.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>Saved Wheels</Text>
              <Text style={styles.sectionSubtitle}>Quickly reuse your most common wheels</Text>
            </View>

            <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/saved-wheels')}>
              <Text style={styles.sectionLink}>Manage</Text>
            </TouchableOpacity>
          </View>

          {savedWheels.length > 0 ? (
            savedWheels.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                style={[styles.savedCard, index !== savedWheels.length - 1 && styles.savedCardSpacing]}
                onPress={() => {
                  loadSavedWheel(item.title, item.options);
                  router.push('/wheel/spin');
                }}
              >
                <View style={styles.savedLeft}>
                  <View style={styles.savedBadge}>
                    <Ionicons name="bookmark-outline" size={18} color={theme.colors.primary} />
                  </View>

                  <View style={styles.savedTextWrap}>
                    <Text style={styles.savedTitle}>{item.title}</Text>
                    <Text style={styles.savedMeta}>{item.options.length} options</Text>
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            ))
          ) : (
            <TouchableOpacity activeOpacity={0.9} style={styles.emptyCard} onPress={() => { resetDraft(); router.push('/wheel/create'); }}>
              <View style={styles.savedLeft}>
                <View style={styles.savedBadge}>
                  <Ionicons name="add-outline" size={18} color={theme.colors.primary} />
                </View>
                <View style={styles.savedTextWrap}>
                  <Text style={styles.savedTitle}>No saved wheels yet</Text>
                  <Text style={styles.savedMeta}>Create a wheel and save it to see it here</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.recentCard}>
            <Text style={styles.recentTitle}>Recent Activity</Text>
            <Text style={styles.recentText}>
              Your latest wheel results and AI suggestions will appear here as the app grows.
            </Text>

            <TouchableOpacity activeOpacity={0.85} style={styles.recentButton} onPress={() => router.push('/history')}>
              <Text style={styles.recentButtonText}>Open History</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  headerBlock: {
    marginBottom: theme.spacing.xl,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  greetingLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  pageTitle: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  headerBadge: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
  },
  statChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  statChipText: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: 14,
    backgroundColor: theme.colors.border,
  },
  heroGrid: {
    flexDirection: 'row',
    marginBottom: theme.spacing.xl,
  },
  heroCard: {
    flex: 1,
    minHeight: 190,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  heroCardLeft: {
    marginRight: theme.spacing.md,
  },
  heroCardPrimary: {
    backgroundColor: theme.colors.primary,
  },
  heroCardSecondary: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconWrapSecondary: {
    backgroundColor: 'rgba(91,124,255,0.22)',
  },
  heroCardTitle: {
    color: theme.colors.white,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  heroCardText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    lineHeight: 21,
    flexShrink: 1,
  },
  heroActionRow: {
    marginTop: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroActionText: {
    color: theme.colors.white,
    fontWeight: '800',
    fontSize: theme.typography.body,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  sectionLink: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '800',
  },
  horizontalList: {
    paddingRight: theme.spacing.sm,
  },
  presetCard: {
    width: 150,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    marginRight: theme.spacing.md,
  },
  presetIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  presetTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '800',
    marginBottom: 6,
  },
  presetSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
  },
  savedCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  savedCardSpacing: {
    marginBottom: theme.spacing.md,
  },
  savedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  savedBadge: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  savedTextWrap: {
    flex: 1,
  },
  savedTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '800',
    marginBottom: 4,
  },
  savedMeta: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  recentCard: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
  },
  recentTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
  },
  recentText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  recentButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
    minHeight: 50,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: '800',
  },
});