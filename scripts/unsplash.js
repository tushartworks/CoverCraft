// ═══════════════════════════════════════════════════════════
//  CoverCraft — Unsplash Image Service
//  Application ID : 968596  (numeric — shown in dashboard)
//  Access Key     : paste your 40-char Access Key below
//
//  To find your Access Key:
//    1. Go to https://unsplash.com/oauth/applications/968596
//    2. Copy the "Access Key" (NOT Application ID)
//    3. Paste it as CLIENT_ID below
//
//  NOTE: Application ID ≠ Access Key.
//        API calls require the Access Key in the Client-ID header.
// ═══════════════════════════════════════════════════════════

const CLIENT_ID  = 'WVij57R0kKHi46ky9uyxvRmmbc0OihdS9b9a-6GD4a0';
const BASE_URL   = 'https://api.unsplash.com';

// ─── Auth error class (lets UI show a distinct setup prompt) ─
export class UnsplashAuthError extends Error {
  constructor() {
    super('UNSPLASH_AUTH');
    this.name = 'UnsplashAuthError';
  }
}

/** Returns true if the CLIENT_ID looks like a real Access Key */
export function isAccessKeyConfigured() {
  return CLIENT_ID !== 'YOUR_UNSPLASH_ACCESS_KEY' && CLIENT_ID.length >= 10;
}

// ─── Category presets ───────────────────────────────────────
export const UNSPLASH_CATEGORIES = [
  { id: 'abstract',     label: '✦ Abstract',     query: 'abstract background colorful' },
  { id: 'patterns',     label: '⊞ Patterns',     query: 'seamless pattern geometric design' },
  { id: 'textures',     label: '◈ Textures',     query: 'texture surface material grain' },
  { id: 'nature',       label: '🌿 Nature',       query: 'nature landscape scenic forest' },
  { id: 'dark',         label: '◐ Dark & Moody',  query: 'dark moody dramatic black background' },
  { id: 'gradient',     label: '◑ Gradient',      query: 'gradient colorful vibrant smooth' },
  { id: 'architecture', label: '⬡ Architecture',  query: 'architecture building minimal lines' },
  { id: 'space',        label: '✦ Space',         query: 'space galaxy stars cosmos nebula' },
  { id: 'minimal',      label: '◻ Minimal',       query: 'minimal clean simple white background' },
  { id: 'water',        label: '⌇ Water',         query: 'water ocean waves blue liquid' },
];

// ─── Search ─────────────────────────────────────────────────
/**
 * Search Unsplash for photos
 * @param {string} query
 * @param {number} page   — 1-based
 * @param {number} perPage — max 30
 * @returns {Promise<{ results: UnsplashPhoto[], total: number, totalPages: number }>}
 */
export async function searchUnsplash(query, page = 1, perPage = 20) {
  const params = new URLSearchParams({
    query,
    page,
    per_page: perPage,
    // Portrait orientation best matches book cover aspect ratios
    orientation: 'portrait',
  });

  const res = await fetch(`${BASE_URL}/search/photos?${params}`, {
    headers: { Authorization: `Client-ID ${CLIENT_ID}` },
  });

  if (!res.ok) {
    if (res.status === 401) throw new UnsplashAuthError();
    if (res.status === 403) throw new Error('Unsplash rate limit reached. Please wait a moment and try again.');
    throw new Error(`Unsplash API error (${res.status})`);
  }

  const data = await res.json();

  return {
    results: data.results.map(normalizePhoto),
    total:      data.total,
    totalPages: data.total_pages,
  };
}

// ─── Normalize photo shape ───────────────────────────────────
function normalizePhoto(photo) {
  return {
    id:              photo.id,
    thumb:           photo.urls.thumb,    // ~200px  — grid preview
    small:           photo.urls.small,    // ~400px  — panel preview
    regular:         photo.urls.regular,  // ~1080px — canvas use
    full:            photo.urls.full,     // original
    alt:             photo.alt_description || 'Unsplash photo',
    photographer:    photo.user.name,
    photographerUrl: photo.user.links.html + '?utm_source=covercraft&utm_medium=referral',
    downloadUrl:     photo.links.download_location,
    color:           photo.color || '#E5E5E5',
    provider:        'unsplash',
  };
}

// ─── Download tracking (required by Unsplash API guidelines) ─
/**
 * Must be called whenever a user actually uses a photo in their project.
 * NOT needed just for viewing; only when they click "Use Photo".
 */
export async function trackUnsplashDownload(downloadLocation) {
  if (!downloadLocation) return;
  try {
    await fetch(`${downloadLocation}?client_id=${CLIENT_ID}`);
  } catch {
    // Non-critical — fire-and-forget; don't block user flow
  }
}

// ─── Use photo helper ────────────────────────────────────────
/**
 * Track download + load high-res image into an <img> element
 * @param {object}   photo        — normalised Unsplash photo object
 * @param {function} onLoad       — callback(HTMLImageElement)
 * @param {function} [onError]    — optional error callback(Error)
 */
export async function useUnsplashPhoto(photo, onLoad, onError) {
  // 1. Comply with API terms — track the download
  await trackUnsplashDownload(photo.downloadUrl);

  // 2. Load the regular (1080px) version for canvas use
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload  = () => onLoad(img);
  img.onerror = () => {
    const err = new Error('Failed to load Unsplash image. Try another photo.');
    if (onError) onError(err); else console.error(err);
  };
  img.src = photo.regular;
}
