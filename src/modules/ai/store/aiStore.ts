import { create } from 'zustand';
import type {
    AIRecommendationCategory,
    AIResult,
} from '@/modules/ai/types';

const GROQ_API_KEY = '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';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TIMEOUT_MS = 15000;

type AIState = {
    prompt: string;
    category: AIRecommendationCategory;
    result: AIResult | null;
    loading: boolean;
    error: string | null;
    setPrompt: (prompt: string) => void;
    setCategory: (category: AIRecommendationCategory) => void;
    generateResult: () => Promise<AIResult | null>;
    clearResult: () => void;
    clearError: () => void;
};

const CATEGORY_CONTEXT: Record<AIRecommendationCategory, string> = {
    general: 'general decision making, daily activities or any topic',
    food: 'food, restaurant, cuisine or drink recommendations',
    movie: 'movie, series, documentary or content recommendations',
    activity: 'activity, hobby, sport or leisure recommendations',
};

function buildPrompt(userPrompt: string, category: AIRecommendationCategory): string {
    const context = CATEGORY_CONTEXT[category];
    return `You are a decision-making assistant. The user needs help with ${context}.

User request: "${userPrompt}"

Generate exactly 5 suggestions. Reply ONLY with valid JSON, no markdown, no explanation:

{"title":"Short descriptive title","suggestions":[{"label":"Option name","reason":"One sentence why"},{"label":"Option name","reason":"One sentence why"},{"label":"Option name","reason":"One sentence why"},{"label":"Option name","reason":"One sentence why"},{"label":"Option name","reason":"One sentence why"}]}`;
}

function extractJSON(text: string): string {
    let cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
        cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }
    return cleaned;
}

async function fetchWithTimeout(url: string, options: RequestInit, ms: number): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        return res;
    } finally {
        clearTimeout(timer);
    }
}

async function callGroq(
    userPrompt: string,
    category: AIRecommendationCategory
): Promise<{ title: string; suggestions: { label: string; reason: string }[] }> {
    const body = {
        model: 'llama-3.1-8b-instant',
        messages: [
            {
                role: 'user',
                content: buildPrompt(userPrompt, category),
            },
        ],
        temperature: 0.7,
        max_tokens: 1024,
    };

    let response: Response;
    try {
        response = await fetchWithTimeout(
            GROQ_URL,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${GROQ_API_KEY}`,
                },
                body: JSON.stringify(body),
            },
            TIMEOUT_MS
        );
    } catch (err: any) {
        if (err?.name === 'AbortError') {
            throw new Error('İstek zaman aşımına uğradı. İnternet bağlantını kontrol et.');
        }
        throw new Error('Sunucuya bağlanılamadı: ' + (err?.message ?? 'Bilinmeyen hata'));
    }

    if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err?.error?.message ?? `HTTP ${response.status}`);
    }

    const data = await response.json();
    const text: string = data?.choices?.[0]?.message?.content ?? '';

    if (!text) throw new Error('AI boş yanıt döndürdü');

    const cleaned = extractJSON(text);
    let parsed: { title: string; suggestions: { label: string; reason: string }[] };

    try {
        parsed = JSON.parse(cleaned);
    } catch {
        throw new Error('AI yanıtı işlenemedi, tekrar dene.');
    }

    if (!parsed.title || !Array.isArray(parsed.suggestions) || parsed.suggestions.length === 0) {
        throw new Error('Geçersiz AI yanıtı');
    }

    return parsed;
}

export const useAIStore = create<AIState>((set, get) => ({
    prompt: '',
    category: 'general',
    result: null,
    loading: false,
    error: null,

    setPrompt: (prompt) => set({ prompt }),
    setCategory: (category) => set({ category }),
    clearResult: () => set({ result: null }),
    clearError: () => set({ error: null }),

    generateResult: async () => {
        const { prompt, category } = get();
        if (!prompt.trim()) return null;

        set({ loading: true, error: null });

        try {
            const parsed = await callGroq(prompt.trim(), category);

            const result: AIResult = {
                prompt: prompt.trim(),
                category,
                title: parsed.title,
                suggestions: parsed.suggestions.map(
                    (item: { label: string; reason: string }, index: number) => ({
                        id: `${Date.now()}-${index}`,
                        label: item.label,
                        reason: item.reason,
                    })
                ),
                createdAt: Date.now(),
            };

            set({ result, loading: false });
            return result;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Bir hata oluştu, tekrar dene.';
            set({ error: message, loading: false });
            return null;
        }
    },
}));