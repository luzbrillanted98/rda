import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Clipboard,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import { theme } from '@/theme';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import { saveHistoryItem } from '@/services/storage/historyStorage';
import { getSettings } from '@/hooks/useSettings';
import { fetchTVDBTitleByName } from '@/services/api/tvdbService';
import { fetchLastFmTrackDetail } from '@/services/api/lastfmService';
import { fetchBookDetail } from '@/services/api/googleBooksService';
import { Linking } from 'react-native';
import {
  fetchTMDBMovieDetails,
  searchTMDBMovieTopMatch,
  tmdbPosterUrl,
} from '@/services/api/tmdbService';
import { hapticSpinResult } from '@/services/haptics/haptics';


// ── Confetti ─────────────────────────────────────────────────────
const COLORS = ['#5B7CFF', '#A855F7', '#F59E0B', '#22C55E', '#EF4444', '#EC4899'];
const PARTICLE_COUNT = 28;

function ConfettiParticle({ delay }: { delay: number }) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const startX = Math.random() * 340 - 170;
  const endX = startX + (Math.random() * 120 - 60);
  const isCircle = Math.random() > 0.5;
  const size = Math.random() * 8 + 5;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(x, { toValue: startX, duration: 0, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(y, { toValue: 380, duration: 1400, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(x, { toValue: endX, duration: 1400, useNativeDriver: true }),
        Animated.timing(rotate, { toValue: Math.random() > 0.5 ? 1 : -1, duration: 1400, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 1400, delay: 600, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const spin = rotate.interpolate({ inputRange: [-1, 1], outputRange: ['-360deg', '360deg'] });

  return (
    <Animated.View
      style={{
        position: 'absolute', top: 0, left: '50%',
        width: size, height: isCircle ? size : size * 1.6,
        borderRadius: isCircle ? size / 2 : 2,
        backgroundColor: color,
        transform: [{ translateX: x }, { translateY: y }, { rotate: spin }, { scale }],
        opacity,
      }}
    />
  );
}

function Confetti() {
  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <ConfettiParticle key={i} delay={i * 40} />
      ))}
    </View>
  );
}

// ── Pulse ring ───────────────────────────────────────────────────
function PulseRing() {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.35, duration: 1200, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: 1200, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0, duration: 1200, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.5, duration: 1200, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[styles.pulseRing, { transform: [{ scale }], opacity }]}
      pointerEvents="none"
    />
  );
}

// ── Info card tipleri ────────────────────────────���───────────────
type InfoCard = {
  type: 'show' | 'meal' | 'game' | 'movie' | 'music' | 'books';
  mediaType?: 'series' | 'movie';
  title: string;
  image?: string;
  description?: string;
  tags: string[];
  extra?: { label: string; value: string }[];
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function detectCategory(title: string, label: string): 'show' | 'meal' | 'game' | 'music' | 'books' | null {
  const combined = (title + ' ' + label).toLowerCase();
  const showKeywords = ['movie', 'film', 'show', 'series', 'watch', 'tv', 'drama', 'comedy', 'thriller', 'anime'];
  const mealKeywords = ['food', 'eat', 'meal', 'dinner', 'lunch', 'breakfast', 'restaurant', 'cook', 'recipe', 'yemek', 'cuisine'];
  const gameKeywords = ['game', 'play', 'gaming', 'oyun', 'gece', 'night'];
  const musicKeywords = ['track', 'music', 'song', 'listen', 'artist', 'album', 'müzik'];
  const bookKeywords = ['book', 'read', 'novel', 'fiction', 'author', 'chapter', 'library'];

  if (bookKeywords.some(k => combined.includes(k))) return 'books';
  if (musicKeywords.some(k => combined.includes(k))) return 'music';
  if (showKeywords.some(k => combined.includes(k))) return 'show';
  if (mealKeywords.some(k => combined.includes(k))) return 'meal';
  if (gameKeywords.some(k => combined.includes(k))) return 'game';
  return null;
}

function detectPreferredScreenType(title: string, label: string): 'series' | 'movie' | undefined {
  const combined = (title + ' ' + label).toLowerCase();
  if (combined.includes('movie') || combined.includes('film')) return 'movie';
  if (combined.includes('series') || combined.includes('show') || combined.includes('tv')) return 'series';
  return undefined;
}

function toYear(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  if (typeof dateStr !== 'string') return undefined;
  if (dateStr.length < 4) return undefined;
  return dateStr.slice(0, 4);
}

function toRating(voteAverage?: number): string | undefined {
  if (typeof voteAverage !== 'number') return undefined;
  if (Number.isNaN(voteAverage)) return undefined;
  return voteAverage.toFixed(1);
}

async function fetchTMDBMovieInfoCardByTitle(label: string): Promise<InfoCard | null> {
  const top = await searchTMDBMovieTopMatch(label);
  if (!top) return null;

  const details = await fetchTMDBMovieDetails(top.id);
  const title = details?.title ?? top.title ?? label;

  const year = toYear(details?.release_date ?? top.release_date);
  const rating = toRating(details?.vote_average ?? top.vote_average);

  const genres = (details?.genres ?? [])
    .map((g) => g?.name)
    .filter(Boolean)
    .slice(0, 3) as string[];

  return {
    type: 'movie',
    mediaType: 'movie',
    title,
    image: tmdbPosterUrl(details?.poster_path ?? top.poster_path, 'w342'),
    description: (details?.overview ?? top.overview)
      ? stripHtml(String(details?.overview ?? top.overview)).slice(0, 220) + '…'
      : undefined,
    tags: ['Movie', ...genres, year].filter(Boolean) as string[],
    extra: [
      year ? { label: 'Year', value: year } : null,
      rating ? { label: 'Score', value: rating } : null,
      details?.runtime ? { label: 'Runtime', value: `${details.runtime} min` } : null,
      details?.original_language ? { label: 'Language', value: details.original_language.toUpperCase() } : null,
      { label: 'Source', value: 'Powered by TMDB' },
    ].filter(Boolean) as { label: string; value: string }[],
  };
}

async function fetchInfoCard(
  label: string,
  category: 'show' | 'meal' | 'game' | 'music' | 'books',
  titleContext?: string,
  sourceType?: string
): Promise<InfoCard | null> {
  try {
    // movies discovery'den geldiyse TMDB
    if (sourceType === 'movies') {
      return await fetchTMDBMovieInfoCardByTitle(label);
    }

    if (category === 'show') {
      const preferredType = detectPreferredScreenType(titleContext ?? '', label);
      const item = await fetchTVDBTitleByName(label, preferredType);
      if (!item) return null;
      return {
        type: 'show',
        mediaType: item.type,
        title: item.name,
        image: item.image ?? undefined,
        description: item.overview ? stripHtml(item.overview).slice(0, 220) + '…' : undefined,
        tags: [item.type === 'movie' ? 'Movie' : 'Series', ...(item.genres?.slice(0, 3) ?? []), item.status].filter(Boolean) as string[],
        extra: [
          item.year ? { label: 'Year', value: item.year } : null,
          item.rating ? { label: 'Score', value: item.rating } : null,
          item.network ? { label: item.type === 'movie' ? 'Studio / Network' : 'Network', value: item.network } : null,
          item.language ? { label: 'Language', value: item.language } : null,
          item.country ? { label: 'Country', value: item.country } : null,
          { label: 'Source', value: 'Powered by TheTVDB' },
        ].filter(Boolean) as { label: string; value: string }[],
      };
    }

    if (category === 'meal') {
      const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(label)}`);
      const data = await res.json();
      const meal = data?.meals?.[0];
      if (!meal) return null;
      const ingredients: string[] = [];
      for (let i = 1; i <= 5; i++) {
        const ing = meal[`strIngredient${i}`];
        if (ing && ing.trim()) ingredients.push(ing);
      }
      return {
        type: 'meal',
        title: meal.strMeal,
        image: meal.strMealThumb,
        description: meal.strInstructions ? meal.strInstructions.slice(0, 200) + '…' : undefined,
        tags: [meal.strCategory, meal.strArea].filter(Boolean),
        extra: [
          ingredients.length ? { label: 'Main ingredients', value: ingredients.join(', ') } : null,
          meal.strYoutube ? { label: 'Recipe video', value: 'YouTube' } : null,
        ].filter(Boolean) as { label: string; value: string }[],
      };
    }

    if (category === 'game') {
      const res = await fetch(`https://www.freetogame.com/api/games?sort-by=popularity`);
      const data: any[] = await res.json();
      const game = data?.find(g =>
        g.title?.toLowerCase().includes(label.toLowerCase()) ||
        label.toLowerCase().includes(g.title?.toLowerCase())
      );
      if (!game) return null;
      return {
        type: 'game',
        title: game.title,
        image: game.thumbnail,
        description: game.short_description,
        tags: [game.genre, game.platform].filter(Boolean),
        extra: [
          { label: 'Platform', value: game.platform },
          { label: 'Genre', value: game.genre },
        ],
      };
    }

    if (category === 'music') {
      // label format: "Track Name — Artist Name"
      const parts = label.split('—').map(s => s.trim());
      const trackName = parts[0] ?? label;
      const artistName = parts[1] ?? '';
      const detail = await fetchLastFmTrackDetail(trackName, artistName);
      if (!detail) return null;
      return {
        type: 'music',
        title: `${detail.name} — ${detail.artist}`,
        image: detail.image,
        description: undefined,
        tags: ['Music', ...(detail.tags ?? []), detail.album].filter(Boolean) as string[],
        extra: [
          detail.album ? { label: 'Album', value: detail.album } : null,
          detail.listeners ? { label: 'Listeners', value: detail.listeners } : null,
          detail.playcount ? { label: 'Play Count', value: detail.playcount } : null,
          detail.url ? { label: 'Last.fm', value: detail.url } : null,
          { label: 'Source', value: 'Powered by Last.fm' },
        ].filter(Boolean) as { label: string; value: string }[],
      };
    }

    if (category === 'books') {
      const detail = await fetchBookDetail(label);
      if (!detail) return null;
      const year = detail.publishedDate ? String(detail.publishedDate).slice(0, 4) : undefined;
      const authors = detail.authors?.join(', ');
      return {
        type: 'books',
        title: detail.title,
        image: detail.thumbnail,
        description: detail.description,
        tags: ['Book', ...(detail.categories ?? []), year].filter(Boolean) as string[],
        extra: [
          authors ? { label: 'Author', value: authors } : null,
          year ? { label: 'Year', value: year } : null,
          detail.pageCount ? { label: 'Pages', value: String(detail.pageCount) } : null,
          detail.language ? { label: 'Language', value: detail.language } : null,
          detail.averageRating ? { label: 'Rating', value: `${detail.averageRating.toFixed(1)} / 5` } : null,
          detail.previewLink ? { label: 'Google Books', value: detail.previewLink } : null,
          { label: 'Source', value: 'Powered by Google Books' },
        ].filter(Boolean) as { label: string; value: string }[],
      };
    }
  } catch {
    return null;
  }
  return null;
}

function InfoCardView({ card, slideAnim, opacityAnim }: {
  card: InfoCard;
  slideAnim: Animated.Value;
  opacityAnim: Animated.Value;
}) {
  const iconMap = {
    show: 'film-outline',
    meal: 'restaurant-outline',
    game: 'game-controller-outline',
    movie: 'film-outline',
    music: 'musical-notes-outline',
    books: 'book-outline',
  } as const;

  const colorMap: Record<InfoCard['type'], string> = {
    show: '#A78BFA',
    meal: '#F59E0B',
    game: '#22C55E',
    movie: '#5B7CFF',
    music: '#EC4899',
    books: '#10B981',
  };

  return (
    <Animated.View style={[styles.infoCard, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.infoCardHeader}>
        <View style={[styles.infoCardIconWrap, { backgroundColor: colorMap[card.type] + '18' }]}>
          <Ionicons name={iconMap[card.type]} size={16} color={colorMap[card.type]} />
        </View>
        <Text style={styles.infoCardEyebrow}>
          {card.type === 'movie'
            ? 'ABOUT THIS MOVIE'
            : card.type === 'show'
              ? (card.mediaType === 'movie' ? 'ABOUT THIS MOVIE' : 'ABOUT THIS SERIES')
              : card.type === 'meal'
                ? 'ABOUT THIS DISH'
                : card.type === 'music'
                  ? 'ABOUT THIS TRACK'
                  : card.type === 'books'
                    ? 'ABOUT THIS BOOK'
                    : 'ABOUT THIS GAME'}
        </Text>
      </View>

      <View style={styles.infoCardBody}>
        {card.image ? <Image source={{ uri: card.image }} style={styles.infoCardImage} resizeMode="cover" /> : null}

        <View style={styles.infoCardContent}>
          <Text style={styles.infoCardTitle}>{card.title}</Text>

          <View style={styles.infoCardTags}>
            {card.tags.map((tag) => (
              <View key={tag} style={styles.infoCardTag}>
                <Text style={styles.infoCardTagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {card.description ? <Text style={styles.infoCardDesc}>{card.description}</Text> : null}

      {card.extra && card.extra.length > 0 ? (
        <View style={styles.infoCardExtras}>
          {card.extra.map((e) => (
            <View key={e.label} style={styles.infoCardExtraRow}>
              <Text style={styles.infoCardExtraLabel}>{e.label}</Text>
              {e.label === 'Last.fm' ? (
                <TouchableOpacity onPress={() => Linking.openURL(e.value)}>
                  <Text style={[styles.infoCardExtraValue, { color: '#EC4899', textDecorationLine: 'underline' }]}>
                    Open on Last.fm ↗
                  </Text>
                </TouchableOpacity>
              ) : e.label === 'Google Books' ? (
                <TouchableOpacity onPress={() => Linking.openURL(e.value)}>
                  <Text style={[styles.infoCardExtraValue, { color: '#10B981', textDecorationLine: 'underline' }]}>
                    Open on Google Books ↗
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.infoCardExtraValue}>{e.value}</Text>
              )}
            </View>
          ))}
        </View>
      ) : null}
    </Animated.View>
  );
}

export default function WheelResultScreen() {
  const draft = useWheelDraftStore((state) => state.draft);
  const result = useWheelDraftStore((state) => state.result);
  const clearResult = useWheelDraftStore((state) => state.clearResult);
  const resetDraft = useWheelDraftStore((state) => state.resetDraft);

  const hasSavedRef = useRef(false);
  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  const [copied, setCopied] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [infoCard, setInfoCard] = useState<InfoCard | null>(null);
  const [infoLoading, setInfoLoading] = useState(false);

  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState(false);

  const otherOptions = draft.options
    .filter((o) => o.label.trim().length > 0 && o.label !== result?.selectedOption.label)
    .map((o) => o.label);

  useEffect(() => {
    getSettings().then((s) => {
      setSaveHistoryEnabled(!!s.saveHistory);

      if (s.showResultAnimation) {
        setShowConfetti(true);
        Animated.parallel([
          Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 10 }),
          Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(slideAnim, { toValue: 0, duration: 500, easing: Easing.out(Easing.exp), useNativeDriver: true }),
        ]).start();
      } else {
        scaleAnim.setValue(1);
        opacityAnim.setValue(1);
        slideAnim.setValue(0);
      }
    });
  }, []);

  useEffect(() => {
    const persistResult = async () => {
      if (!result || hasSavedRef.current) return;
      const settings = await getSettings();
      if (settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (settings.saveHistory) {
        await saveHistoryItem({
          id: `${result.createdAt}-${result.selectedOption.id}`,
          wheelTitle: result.title,
          selectedLabel: result.selectedOption.label,
          options: draft.options.filter((item) => item.label.trim().length > 0).map((item) => item.label),
          createdAt: result.createdAt,
          sourceType: draft.sourceType,
          sourceLabel: draft.sourceLabel,
        });
      }
      hasSavedRef.current = true;
    };
    persistResult();
  }, [result, draft]);

  useEffect(() => {
    if (!result) return;

    const label = result.selectedOption.label;
    const title = result.title;

    const category = detectCategory(title, label);
    if (!category && String(draft.sourceType ?? '') !== 'movies' && String(draft.sourceType ?? '') !== 'music' && String(draft.sourceType ?? '') !== 'books') return;

    setInfoLoading(true);
    fetchInfoCard(label, category ?? (String(draft.sourceType ?? '') === 'music' ? 'music' : String(draft.sourceType ?? '') === 'books' ? 'books' : 'show'), title, String(draft.sourceType ?? ''))
      .then((card) => setInfoCard(card))
      .finally(() => setInfoLoading(false));
  }, [result, draft.sourceType]);

  const onCopy = () => {
    if (!result) return;
    Clipboard.setString(result.selectedOption.label);
    setCopied(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setCopied(false), 2000);
  };

  const onSpinAgain = () => { clearResult(); router.replace('/wheel/spin'); };
  const onCreateNew = () => { resetDraft(); router.replace('/wheel/create'); };
  const onGoHome = () => { clearResult(); router.replace('/home'); };
  const onOpenHistory = () => { router.push('/history'); };

  if (!result) {
    return (
      <AppScreen>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="alert-circle-outline" size={28} color={theme.colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No result yet</Text>
          <Text style={styles.emptyText}>Spin the wheel first to see a result here.</Text>
          <AppButton title="Go to Spin Screen" onPress={() => router.replace('/wheel/spin')} style={{ marginTop: theme.spacing.md }} />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {showConfetti && <Confetti />}

        <Animated.View style={[styles.heroCard, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}>
          <View style={styles.winnerBadge}>
            <Ionicons name="trophy-outline" size={13} color={theme.colors.white} />
            <Text style={styles.winnerBadgeText}>THE WHEEL HAS DECIDED</Text>
          </View>

          <Text style={styles.resultTitle} numberOfLines={1}>{result.title}</Text>

          <View style={styles.resultPillWrap}>
            <PulseRing />
            <View style={styles.resultPill}>
              <View style={styles.resultPillInner}>
                <Text style={styles.resultValue} numberOfLines={2} adjustsFontSizeToFit>
                  {result.selectedOption.label}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.heroBottom}>
            <TouchableOpacity activeOpacity={0.8} style={[styles.copyBtn, copied && styles.copyBtnActive]} onPress={onCopy}>
              <Ionicons name={copied ? 'checkmark-outline' : 'copy-outline'} size={14} color={copied ? '#22C55E' : theme.colors.textMuted} />
              <Text style={[styles.copyBtnText, copied && styles.copyBtnTextActive]}>
                {copied ? 'Copied!' : 'Copy'}
              </Text>
            </TouchableOpacity>

            <View style={styles.metaRow}>
              {saveHistoryEnabled && (
                <View style={styles.metaChip}>
                  <Ionicons name="bookmark-outline" size={12} color={theme.colors.primary} />
                  <Text style={styles.metaChipText}>Saved</Text>
                </View>
              )}
              <View style={styles.metaChip}>
                <Ionicons name="radio-button-on-outline" size={12} color={theme.colors.primary} />
                <Text style={styles.metaChipText}>{draft.options.filter(o => o.label.trim()).length} opts</Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {infoLoading && (
          <Animated.View style={[styles.infoCardSkeleton, { opacity: opacityAnim }]}>
            <View style={styles.skeletonHeader} />
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, { width: '65%' }]} />
          </Animated.View>
        )}

        {!infoLoading && infoCard && (
          <InfoCardView card={infoCard} slideAnim={slideAnim} opacityAnim={opacityAnim} />
        )}

        {otherOptions.length > 0 && (
          <Animated.View style={[styles.othersCard, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.othersTitle}>Other options that didn't win</Text>
            <View style={styles.othersChips}>
              {otherOptions.slice(0, 10).map((opt) => (
                <View key={opt} style={styles.otherChip}>
                  <Text style={styles.otherChipText} numberOfLines={1}>{opt}</Text>
                </View>
              ))}
              {otherOptions.length > 10 && (
                <View style={styles.otherChip}>
                  <Text style={styles.otherChipText}>+{otherOptions.length - 10} more</Text>
                </View>
              )}
            </View>
          </Animated.View>
        )}

        <Animated.View style={[styles.actions, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
          <AppButton title="🎯  Spin Again" onPress={onSpinAgain} />
          <View style={styles.secondaryActions}>
            <TouchableOpacity activeOpacity={0.85} style={styles.secondaryBtn} onPress={onOpenHistory}>
              <Ionicons name="time-outline" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryBtnText}>History</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={styles.secondaryBtn} onPress={onCreateNew}>
              <Ionicons name="add-circle-outline" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryBtnText}>New Wheel</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={styles.secondaryBtn} onPress={onGoHome}>
              <Ionicons name="home-outline" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryBtnText}>Home</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </AppScreen>
  );
}

// styles kısmı: senin önceki result.tsx ile aynı (değiştirmedim)
const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },

  heroCard: {
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  winnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    marginBottom: theme.spacing.sm,
  },
  winnerBadgeText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  resultTitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  resultPillWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  pulseRing: {
    position: 'absolute',
    width: '105%',
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: theme.colors.primary,
  },
  resultPill: {
    width: '100%',
    minHeight: 90,
    borderRadius: theme.radius.xxl,
    backgroundColor: theme.colors.primary,
    padding: 3,
    ...theme.shadow.card,
  },
  resultPillInner: {
    flex: 1,
    minHeight: 84,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  resultValue: {
    color: theme.colors.white,
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 36,
  },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: theme.spacing.xs,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  copyBtnActive: { borderColor: '#22C55E44', backgroundColor: '#22C55E11' },
  copyBtnText: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '700' },
  copyBtnTextActive: { color: '#22C55E' },
  metaRow: { flexDirection: 'row', gap: theme.spacing.sm },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(91,124,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  metaChipText: { color: theme.colors.text, fontSize: 11, fontWeight: '700' },

  infoCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    paddingBottom: 0,
  },
  infoCardIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCardEyebrow: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  infoCardBody: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  infoCardImage: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceAlt,
  },
  infoCardContent: { flex: 1, justifyContent: 'center' },
  infoCardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
  },
  infoCardTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  infoCardTag: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  infoCardTagText: { color: theme.colors.textMuted, fontSize: 11, fontWeight: '700' },
  infoCardDesc: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 20,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  infoCardExtras: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: 6,
  },
  infoCardExtraRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoCardExtraLabel: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600' },
  infoCardExtraValue: { color: theme.colors.text, fontSize: 12, fontWeight: '700' },

  infoCardSkeleton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  skeletonHeader: {
    height: 14,
    width: '40%',
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 6,
  },
  skeletonLine: {
    height: 12,
    width: '80%',
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 6,
  },

  othersCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  othersTitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.sm,
  },
  othersChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  otherChip: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: 150,
  },
  otherChipText: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600' },

  actions: { gap: theme.spacing.sm },
  secondaryActions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    paddingVertical: theme.spacing.md,
    ...theme.shadow.card,
  },
  secondaryBtnText: { color: theme.colors.text, fontSize: 12, fontWeight: '700' },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: theme.spacing.lg },
  emptyIconWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(91,124,255,0.12)',
    borderWidth: 1, borderColor: 'rgba(91,124,255,0.22)',
    alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.md,
  },
  emptyTitle: { color: theme.colors.text, fontSize: theme.typography.heading, fontWeight: '800', marginBottom: theme.spacing.sm, textAlign: 'center' },
  emptyText: { color: theme.colors.textMuted, fontSize: theme.typography.body, textAlign: 'center', lineHeight: 22 },
});