import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    Easing,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
    withRepeat,
    withSequence,
    withSpring,
    interpolate,
} from 'react-native-reanimated';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import WheelCanvas from '@/modules/wheel/components/WheelCanvas';
import { theme } from '@/theme';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import type { WheelOption } from '@/modules/wheel/types';
import { saveWheel } from '@/services/storage/savedWheelsStorage';
import { getSettings } from '@/hooks/useSettings';
import { hapticSpinPress } from '@/services/haptics/haptics';

// 12-color palette matching Create screen
const SEGMENT_COLORS = [
    '#5B7CFF', '#7C5CFF', '#22C55E', '#F59E0B',
    '#EF4444', '#06B6D4', '#EC4899', '#8B5CF6',
    '#F97316', '#14B8A6', '#84CC16', '#A855F7',
];

const SPIN_DURATION = 7500;
const TICK_COUNT = 36;
const FRAME_SIZE = 324;
const INNER_RING_SIZE = FRAME_SIZE - 8;
const CANVAS_SIZE = 296;
const HUB_OUTER = 60;
const HUB_MID = 46;
const HUB_CORE = 34;
const TICK_RING_SIZE = FRAME_SIZE + 36;
const WHEEL_TOP_OFFSET = 40;

export default function WheelSpinScreen() {
    const draft = useWheelDraftStore((state) => state.draft);
    const setSpinResult = useWheelDraftStore((state) => state.setSpinResult);

    const [isSpinning, setIsSpinning] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showAllOptions, setShowAllOptions] = useState(false);

    const OPTIONS_PREVIEW_COUNT = 6;

    const rotation = useSharedValue(0);
    const accumulatedAngle = useRef(0);

    const glowOpacity = useSharedValue(0.12);
    const glowScale = useSharedValue(1);
    const pointerTranslate = useSharedValue(0);
    const hubScale = useSharedValue(1);
    const ringRotation = useSharedValue(0);

    const filledOptions = useMemo(
        () => draft.options.filter((o: WheelOption) => o.label.trim().length > 0),
        [draft.options]
    );

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}deg` }],
    }));

    const ringStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${ringRotation.value}deg` }],
    }));

    const glowStyle = useAnimatedStyle(() => ({
        opacity: glowOpacity.value,
        transform: [{ scale: glowScale.value }],
    }));

    const outerGlowStyle = useAnimatedStyle(() => ({
        opacity: interpolate(glowOpacity.value, [0.12, 0.35], [0.06, 0.16]),
        transform: [{ scale: interpolate(glowScale.value, [1, 1.15], [1, 1.22]) }],
    }));

    const pointerStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: pointerTranslate.value }],
    }));

    const hubStyle = useAnimatedStyle(() => ({
        transform: [{ scale: hubScale.value }],
    }));

    const handleSpinEnd = useCallback(
        (winnerIndex: number) => {
            const winner = filledOptions[winnerIndex];
            if (!winner) return;

            setSpinResult(winner);
            setIsSpinning(false);

            glowOpacity.value = withTiming(0.12, { duration: 800 });
            glowScale.value = withTiming(1, { duration: 800 });
            pointerTranslate.value = withSpring(0);
            hubScale.value = withSpring(1);

            setTimeout(() => {
                router.push('/wheel/result');
            }, 280);
        },
        [filledOptions, setSpinResult, glowOpacity, glowScale, pointerTranslate, hubScale]
    );

    const onSpin = async () => {
        if (isSpinning) return;
        hapticSpinPress();

        if (filledOptions.length < 2) {
            Alert.alert('Invalid wheel', 'Please add at least 2 filled options.');
            router.replace('/wheel/create');
            return;
        }

        const winnerIndex = Math.floor(Math.random() * filledOptions.length);

        // If animations disabled, show result immediately
        const settings = await getSettings();
        if (!settings.showResultAnimation) {
            const winner = filledOptions[winnerIndex];
            if (!winner) return;
            setSpinResult(winner);
            router.push('/wheel/result');
            return;
        }

        setIsSpinning(true);

        glowOpacity.value = withRepeat(
            withSequence(
                withTiming(0.35, { duration: 700, easing: Easing.inOut(Easing.sin) }),
                withTiming(0.18, { duration: 700, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            true
        );

        glowScale.value = withRepeat(
            withSequence(
                withTiming(1.15, { duration: 900, easing: Easing.inOut(Easing.sin) }),
                withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
            ),
            -1,
            true
        );

        pointerTranslate.value = withRepeat(
            withSequence(
                withTiming(-8, { duration: 70, easing: Easing.out(Easing.cubic) }),
                withSpring(0, { damping: 6, stiffness: 400 })
            ),
            -1,
            false
        );

        hubScale.value = withRepeat(
            withSequence(
                withTiming(1.12, { duration: 600 }),
                withTiming(1, { duration: 600 })
            ),
            -1,
            true
        );

        ringRotation.value = withTiming(ringRotation.value - 360, {
            duration: SPIN_DURATION * 0.6,
            easing: Easing.linear,
        });

        const sliceDeg = 360 / filledOptions.length;
        const winnerMid = winnerIndex * sliceDeg + sliceDeg / 2;

        const normalizedNow = ((accumulatedAngle.current % 360) + 360) % 360;
        const targetNorm = (360 - winnerMid + 360) % 360;

        let delta = targetNorm - normalizedNow;
        if (delta <= 0) delta += 360;

        const extraTurns = (8 + Math.floor(Math.random() * 5)) * 360;
        const totalDelta = extraTurns + delta;
        const newTarget = accumulatedAngle.current + totalDelta;

        accumulatedAngle.current = newTarget;

        rotation.value = withTiming(
            newTarget,
            {
                duration: SPIN_DURATION,
                easing: Easing.bezier(0.17, 0.67, 0.12, 1),
            },
            (finished) => {
                'worklet';
                if (finished) {
                    runOnJS(handleSpinEnd)(winnerIndex);
                }
            }
        );
    };

    const onSaveWheel = async () => {
        const title = draft.title.trim();

        if (!title) {
            Alert.alert(
                'Title required',
                'Please give your wheel a title before saving. Go back and edit.',
                [{ text: 'OK' }]
            );
            return;
        }

        if (filledOptions.length < 2) {
            Alert.alert('Invalid wheel', 'Please add at least 2 filled options.');
            return;
        }

        setSaving(true);

        await saveWheel({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            title,
            options: filledOptions.map((o) => o.label),
            createdAt: Date.now(),
        });

        setSaving(false);

        Alert.alert(
            'Saved ✓',
            `"${title}" The saved wheels have been added to the list.`,
            [{ text: 'OK' }]
        );
    };

    const ticks = useMemo(
        () =>
            Array.from({ length: TICK_COUNT }, (_, i) => ({
                angle: (i * 360) / TICK_COUNT,
                isMajor: i % 3 === 0,
            })),
        []
    );

    return (
        <AppScreen>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.topCard}>
                    <View style={styles.eyebrowRow}>
                        <View style={styles.modePill}>
                            <View style={[styles.modeDot, isSpinning && styles.modeDotLive]} />
                            <Text style={styles.eyebrow}>SPIN MODE</Text>
                        </View>

                        <View style={[styles.liveBadge, isSpinning && styles.liveBadgeActive]}>
                            <Text
                                style={[
                                    styles.liveBadgeText,
                                    isSpinning && styles.liveBadgeTextActive,
                                ]}
                            >
                                {isSpinning ? 'LIVE' : 'READY'}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.titleText} numberOfLines={1}>
                        {draft.title.trim() || 'Untitled Wheel'}
                    </Text>

                    <Text style={styles.subtitle}>
                        Tap <Text style={styles.subtitleHighlight}>Spin Now</Text> and let
                        the wheel choose your final answer.
                    </Text>
                </View>

                <View style={styles.wheelShell}>
                    <Animated.View style={[styles.wheelGlowOuter, outerGlowStyle]} />
                    <Animated.View style={[styles.wheelGlow, glowStyle]} />

                    <Animated.View style={[styles.tickRing, ringStyle]}>
                        {ticks.map(({ angle, isMajor }) => (
                            <View
                                key={angle}
                                style={[
                                    styles.tickWrapper,
                                    { transform: [{ rotate: `${angle}deg` }] },
                                ]}
                            >
                                <View style={[styles.tick, isMajor ? styles.tickMajor : styles.tickMinor]} />
                            </View>
                        ))}
                    </Animated.View>

                    <Animated.View style={[styles.pointerWrap, pointerStyle]}>
                        <View style={styles.pointerGlow} />
                        <View style={styles.pointerStem} />
                        <View style={styles.pointerTriangle} />
                    </Animated.View>

                    <View style={styles.wheelFrame}>
                        <View style={styles.wheelInnerRing}>
                            <Animated.View style={animatedStyle}>
                                <WheelCanvas options={filledOptions} size={CANVAS_SIZE} />
                            </Animated.View>
                        </View>
                    </View>

                    <Animated.View style={[styles.centerHub, hubStyle]}>
                        <View style={styles.centerHubRing}>
                            <View style={styles.centerHubCore}>
                                <Text style={styles.centerDotText}>{isSpinning ? '✦' : '⚡'}</Text>
                            </View>
                        </View>
                    </Animated.View>
                </View>

                <View style={styles.optionsCard}>
                    <View style={styles.optionsHeader}>
                        <Text style={styles.optionsTitle}>Included Options</Text>
                        <View style={styles.optionsCountBadge}>
                            <Text style={styles.optionsCount}>{filledOptions.length} total</Text>
                        </View>
                    </View>

                    <View style={styles.optionTags}>
                        {(showAllOptions
                            ? filledOptions
                            : filledOptions.slice(0, OPTIONS_PREVIEW_COUNT)
                        ).map((option: WheelOption, i: number) => (
                            <View
                                key={option.id}
                                style={[
                                    styles.optionTag,
                                    {
                                        borderColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length] + '55',
                                    },
                                ]}
                            >
                                <View
                                    style={[
                                        styles.optionDot,
                                        {
                                            backgroundColor: SEGMENT_COLORS[i % SEGMENT_COLORS.length],
                                        },
                                    ]}
                                />
                                <Text style={styles.optionTagText} numberOfLines={1}>
                                    {option.label}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {filledOptions.length > OPTIONS_PREVIEW_COUNT ? (
                        <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => setShowAllOptions((prev) => !prev)}
                            style={styles.showMoreBtn}
                        >
                            <Text style={styles.showMoreText}>
                                {showAllOptions
                                    ? 'Show less'
                                    : `+${filledOptions.length - OPTIONS_PREVIEW_COUNT} more — see all`}
                            </Text>
                            <Ionicons
                                name={showAllOptions ? 'chevron-up' : 'chevron-down'}
                                size={14}
                                color={theme.colors.primary}
                            />
                        </TouchableOpacity>
                    ) : null}
                </View>

                <View style={styles.footerActions}>
                    <AppButton
                        title={isSpinning ? 'Spinning...' : 'Spin Now'}
                        onPress={onSpin}
                        loading={isSpinning}
                    />
                    <AppButton
                        title="Save this Wheel"
                        variant="secondary"
                        onPress={onSaveWheel}
                        loading={saving}
                        disabled={isSpinning}
                        style={{ marginTop: theme.spacing.sm }}
                    />
                    <AppButton
                        title="Back to Edit"
                        variant="ghost"
                        onPress={() => router.back()}
                        style={{ marginTop: theme.spacing.xs }}
                        disabled={isSpinning}
                    />
                </View>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        paddingBottom: theme.spacing.xxl,
    },

    topCard: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.xxl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginTop: theme.spacing.md,
        marginBottom: theme.spacing.lg,
        ...theme.shadow.card,
    },
    eyebrowRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
    },
    modePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    modeDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: theme.colors.primary,
        opacity: 0.5,
    },
    modeDotLive: {
        backgroundColor: '#22C55E',
        opacity: 1,
    },
    eyebrow: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 1.3,
    },
    liveBadge: {
        backgroundColor: 'rgba(91,124,255,0.10)',
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    liveBadgeActive: {
        backgroundColor: 'rgba(34,197,94,0.13)',
        borderColor: 'rgba(34,197,94,0.4)',
    },
    liveBadgeText: {
        color: theme.colors.text,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    liveBadgeTextActive: {
        color: '#22C55E',
    },
    titleText: {
        color: theme.colors.text,
        fontSize: theme.typography.title,
        fontWeight: '800',
        marginBottom: theme.spacing.xs,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
    },
    subtitleHighlight: {
        color: theme.colors.primary,
        fontWeight: '800',
    },

    wheelShell: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: theme.spacing.xl,
        paddingTop: WHEEL_TOP_OFFSET,
        paddingBottom: 16,
    },

    wheelGlowOuter: {
        position: 'absolute',
        width: FRAME_SIZE + 80,
        height: FRAME_SIZE + 80,
        borderRadius: (FRAME_SIZE + 80) / 2,
        backgroundColor: 'rgba(91,124,255,0.15)',
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - (FRAME_SIZE + 80) / 2,
    },
    wheelGlow: {
        position: 'absolute',
        width: FRAME_SIZE + 20,
        height: FRAME_SIZE + 20,
        borderRadius: (FRAME_SIZE + 20) / 2,
        backgroundColor: 'rgba(91,124,255,0.22)',
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - (FRAME_SIZE + 20) / 2,
    },

    tickRing: {
        position: 'absolute',
        width: TICK_RING_SIZE,
        height: TICK_RING_SIZE,
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - TICK_RING_SIZE / 2,
    },
    tickWrapper: {
        position: 'absolute',
        width: TICK_RING_SIZE,
        height: TICK_RING_SIZE,
        top: 0,
        left: 0,
        alignItems: 'center',
    },
    tick: {
        position: 'absolute',
        top: 0,
        borderRadius: 1,
        backgroundColor: 'rgba(255,255,255,0.18)',
    },
    tickMajor: {
        width: 2,
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.32)',
    },
    tickMinor: {
        width: 1.5,
        height: 5,
    },

    pointerWrap: {
        position: 'absolute',
        top: 26,
        zIndex: 20,
        alignItems: 'center',
    },
    pointerGlow: {
        position: 'absolute',
        top: 10,
        alignSelf: 'center',
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    pointerStem: {
        width: 5,
        height: 9,
        backgroundColor: theme.colors.white,
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
    },
    pointerTriangle: {
        width: 0,
        height: 0,
        borderLeftWidth: 12,
        borderRightWidth: 12,
        borderTopWidth: 22,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: theme.colors.white,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
    },

    wheelFrame: {
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        borderRadius: FRAME_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.10)',
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.28,
        shadowRadius: 24,
        elevation: 14,
    },
    wheelInnerRing: {
        width: INNER_RING_SIZE,
        height: INNER_RING_SIZE,
        borderRadius: INNER_RING_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.18)',
        overflow: 'hidden',
    },

    centerHub: {
        position: 'absolute',
        width: HUB_OUTER,
        height: HUB_OUTER,
        borderRadius: HUB_OUTER / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.background,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.14)',
        left: '50%',
        marginLeft: -HUB_OUTER / 2,
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - HUB_OUTER / 2,
        zIndex: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.45,
        shadowRadius: 10,
        elevation: 10,
    },
    centerHubRing: {
        width: HUB_MID,
        height: HUB_MID,
        borderRadius: HUB_MID / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.25)',
    },
    centerHubCore: {
        width: HUB_CORE,
        height: HUB_CORE,
        borderRadius: HUB_CORE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
    },
    centerDotText: {
        fontSize: 18,
    },

    optionsCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginBottom: theme.spacing.lg,
        ...theme.shadow.card,
    },
    optionsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.md,
    },
    optionsTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '700',
    },
    optionsCountBadge: {
        backgroundColor: 'rgba(91,124,255,0.12)',
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.22)',
    },
    optionsCount: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
    optionTags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
    },
    optionTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: 1,
        gap: 6,
    },
    optionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    optionTagText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '700',
        maxWidth: 120,
    },

    footerActions: {
        marginTop: theme.spacing.sm,
    },
    showMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        marginTop: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
        borderTopWidth: 1,
        borderTopColor: theme.colors.border,
    },
    showMoreText: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
});