// Google Books API
// Docs: https://developers.google.com/books/docs/v1/using
// Free, no API key required for basic search (but quota for public use is limited)

const BASE_URL = 'https://www.googleapis.com/books/v1';
const API_KEY = process.env.EXPO_PUBLIC_GOOGLE_BOOKS_API_KEY;

// ── Types ────────────────────────────────────────────────────────

export type BookGenre = {
  id: string;
  name: string;
};

export type BookItem = {
  id: string;
  name: string;        // title
  image?: string;      // thumbnail
  author?: string;
  year?: string;
  rating?: string;
};

export type BookDetail = {
  title: string;
  authors?: string[];
  description?: string;
  pageCount?: number;
  publishedDate?: string;
  categories?: string[];
  language?: string;
  averageRating?: number;
  thumbnail?: string;
  previewLink?: string;
};

// ── Book genres (subject-based search) ──────────────────────────

export const BOOK_GENRES: BookGenre[] = [
  { id: 'fiction', name: 'Fiction' },
  { id: 'mystery', name: 'Mystery' },
  { id: 'thriller', name: 'Thriller' },
  { id: 'science fiction', name: 'Sci-Fi' },
  { id: 'fantasy', name: 'Fantasy' },
  { id: 'horror', name: 'Horror' },
  { id: 'romance', name: 'Romance' },
  { id: 'historical fiction', name: 'Historical' },
  { id: 'biography', name: 'Biography' },
  { id: 'self help', name: 'Self-Help' },
  { id: 'psychology', name: 'Psychology' },
  { id: 'philosophy', name: 'Philosophy' },
  { id: 'history', name: 'History' },
  { id: 'science', name: 'Science' },
  { id: 'business', name: 'Business' },
  { id: 'adventure', name: 'Adventure' },
  { id: 'graphic novel', name: 'Graphic Novel' },
  { id: 'poetry', name: 'Poetry' },
  { id: 'crime', name: 'Crime' },
  { id: 'young adult', name: 'Young Adult' },
];

export async function fetchBookGenres(): Promise<BookGenre[]> {
  return BOOK_GENRES;
}

// ── Core fetch ───────────────────────────────────────────────────

async function booksFetch<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set('maxResults', '40');
  url.searchParams.set('printType', 'books');
  url.searchParams.set('orderBy', 'relevance');

  Object.entries(params).forEach(([k, v]) => {
    url.searchParams.set(k, String(v));
  });

  if (API_KEY) {
    url.searchParams.set('key', API_KEY);
  }

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Google Books API error (${res.status})`);
  return res.json();
}

// ── Fetch books by genre ─────────────────────────────────────────

export async function fetchBooksByGenre(
  genreId: string,
  limit = 40
): Promise<BookItem[]> {
  if (!genreId) return [];

  try {
    // 1) subject ile dene
    let data = await booksFetch<any>('/volumes', {
      q: `subject:${genreId}`,
      maxResults: Math.min(limit, 40),
    });

    let items: any[] = data?.items ?? [];

    // 2) boşsa düz query ile dene
    if (items.length === 0) {
      data = await booksFetch<any>('/volumes', {
        q: genreId,
        maxResults: Math.min(limit, 40),
      });
      items = data?.items ?? [];
    }

    // 3) yine boşsa intitle ile dene
    if (items.length === 0) {
      data = await booksFetch<any>('/volumes', {
        q: `intitle:${genreId}`,
        maxResults: Math.min(limit, 40),
      });
      items = data?.items ?? [];
    }

    return items
      .filter((item: any) => item.volumeInfo?.title)
      .map((item: any) => {
        const info = item.volumeInfo;
        const thumbnail =
          info.imageLinks?.thumbnail?.replace('http://', 'https://') ??
          info.imageLinks?.smallThumbnail?.replace('http://', 'https://') ??
          undefined;

        const year = info.publishedDate
          ? String(info.publishedDate).slice(0, 4)
          : undefined;

        const rating = info.averageRating
          ? String(info.averageRating.toFixed(1))
          : undefined;

        const author = info.authors?.[0];

        return {
          id: item.id,
          name: author ? `${info.title} — ${author}` : info.title,
          image: thumbnail,
          author,
          year,
          rating,
        };
      });
  } catch {
    return [];
  }
}

// ── Fetch book detail for result screen ──────────────────────────

export async function fetchBookDetail(
  titleWithAuthor: string
): Promise<BookDetail | null> {
  try {
    // Parse "Title — Author" format
    const parts = titleWithAuthor.split('—').map((s) => s.trim());
    const title = parts[0] ?? titleWithAuthor;
    const author = parts[1];

    const query = author ? `intitle:${title}+inauthor:${author}` : `intitle:${title}`;

    const data = await booksFetch<any>('/volumes', {
      q: query,
      maxResults: 3,
    });

    const item = data?.items?.[0];
    if (!item) return null;

    const info = item.volumeInfo;
    const thumbnail =
      info.imageLinks?.thumbnail?.replace('http://', 'https://') ??
      info.imageLinks?.smallThumbnail?.replace('http://', 'https://') ??
      undefined;

    return {
      title: info.title,
      authors: info.authors,
      description: info.description
        ? info.description.replace(/<[^>]*>/g, '').slice(0, 280) + '…'
        : undefined,
      pageCount: info.pageCount,
      publishedDate: info.publishedDate,
      categories: info.categories?.slice(0, 3),
      language: info.language?.toUpperCase(),
      averageRating: info.averageRating,
      thumbnail,
      previewLink: info.previewLink ?? item.accessInfo?.webReaderLink,
    };
  } catch {
    return null;
  }
}