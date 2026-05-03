import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppScreen from '@/components/layout/AppScreen';
import AppSearchBar from '@/components/ui/AppSearchBar';
import { theme } from '@/theme';
import { TVDB_DISPLAY_GENRES } from '@/services/api/tvdbService';
import { fetchMealCategories, MEAL_AREAS, type MealCategory } from '@/services/api/mealService';
import { GAME_GENRES, GAME_GENRE_LABELS } from '@/services/api/gameService';
import { MOVIE_GENRES } from '@/services/api/omdbService';
import { TMDB_MOVIE_GENRE_FALLBACK } from '@/services/api/tmdbService';
import { fetchLastFmGenres, LASTFM_GENRES, type LastFmGenre } from '@/services/api/lastfmService';
import { BOOK_GENRES, fetchBookGenres, type BookGenre } from '@/services/api/googleBooksService';

const ACTIVITY_CATEGORIES = [
    {
        id: 'outdoor',
        title: 'Outdoor',
        description: 'Parks, hiking, cycling and more.',
        icon: 'leaf-outline' as const,
        options: ['Go to the park', 'Ride a bike', 'Go for a walk', 'Have a picnic', 'Take photos', 'Go for a run'],
    },
    {
        id: 'indoor',
        title: 'Indoor',
        description: 'Fun things you can do at home.',
        icon: 'home-outline' as const,
        options: ['Watch a movie', 'Read a book', 'Play a game', 'Cook something', 'Listen to music', 'Draw or paint', 'Listen to a podcast'],
    },
    {
        id: 'social',
        title: 'Social',
        description: 'Things to do with friends.',
        icon: 'people-outline' as const,
        options: ['Go to a cafe', 'Go to the cinema', 'Bowling', 'Escape room', 'Grab dinner', 'Go camping'],
    },
    {
        id: 'creative',
        title: 'Creative',
        description: 'Creative and productive activities.',
        icon: 'color-palette-outline' as const,
        options: ['Write something', 'Play an instrument', 'Edit photos', 'Shoot a video', 'Paint', 'Do crafts'],
    },
    {
        id: 'wellness',
        title: 'Wellness',
        description: 'Take care of yourself.',
        icon: 'heart-outline' as const,
        options: ['Do yoga', 'Meditate', 'Take a nap', 'Take a bath', 'Write in a journal', 'Work out'],
    },
];

type CategoryType = 'shows' | 'food' | 'activities' | 'games' | 'music' | 'books';

function qIncludes(text: string, q: string) {
    const qq = (q ?? '').trim().toLowerCase();
    if (!qq) return true;
    return (text ?? '').toLowerCase().includes(qq);
}

function SectionHeader({
    eyebrow,
    title,
    subtitle,
    rightNote,
    accentColor,
}: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    rightNote?: string;
    accentColor: string;
}) {
    return (
        <View style={styles.sectionHeader}>
            <View style={{ flex: 1 }}>
                {!!eyebrow && <Text style={[styles.sectionEyebrow, { color: accentColor }]}>{eyebrow}</Text>}
                <Text style={styles.sectionTitle}>{title}</Text>
                {!!subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
            </View>

            {!!rightNote && (
                <View style={styles.sectionRightPill}>
                    <Text style={styles.sectionRightText}>{rightNote}</Text>
                </View>
            )}
        </View>
    );
}

function GridTile({
    title,
    subtitle,
    icon,
    color,
    onPress,
    badgeText,
}: {
    title: string;
    subtitle?: string;
    icon: React.ComponentProps<typeof Ionicons>['name'];
    color: string;
    onPress: () => void;
    badgeText?: string;
}) {
    return (
        <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={styles.tile}>
            <View style={[styles.tileGlow, { backgroundColor: color + '18' }]} />

            <View style={styles.tileTopRow}>
                <View style={[styles.tileIconWrap, { backgroundColor: color + '16', borderColor: color + '2E' }]}>
                    <Ionicons name={icon} size={18} color={color} />
                </View>

                {!!badgeText && (
                    <View style={styles.tileBadge}>
                        <Text style={styles.tileBadgeText}>{badgeText}</Text>
                    </View>
                )}
            </View>

            <Text style={styles.tileTitle} numberOfLines={2}>
                {title}
            </Text>

            {!!subtitle && (
                <Text style={styles.tileSubtitle} numberOfLines={2}>
                    {subtitle}
                </Text>
            )}

            <View style={styles.tileFooter}>
                <View style={[styles.dot, { backgroundColor: color }]} />
                <Text style={styles.tileFooterText}>Tap to browse</Text>
            </View>
        </TouchableOpacity>
    );
}

function EmptyResults({ query }: { query: string }) {
    return (
        <View style={styles.emptyBox}>
            <Ionicons name="search-outline" size={20} color={theme.colors.textMuted} />
            <Text style={styles.emptyTitle}>No results</Text>
            <Text style={styles.emptyText}>No matches for &quot;{query.trim()}&quot;.</Text>
        </View>
    );
}

export default function DiscoverCategoryScreen() {
    const { type } = useLocalSearchParams<{ type: string }>();
    const categoryType = (type ?? 'shows') as CategoryType;

    const [mealCategories, setMealCategories] = useState<MealCategory[]>([]);
    const [musicGenres, setMusicGenres] = useState<LastFmGenre[]>([]);
    const [bookGenres, setBookGenres] = useState<BookGenre[]>([]);
    const [loading, setLoading] = useState(false);
    const [showTab, setShowTab] = useState<'series' | 'movies'>('series');
    const [query, setQuery] = useState('');

    useEffect(() => {
        if (categoryType === 'food') {
            setLoading(true);
            fetchMealCategories()
                .then(setMealCategories)
                .finally(() => setLoading(false));
        }
    }, [categoryType]);

    useEffect(() => {
        if (categoryType === 'music') {
            setLoading(true);
            fetchLastFmGenres()
                .then(setMusicGenres)
                .finally(() => setLoading(false));
        }
    }, [categoryType]);

    useEffect(() => {
        if (categoryType === 'books') {
            setLoading(true);
            fetchBookGenres()
                .then(setBookGenres)
                .finally(() => setLoading(false));
        }
    }, [categoryType]);

    const config = useMemo(() => ({
        shows: {
            eyebrow: 'TV & MOVIES',
            title: 'Pick a genre',
            subtitle: 'Choose a genre, pick your favorites and spin.',
            color: '#5B7CFF',
        },
        food: {
            eyebrow: 'FOOD',
            title: 'What are you craving?',
            subtitle: 'Pick a cuisine or category to build your wheel.',
            color: '#F59E0B',
        },
        activities: {
            eyebrow: 'ACTIVITIES',
            title: 'Choose a vibe',
            subtitle: 'Pick a category and let the wheel decide.',
            color: '#22C55E',
        },
        games: {
            eyebrow: 'GAMES',
            title: 'Choose a genre',
            subtitle: 'Pick a genre and build a game wheel.',
            color: '#A855F7',
        },
        music: {
            eyebrow: 'MUSIC',
            title: 'Choose a genre',
            subtitle: 'Pick a music genre and build a playlist wheel.',
            color: '#EC4899',
        },
        books: {
            eyebrow: 'BOOKS',
            title: 'Pick a genre',
            subtitle: 'Choose a book genre, pick your favorites and spin.',
            color: '#10B981',
        },
    }[categoryType] ?? {
        eyebrow: 'DISCOVER',
        title: 'Pick a genre',
        subtitle: 'Choose a category.',
        color: theme.colors.primary,
    }), [categoryType]);

    const searchPlaceholder = useMemo(() => {
        if (categoryType === 'shows') {
            return showTab === 'movies'
                ? 'Search movie genres…'
                : 'Search series genres…';
        }
        if (categoryType === 'food') return 'Search cuisines & categories…';
        if (categoryType === 'games') return 'Search game genres…';
        if (categoryType === 'activities') return 'Search activity types…';
        if (categoryType === 'music') return 'Search music genres…';
        if (categoryType === 'books') return 'Search book genres…';
        return 'Search…';
    }, [categoryType, showTab]);

    const seriesTiles = TVDB_DISPLAY_GENRES
        .filter((genre) => qIncludes(genre, query))
        .map((genre) => ({
            key: `series-${genre}`,
            title: genre,
            icon: 'tv-outline' as const,
            subtitle: 'Series',
            onPress: () =>
                router.push({
                    pathname: '/discover/items',
                    params: { type: 'shows', genre, title: `${genre} Series` },
                }),
        }));

    const movieTiles = TMDB_MOVIE_GENRE_FALLBACK
        .filter((g) => qIncludes(g.name, query))
        .map((g) => ({
            key: `movie-${g.id}`,
            title: g.name,
            icon: 'film-outline' as const,
            onPress: () =>
                router.push({
                    pathname: '/discover/items',
                    params: {
                        type: 'movies',
                        genre: g.name,
                        genreId: String(g.id),
                        title: `${g.name} Movies`,
                    },
                }),
        }));

    const filteredAreas = MEAL_AREAS.filter((a) => qIncludes(a, query));
    const filteredMealCategories = mealCategories.filter((c) => qIncludes(c.name, query));
    const filteredActivities = ACTIVITY_CATEGORIES.filter((c) => qIncludes(`${c.title} ${c.description}`, query));
    const filteredGameGenres = GAME_GENRES.filter((g) => qIncludes(GAME_GENRE_LABELS[g] ?? g, query));
    const filteredMusicGenres = musicGenres.filter((g) => qIncludes(g.name, query));
    const filteredBookGenres = bookGenres.filter((g) => qIncludes(g.name, query));

    return (
        <AppScreen>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <TouchableOpacity activeOpacity={0.8} onPress={() => router.back()} style={styles.backRow}>
                        <Ionicons name="chevron-back" size={18} color={theme.colors.textMuted} />
                        <Text style={styles.backLabel}>Discover</Text>
                    </TouchableOpacity>

                    <Text style={[styles.eyebrow, { color: config.color }]}>{config.eyebrow}</Text>
                    <Text style={styles.title}>{config.title}</Text>
                    <Text style={styles.subtitle}>{config.subtitle}</Text>

                    <AppSearchBar
                        value={query}
                        onChangeText={setQuery}
                        placeholder={searchPlaceholder}
                        style={{ marginTop: theme.spacing.md }}
                    />

                    {categoryType === 'shows' && (
                        <View style={styles.segment}>
                            <TouchableOpacity
                                activeOpacity={0.9}
                                style={[styles.segmentBtn, showTab === 'series' && styles.segmentBtnActive]}
                                onPress={() => setShowTab('series')}
                            >
                                <Ionicons name="tv-outline" size={15} color={showTab === 'series' ? config.color : theme.colors.textMuted} />
                                <Text style={[styles.segmentText, showTab === 'series' && { color: config.color }]}>Series</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                activeOpacity={0.9}
                                style={[styles.segmentBtn, showTab === 'movies' && styles.segmentBtnActive]}
                                onPress={() => setShowTab('movies')}
                            >
                                <Ionicons name="film-outline" size={15} color={showTab === 'movies' ? config.color : theme.colors.textMuted} />
                                <Text style={[styles.segmentText, showTab === 'movies' && { color: config.color }]}>Movies</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {loading ? (
                    <View style={styles.loadingWrap}>
                        <ActivityIndicator size="large" color={config.color} />
                        <Text style={styles.loadingText}>Loading...</Text>
                    </View>
                ) : (
                    <>
                        {categoryType === 'shows' && (
                            <>
                                <SectionHeader
                                    title={showTab === 'series' ? 'Series genres' : 'Movie genres'}
                                    subtitle={showTab === 'series' ? 'Discover series by genre.' : 'Discover movies by genre.'}
                                    rightNote={showTab === 'series' ? `${seriesTiles.length}` : `${movieTiles.length}`}
                                    accentColor={config.color}
                                />

                                {(showTab === 'series' ? seriesTiles : movieTiles).length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {(showTab === 'series' ? seriesTiles : movieTiles).map((t) => (
                                            <GridTile
                                                key={t.key}
                                                title={t.title}
                                                icon={t.icon}
                                                color={config.color}
                                                badgeText={(t as any).badgeText}
                                                onPress={t.onPress}
                                            />
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {categoryType === 'food' && (
                            <>
                                <SectionHeader
                                    eyebrow="MEALDB"
                                    title="Cuisines"
                                    subtitle="Pick a region"
                                    rightNote={`${filteredAreas.length}`}
                                    accentColor={config.color}
                                />

                                {filteredAreas.length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {filteredAreas.map((area) => (
                                            <GridTile
                                                key={`area-${area}`}
                                                title={area}
                                                subtitle="Cuisine"
                                                icon="globe-outline"
                                                color={config.color}
                                                onPress={() =>
                                                    router.push({
                                                        pathname: '/discover/items',
                                                        params: { type: 'food', genre: area, filterType: 'area' },
                                                    })
                                                }
                                            />
                                        ))}
                                    </View>
                                )}

                                <View style={{ height: theme.spacing.lg }} />

                                <SectionHeader
                                    eyebrow="MEALDB"
                                    title="Categories"
                                    subtitle="Pick a category"
                                    rightNote={`${filteredMealCategories.length}`}
                                    accentColor={config.color}
                                />

                                {filteredMealCategories.length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {filteredMealCategories.map((cat) => (
                                            <GridTile
                                                key={`meal-category-${cat.id}`}
                                                title={cat.name}
                                                subtitle="Category"
                                                icon="restaurant-outline"
                                                color={config.color}
                                                onPress={() =>
                                                    router.push({
                                                        pathname: '/discover/items',
                                                        params: { type: 'food', genre: cat.name, filterType: 'category' },
                                                    })
                                                }
                                            />
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {categoryType === 'activities' && (
                            <>
                                <SectionHeader
                                    eyebrow="IDEAS"
                                    title="Activity types"
                                    subtitle="Pick a vibe"
                                    rightNote={`${filteredActivities.length}`}
                                    accentColor={config.color}
                                />

                                {filteredActivities.length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {filteredActivities.map((cat) => (
                                            <GridTile
                                                key={`activity-${cat.id}`}
                                                title={cat.title}
                                                subtitle={cat.description}
                                                icon={cat.icon}
                                                color={config.color}
                                                badgeText={`${cat.options.length}`}
                                                onPress={() =>
                                                    router.push({
                                                        pathname: '/discover/items',
                                                        params: {
                                                            type: 'activities',
                                                            genre: cat.id,
                                                            staticOptions: JSON.stringify(cat.options),
                                                            title: cat.title,
                                                        },
                                                    })
                                                }
                                            />
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {categoryType === 'games' && (
                            <>
                                <SectionHeader
                                    eyebrow="FREE-TO-PLAY"
                                    title="Game genres"
                                    subtitle="Pick a genre"
                                    rightNote={`${filteredGameGenres.length}`}
                                    accentColor={config.color}
                                />

                                {filteredGameGenres.length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {filteredGameGenres.map((genre) => (
                                            <GridTile
                                                key={`game-${genre}`}
                                                title={GAME_GENRE_LABELS[genre] ?? genre}
                                                subtitle="Free-to-play"
                                                icon="game-controller-outline"
                                                color={config.color}
                                                onPress={() =>
                                                    router.push({
                                                        pathname: '/discover/items',
                                                        params: { type: 'games', genre },
                                                    })
                                                }
                                            />
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {categoryType === 'music' && (
                            <>
                                <SectionHeader
                                    eyebrow="LAST.FM"
                                    title="Music genres"
                                    subtitle="Pick a genre"
                                    rightNote={`${filteredMusicGenres.length}`}
                                    accentColor={config.color}
                                />

                                {filteredMusicGenres.length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {filteredMusicGenres.map((genre) => (
                                            <GridTile
                                                key={`music-${genre.id}`}
                                                title={genre.name}
                                                subtitle="Genre"
                                                icon="musical-notes-outline"
                                                color={config.color}
                                                onPress={() =>
                                                    router.push({
                                                        pathname: '/discover/items',
                                                        params: {
                                                            type: 'music',
                                                            genre: genre.name,
                                                            genreId: String(genre.id),
                                                        },
                                                    })
                                                }
                                            />
                                        ))}
                                    </View>
                                )}
                            </>
                        )}

                        {categoryType === 'books' && (
                            <>
                                <SectionHeader
                                    eyebrow="GOOGLE BOOKS"
                                    title="Book genres"
                                    subtitle="Pick a genre"
                                    rightNote={`${filteredBookGenres.length}`}
                                    accentColor={config.color}
                                />

                                {filteredBookGenres.length === 0 && query.trim().length > 0 ? (
                                    <EmptyResults query={query} />
                                ) : (
                                    <View style={styles.grid}>
                                        {filteredBookGenres.map((genre) => (
                                            <GridTile
                                                key={`book-${genre.id}`}
                                                title={genre.name}
                                                subtitle="Genre"
                                                icon="book-outline"
                                                color={config.color}
                                                onPress={() =>
                                                    router.push({
                                                        pathname: '/discover/items',
                                                        params: {
                                                            type: 'books',
                                                            genre: genre.id,
                                                            title: `${genre.name} Books`,
                                                        },
                                                    })
                                                }
                                            />
                                        ))}
                                    </View>
                                )}
                            </>
                        )}
                    </>
                )}
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
    },

    header: {
        marginBottom: theme.spacing.md,
    },

    backRow: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        marginBottom: theme.spacing.md,
    },
    backLabel: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        marginLeft: 4,
        fontWeight: '700',
    },

    eyebrow: {
        fontSize: theme.typography.caption,
        fontWeight: '900',
        letterSpacing: 1.4,
        marginBottom: theme.spacing.sm,
    },
    title: {
        color: theme.colors.text,
        fontSize: theme.typography.title,
        fontWeight: '900',
        marginBottom: theme.spacing.xs,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
    },

    segment: {
        flexDirection: 'row',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: 4,
        marginTop: theme.spacing.md,
        gap: 4,
        ...theme.shadow.card,
    },
    segmentBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingVertical: 11,
        borderRadius: theme.radius.lg,
    },
    segmentBtnActive: {
        backgroundColor: theme.colors.surfaceAlt,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    segmentText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 0.3,
    },

    loadingWrap: {
        alignItems: 'center',
        paddingTop: theme.spacing.xxl,
        gap: theme.spacing.md,
    },
    loadingText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        fontWeight: '600',
    },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: theme.spacing.md,
        marginTop: theme.spacing.lg,
        marginBottom: theme.spacing.sm,
    },
    sectionEyebrow: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1.5,
        marginBottom: 6,
    },
    sectionTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '900',
    },
    sectionSubtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        lineHeight: 18,
        marginTop: 4,
        fontWeight: '600',
    },
    sectionRightPill: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    sectionRightText: {
        color: theme.colors.textMuted,
        fontSize: 12,
        fontWeight: '900',
    },

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: theme.spacing.sm,
        rowGap: theme.spacing.sm,
    },

    tile: {
        width: '48.5%',
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        overflow: 'hidden',
        ...theme.shadow.card,
    },
    tileGlow: {
        position: 'absolute',
        top: -24,
        right: -24,
        width: 110,
        height: 110,
        borderRadius: 80,
    },
    tileTopRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    tileIconWrap: {
        width: 38,
        height: 38,
        borderRadius: 16,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    tileBadge: {
        backgroundColor: theme.colors.surfaceAlt,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 8,
        paddingVertical: 4,
    },
    tileBadgeText: {
        color: theme.colors.textMuted,
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 0.3,
    },
    tileTitle: {
        marginTop: 12,
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '900',
        lineHeight: 20,
    },
    tileSubtitle: {
        marginTop: 6,
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        lineHeight: 18,
        fontWeight: '600',
    },
    tileFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 12,
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: 999,
    },
    tileFooterText: {
        color: theme.colors.textMuted,
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 0.2,
    },

    emptyBox: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        alignItems: 'center',
        gap: 8,
        ...theme.shadow.card,
    },
    emptyTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '900',
    },
    emptyText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        textAlign: 'center',
        lineHeight: 22,
        fontWeight: '600',
    },
});