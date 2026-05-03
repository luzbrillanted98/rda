// TMDB v3 API
// Poster base: https://image.tmdb.org/t/p/
// Not: TMDB attribution tavsiye edilir: "Powered by TMDB" (UI'da bir yerde gösterebilirsin)

const TMDB_API_KEY = 'a907c10c6201513c942d4a92aec60663';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMAGE_BASE = 'https://image.tmdb.org/t/p';

// ── Helpers ──────────────────────────────────────────────────────
function safeString(v: any): string | undefined {
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  return t.length ? t : undefined;
}

function toYear(dateStr?: string): string | undefined {
  const d = safeString(dateStr);
  if (!d) return undefined;
  // "YYYY-MM-DD"
  return d.slice(0, 4);
}

function toRating(voteAverage?: number): string | undefined {
  if (typeof voteAverage !== 'number') return undefined;
  if (Number.isNaN(voteAverage)) return undefined;
  // 0-10 -> "7.8"
  return voteAverage.toFixed(1);
}

export function tmdbPosterUrl(
  posterPath?: string | null,
  size: 'w185' | 'w342' | 'w500' | 'original' = 'w342'
): string | undefined {
  const p = safeString(posterPath ?? undefined);
  if (!p) return undefined;
  return `${IMAGE_BASE}/${size}${p}`;
}

// ── Core fetch ───────────────────────────────────────────────────
async function tmdbFetch<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined> = {}
): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set('api_key', TMDB_API_KEY);
  url.searchParams.set('language', 'en-US');

  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined) return;
    url.searchParams.set(k, String(v));
  });

  const res = await fetch(url.toString());
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`TMDB fetch failed (${res.status}) ${path} ${text}`);
  }
  return res.json();
}

// ── Types ────────────────────────────────────────────────────────
export type TMDBGenre = { id: number; name: string };

export type TMDBDiscoverMovieItem = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date?: string;
  vote_average?: number;
};

export type TMDBPagedResponse<T> = {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
};

export type TMDBMovieSearchItem = {
  id: number;
  title: string;
  name?: string;
  original_title?: string;
  poster_path: string | null;
  release_date?: string;
  vote_average?: number;
  overview?: string;
};

export type TMDBMovieDetails = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date?: string;
  vote_average?: number;
  overview?: string;
  genres?: { id: number; name: string }[];
  runtime?: number;
  original_language?: string;
  status?: string;
};

// UI tarafının beklediği RichItem şekliyle uyumlu
export type TMDBRichMovieItem = {
  name: string;
  image?: string;
  year?: string;
  rating?: string;
};

// ── Genre cache ──────────────────────────────────────────────────
let cachedMovieGenres: TMDBGenre[] | null = null;
let movieGenreExpiry = 0;

export async function fetchTMDBMovieGenres(): Promise<TMDBGenre[]> {
  const now = Date.now();
  // 7 gün cache
  if (cachedMovieGenres && now < movieGenreExpiry) return cachedMovieGenres;

  try {
    const data = await tmdbFetch<{ genres: TMDBGenre[] }>('/genre/movie/list');
    cachedMovieGenres = data.genres ?? [];
    movieGenreExpiry = now + 7 * 24 * 60 * 60 * 1000;
    return cachedMovieGenres;
  } catch {
    // Fallback: TMDB'nin en yaygın genre id'leri
    return TMDB_MOVIE_GENRE_FALLBACK;
  }
}

// ── Fallback genres (API çökmesi durumunda) ──────────────────────
export const TMDB_MOVIE_GENRE_FALLBACK: TMDBGenre[] = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 99, name: 'Documentary' },
  { id: 18, name: 'Drama' },
  { id: 10751, name: 'Family' },
  { id: 14, name: 'Fantasy' },
  { id: 36, name: 'History' },
  { id: 27, name: 'Horror' },
  { id: 10402, name: 'Music' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Science Fiction' },
  { id: 10770, name: 'TV Movie' },
  { id: 53, name: 'Thriller' },
  { id: 10752, name: 'War' },
  { id: 37, name: 'Western' },
];

// ── Discover movies by genre id ──────────────────────────────────
// TMDB discover endpoint: page başına 20 item.
// limit=50 için 3 sayfa çekiyoruz (20+20+10).
export async function fetchTMDBMoviesByGenreId(
  genreId: number,
  limit = 50
): Promise<TMDBRichMovieItem[]> {
  if (!genreId || Number.isNaN(genreId)) return [];

  const perPage = 20;
  const pagesNeeded = Math.ceil(limit / perPage);

  const all: TMDBDiscoverMovieItem[] = [];

  for (let page = 1; page <= pagesNeeded; page++) {
    const data = await tmdbFetch<TMDBPagedResponse<TMDBDiscoverMovieItem>>(
      '/discover/movie',
      {
        with_genres: genreId,
        sort_by: 'popularity.desc',
        include_adult: false,
        include_video: false,
        page,
      }
    );

    const results = data.results ?? [];
    if (results.length === 0) break;

    all.push(...results);

    // total_pages sınırı
    if (data.total_pages && page >= data.total_pages) break;
  }

  // Map + dedupe (aynı title tekrar gelirse)
  const mapped = all.map((m) => ({
    name: m.title,
    image: tmdbPosterUrl(m.poster_path, 'w342'),
    year: toYear(m.release_date),
    rating: toRating(m.vote_average),
  }));

  const unique = mapped.filter((item, idx, arr) => {
    const key = item.name?.toLowerCase();
    if (!key) return false;
    return arr.findIndex((x) => x.name?.toLowerCase() === key) === idx;
  });

  return unique.slice(0, limit);
}

// ── Utility: name -> genreId (category ekranında işe yarayabilir) ─
export async function resolveTMDBMovieGenreIdByName(name: string): Promise<number | null> {
  const n = (name ?? '').trim().toLowerCase();
  if (!n) return null;

  const genres = await fetchTMDBMovieGenres();
  const match = genres.find((g) => g.name.trim().toLowerCase() === n);
  return match?.id ?? null;
}

// ── NEW: Search movie by title (Result ekranı için) ──────────────
export async function searchTMDBMovieTopMatch(query: string): Promise<TMDBMovieSearchItem | null> {
  const q = (query ?? '').trim();
  if (!q) return null;

  try {
    const data = await tmdbFetch<TMDBPagedResponse<TMDBMovieSearchItem>>('/search/movie', {
      query: q,
      include_adult: false,
      page: 1,
    });

    const results = data?.results ?? [];
    if (results.length === 0) return null;

    // Basit "en iyi" seçim: ilk sonuç genelde popülerlik sıralı gelir
    // Ama tam eşleşme varsa onu öne al
    const lower = q.toLowerCase();
    const exact = results.find((r) => (r.title ?? '').toLowerCase() === lower);
    return exact ?? results[0] ?? null;
  } catch {
    return null;
  }
}

// ── NEW: Movie details by id (Genre + runtime vs çekmek için) ─────
export async function fetchTMDBMovieDetails(movieId: number): Promise<TMDBMovieDetails | null> {
  if (!movieId || Number.isNaN(movieId)) return null;

  try {
    const data = await tmdbFetch<TMDBMovieDetails>(`/movie/${movieId}`, {
      include_image_language: 'en,null',
    });
    return data ?? null;
  } catch {
    return null;
  }
}