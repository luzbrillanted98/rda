import React from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { router } from 'expo-router';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import AppInput from '@/components/ui/AppInput';
import { theme } from '@/theme';
import { useAIStore } from '@/modules/ai/store/aiStore';
import type { AIRecommendationCategory } from '@/modules/ai/types';

const categories: { key: AIRecommendationCategory; label: string }[] = [
    { key: 'general', label: 'General' },
    { key: 'food', label: 'Food' },
    { key: 'movie', label: 'Movie' },
    { key: 'activity', label: 'Activity' },
];

export default function AIIndexScreen() {
    const prompt = useAIStore((state) => state.prompt);
    const category = useAIStore((state) => state.category);
    const loading = useAIStore((state) => state.loading);
    const error = useAIStore((state) => state.error);
    const setPrompt = useAIStore((state) => state.setPrompt);
    const setCategory = useAIStore((state) => state.setCategory);
    const generateResult = useAIStore((state) => state.generateResult);
    const clearError = useAIStore((state) => state.clearError);

    const onGenerate = async () => {
        if (!prompt.trim()) {
            Alert.alert('Missing information', 'Please describe what you need help deciding.');
            return;
        }

        clearError();
        const result = await generateResult();

        if (result) {
            router.push('/ai/result');
        }
    };

    return (
        <AppScreen>
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.heroCard}>
                    <Text style={styles.eyebrow}>AI SUGGESTIONS</Text>
                    <Text style={styles.title}>Ask for a smart recommendation</Text>
                    <Text style={styles.subtitle}>
                        Describe what you need help with, choose a category, and get a set
                        of suggestions you can also turn into a wheel.
                    </Text>
                </View>

                <View style={styles.section}>
                    <AppInput
                        label="What do you need help deciding?"
                        placeholder="Example: I want to eat something tasty tonight"
                        value={prompt}
                        onChangeText={setPrompt}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        style={styles.multilineInput}
                        editable={!loading}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Category</Text>

                    <View style={styles.categoryRow}>
                        {categories.map((item) => {
                            const active = category === item.key;

                            return (
                                <TouchableOpacity
                                    key={item.key}
                                    activeOpacity={0.9}
                                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                                    onPress={() => !loading && setCategory(item.key)}
                                >
                                    <Text
                                        style={[
                                            styles.categoryChipText,
                                            active && styles.categoryChipTextActive,
                                        ]}
                                    >
                                        {item.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {error ? (
                    <View style={styles.errorCard}>
                        <Text style={styles.errorTitle}>Something went wrong</Text>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                ) : null}

                <View style={styles.footerCard}>
                    <Text style={styles.footerTitle}>
                        {loading ? 'AI is thinking...' : 'Generate suggestions'}
                    </Text>
                    <Text style={styles.footerText}>
                        {loading
                            ? 'Preparing suggestions, hang tight.'
                            : 'The app will create multiple suggestions and you can convert them into a decision wheel.'}
                    </Text>

                    <AppButton
                        title={loading ? 'Generating...' : 'Generate AI Suggestions'}
                        onPress={onGenerate}
                        loading={loading}
                        disabled={loading}
                    />
                </View>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: theme.spacing.xxl,
    },
    heroCard: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.xxl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginTop: theme.spacing.md,
        marginBottom: theme.spacing.lg,
        ...theme.shadow.card,
    },
    eyebrow: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 1.2,
        marginBottom: theme.spacing.sm,
    },
    title: {
        color: theme.colors.text,
        fontSize: theme.typography.title,
        fontWeight: '800',
        marginBottom: theme.spacing.sm,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 24,
    },
    section: {
        marginBottom: theme.spacing.lg,
    },
    sectionTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '700',
        marginBottom: theme.spacing.md,
    },
    categoryRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
    },
    categoryChip: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: theme.radius.pill,
    },
    categoryChipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    categoryChipText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
    categoryChipTextActive: {
        color: theme.colors.white,
    },
    errorCard: {
        backgroundColor: 'rgba(239,68,68,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(239,68,68,0.22)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
    },
    errorTitle: {
        color: theme.colors.danger,
        fontSize: theme.typography.body,
        fontWeight: '800',
        marginBottom: 4,
    },
    errorText: {
        color: theme.colors.danger,
        fontSize: theme.typography.caption,
        lineHeight: 20,
        opacity: 0.8,
    },
    footerCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    footerTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '700',
        marginBottom: theme.spacing.xs,
    },
    footerText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
        marginBottom: theme.spacing.md,
    },
    multilineInput: {
        minHeight: 110,
        paddingTop: 14,
    },
});