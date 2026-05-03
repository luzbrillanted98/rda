import React, { useRef } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import type { WheelOption } from '@/modules/wheel/types';

const MAX_OPTIONS = 12;
const MAX_LABEL_LENGTH = 40;
const MAX_TITLE_LENGTH = 60;

const SEGMENT_COLORS = [
  '#5B7CFF', '#7C5CFF', '#22C55E', '#F59E0B',
  '#EF4444', '#06B6D4', '#EC4899', '#8B5CF6',
  '#F97316', '#14B8A6', '#84CC16', '#A855F7',
];

export default function WheelCreateScreen() {
  const draft = useWheelDraftStore((state) => state.draft);
  const setTitle = useWheelDraftStore((state) => state.setTitle);
  const updateOption = useWheelDraftStore((state) => state.updateOption);
  const addOption = useWheelDraftStore((state) => state.addOption);
  const removeOption = useWheelDraftStore((state) => state.removeOption);

  const inputRefs = useRef<Record<string, TextInput | null>>({});

  const filledOptions = draft.options.filter((o: WheelOption) => o.label.trim().length > 0);
  const filledCount = filledOptions.length;

  const canAdd = draft.options.length < MAX_OPTIONS;
  const canContinue = filledCount >= 2;

  const onContinue = () => {
    Keyboard.dismiss();
    if (!canContinue) {
      Alert.alert('Not enough options', 'Add at least 2 options to spin the wheel.');
      return;
    }
    router.push('/wheel/spin');
  };

  const handleAddOption = () => {
    if (!canAdd) {
      Alert.alert('Maximum reached', `You can add up to ${MAX_OPTIONS} options.`);
      return;
    }

    addOption();

    // Auto-focus newly added input on mobile
    setTimeout(() => {
      const lastId = draft.options[draft.options.length - 1]?.id;
      if (lastId) inputRefs.current[lastId]?.focus();
    }, 100);
  };

  const progressPct = Math.min((filledCount / MAX_OPTIONS) * 100, 100);

  return (
    <AppScreen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.screenWrap}>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* ── Hero ── */}
            <View style={styles.heroCard}>
              <View style={styles.heroBgRing} />

              <View style={styles.heroTopRow}>
                <View style={styles.heroLeft}>
                  <Text style={styles.eyebrow}>CUSTOM WHEEL</Text>
                  <Text style={styles.heroTitle}>Build your{'\n'}wheel</Text>
                </View>

                <View style={styles.heroIconCircle}>
                  <Ionicons name="radio-button-on" size={28} color={theme.colors.primary} />
                </View>
              </View>

              <Text style={styles.heroSub}>
                Add 2–{MAX_OPTIONS} choices, give it a name, then spin.
              </Text>

              <View style={styles.progressRow}>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${progressPct}%` as any }]} />
                </View>
                <View style={styles.progressBadge}>
                  <Text style={styles.progressText}>{filledCount}/{MAX_OPTIONS}</Text>
                </View>
              </View>
            </View>

            {/* ── Title input ── */}
            <View style={styles.section}>
              <View style={styles.labelRow}>
                <Text style={styles.sectionLabel}>Wheel Title</Text>
                <Text style={styles.optional}>optional</Text>
              </View>

              <View style={styles.titleInputWrap}>
                <Ionicons
                  name="pencil-outline"
                  size={16}
                  color={theme.colors.textMuted}
                  style={{ marginRight: 8 }}
                />
                <TextInput
                  style={styles.titleInput}
                  placeholder="e.g. What should I eat tonight?"
                  placeholderTextColor={theme.colors.textMuted}
                  value={draft.title}
                  onChangeText={(t) => setTitle(t.slice(0, MAX_TITLE_LENGTH))}
                  returnKeyType="next"
                  maxLength={MAX_TITLE_LENGTH}
                  autoCorrect={false}
                  autoCapitalize="sentences"
                />
                {draft.title.length > 0 && (
                  <Text style={styles.charCount}>
                    {draft.title.length}/{MAX_TITLE_LENGTH}
                  </Text>
                )}
              </View>
            </View>

            {/* ── Options ── */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Options</Text>
                  <Text style={styles.sectionHint}>
                    {filledCount < 2 ? `${2 - filledCount} more needed` : `${filledCount} ready to spin`}
                  </Text>
                </View>

                <TouchableOpacity
                  activeOpacity={canAdd ? 0.8 : 0.4}
                  style={[styles.addBtn, !canAdd && styles.addBtnDisabled]}
                  onPress={handleAddOption}
                >
                  <Ionicons
                    name="add"
                    size={15}
                    color={canAdd ? theme.colors.primary : theme.colors.textMuted}
                  />
                  <Text style={[styles.addBtnText, !canAdd && styles.addBtnTextDisabled]}>
                    Add
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.optionsList}>
                {draft.options.map((option: WheelOption, index: number) => {
                  const isFilled = option.label.trim().length > 0;
                  const color = SEGMENT_COLORS[index % SEGMENT_COLORS.length];

                  return (
                    <View
                      key={option.id}
                      style={[
                        styles.optionCard,
                        isFilled && { borderColor: color + '55', backgroundColor: color + '08' },
                      ]}
                    >
                      <View style={[styles.optionAccent, { backgroundColor: color }]} />

                      <View style={[styles.optionNumWrap, { backgroundColor: color + '22' }]}>
                        <Text style={[styles.optionNum, { color }]}>{index + 1}</Text>
                      </View>

                      <TextInput
                        ref={(ref) => { inputRefs.current[option.id] = ref; }}
                        style={styles.optionInput}
                        placeholder={`Option ${index + 1}...`}
                        placeholderTextColor={theme.colors.textMuted}
                        value={option.label}
                        onChangeText={(text) => updateOption(option.id, text.slice(0, MAX_LABEL_LENGTH))}
                        returnKeyType={index < draft.options.length - 1 ? 'next' : (canAdd ? 'next' : 'done')}
                        onSubmitEditing={() => {
                          const next = draft.options[index + 1];
                          if (next) {
                            inputRefs.current[next.id]?.focus();
                            return;
                          }

                          // Mobile UX: Enter on last input -> add new option + focus
                          const hasText = option.label.trim().length > 0;
                          if (hasText && canAdd) {
                            handleAddOption();
                            return;
                          }

                          Keyboard.dismiss();
                        }}
                        maxLength={MAX_LABEL_LENGTH}
                        autoCorrect={false}
                        autoCapitalize="sentences"
                      />

                      {isFilled && option.label.length > MAX_LABEL_LENGTH * 0.7 && (
                        <Text style={styles.optionCharCount}>
                          {option.label.length}/{MAX_LABEL_LENGTH}
                        </Text>
                      )}

                      {draft.options.length > 2 && (
                        <TouchableOpacity
                          onPress={() => removeOption(option.id)}
                          style={styles.removeBtn}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons
                            name="close-circle"
                            size={20}
                            color={isFilled ? color + 'AA' : theme.colors.textMuted + '66'}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* Quick add */}
              {canAdd && (
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.quickAddRow}
                  onPress={handleAddOption}
                >
                  <View style={styles.quickAddIcon}>
                    <Ionicons name="add" size={14} color={theme.colors.primary} />
                  </View>
                  <Text style={styles.quickAddText}>Add another option</Text>
                  <Text style={styles.quickAddLimit}>Max {MAX_OPTIONS}</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.bottomPad} />
          </ScrollView>

          {/* ── Sticky footer ── */}
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              <View style={styles.footerDots}>
                {Array.from({ length: Math.min(filledCount, 6) }).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.footerDot,
                      { backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] },
                    ]}
                  />
                ))}
                {filledCount > 6 && (
                  <Text style={styles.footerDotMore}>+{filledCount - 6}</Text>
                )}
              </View>

              <Text style={styles.footerLabel}>
                {canContinue ? `${filledCount} option${filledCount !== 1 ? 's' : ''} ready` : 'Need at least 2'}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={canContinue ? 0.88 : 0.4}
              style={[styles.spinBtn, !canContinue && styles.spinBtnDisabled]}
              onPress={onContinue}
            >
              {canContinue ? (
                <View style={styles.spinBtnInner}>
                  <Text style={styles.spinBtnText}>Spin Now</Text>
                  <View style={styles.spinBtnArrow}>
                    <Ionicons name="arrow-forward" size={16} color="#fff" />
                  </View>
                </View>
              ) : (
                <Text style={styles.spinBtnTextDisabled}>Add options</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screenWrap: { flex: 1 },

  content: {
    paddingTop: theme.spacing.md,
  },

  // ── Hero ──
  heroCard: {
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  heroBgRing: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 20,
    borderColor: 'rgba(91,124,255,0.07)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  heroLeft: {
    flex: 1,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginBottom: 6,
  },
  heroTitle: {
    color: theme.colors.text,
    fontSize: 26,
    fontWeight: '900',
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  heroIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSub: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
    marginBottom: theme.spacing.md,
  },

  // Progress
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  progressBadge: {
    backgroundColor: 'rgba(91,124,255,0.12)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.2)',
  },
  progressText: {
    color: theme.colors.primary,
    fontSize: 11,
    fontWeight: '800',
  },

  // ── Section ──
  section: {
    marginBottom: theme.spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  sectionLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  optional: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  sectionHint: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },

  // ── Title input ──
  titleInputWrap: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '600',
    padding: 0,
  },
  charCount: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 6,
  },

  // ── Add button ──
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(91,124,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  addBtnDisabled: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.border,
  },
  addBtnText: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  addBtnTextDisabled: {
    color: theme.colors.textMuted,
  },

  // ── Option cards ──
  optionsList: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    minHeight: 52,
  },
  optionAccent: {
    width: 3,
    alignSelf: 'stretch',
    opacity: 0.7,
  },
  optionNumWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    flexShrink: 0,
  },
  optionNum: {
    fontSize: 12,
    fontWeight: '900',
  },
  optionInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '600',
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  optionCharCount: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
    flexShrink: 0,
    marginRight: 4,
  },
  removeBtn: {
    paddingHorizontal: 10,
    flexShrink: 0,
  },

  // Quick add
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: theme.spacing.sm,
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  quickAddIcon: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: 'rgba(91,124,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAddText: {
    flex: 1,
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  quickAddLimit: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },

  bottomPad: { height: theme.spacing.md },

  // ── Footer ──
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  footerLeft: {
    flex: 1,
    gap: 4,
  },
  footerDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  footerDotMore: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    marginLeft: 2,
  },
  footerLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  spinBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.xl,
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.lg,
    ...theme.shadow.card,
  },
  spinBtnDisabled: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  spinBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spinBtnText: {
    color: '#fff',
    fontSize: theme.typography.body,
    fontWeight: '800',
  },
  spinBtnTextDisabled: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  spinBtnArrow: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});