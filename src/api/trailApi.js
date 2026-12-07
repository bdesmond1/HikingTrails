import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_KEY, API_HOST, BASE_URL, CACHE_TTL_MS, REQUEST_TIMEOUT_MS } from '../config';

/*
 * TrailAPI (on RapidAPI) endpoints used by the app:
 *   GET /trails/explore/?lat=..&lon=..&radius=..   trails near a point (radius in miles)
 *   GET /trails/{id}/                              one trail
 * Every request sends the RapidAPI key + host as headers.
 *
 * The free plan has a request limit, so every response is saved in
 * AsyncStorage with a timestamp. We only hit the network again when the saved
 * copy is older than the TTL. If the request fails (offline, server error,
 * rate limited, or no answer within REQUEST_TIMEOUT_MS) we fall back to the
 * saved copy, even if it's old.
 */

const CACHE_PREFIX = 'cache:';

// Build "lat=40.01&lon=-105.27&radius=25" with sorted keys, so the same
// request always makes the same cache key. No API key in it, so it's safe to store.
function buildQuery(params) {
  return Object.keys(params)
    .sort()
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
    .join('&');
}

function cacheKey(path, params) {
  return `${CACHE_PREFIX}${path}?${buildQuery(params)}`;
}

// Read a saved response without calling the API. Returns { data, savedAt } or null.
export async function getCached(path, params = {}) {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(path, params));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function saveToCache(path, params, data) {
  const entry = { data, savedAt: Date.now() };
  await AsyncStorage.setItem(cacheKey(path, params), JSON.stringify(entry));
  return entry;
}

/*
 * fetch() has no time limit, so a request that never answers would leave the
 * screen spinning forever. This gives up after `ms`: it aborts the request
 * and rejects with a readable error. Reading the body (response.json()) is
 * covered by the same limit.
 */
async function fetchJsonWithTimeout(url, options, ms) {
  const controller = new AbortController();
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('TrailAPI took too long to respond. Pull down to try again.'));
    }, ms);
  });
  const request = (async () => {
    const response = await fetch(url, { ...options, signal: controller.signal });
    if (response.status === 429) {
      throw new Error('Rate limit reached, try again later');
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error('API key rejected: check TRAIL_API_KEY in .env');
    }
    if (!response.ok) {
      throw new Error('Request failed: ' + response.status);
    }
    return response.json();
  })();
  try {
    return await Promise.race([request, timeout]);
  } finally {
    clearTimeout(timer);
    request.catch(() => {}); // ignore the aborted request's own error
  }
}

/*
 * Returns { data, savedAt, fromCache, stale }.
 *   fromCache: true if we didn't call the API
 *   stale:     true if the API failed and we're showing an old saved copy
 * Throws an Error if there's no data at all to show.
 */
export async function fetchWithCache(
  path,
  params = {},
  { ttl = CACHE_TTL_MS, force = false } = {},
) {
  const cached = await getCached(path, params);

  if (!force && cached && Date.now() - cached.savedAt < ttl) {
    return { ...cached, fromCache: true, stale: false };
  }

  const query = buildQuery(params);
  const url = `${BASE_URL}${path}${query ? `?${query}` : ''}`;

  let json;
  try {
    json = await fetchJsonWithTimeout(
      url,
      { headers: { 'X-RapidAPI-Key': API_KEY, 'X-RapidAPI-Host': API_HOST } },
      REQUEST_TIMEOUT_MS,
    );
  } catch (e) {
    // Offline, timed out, rate limited or server error: use the old copy if we have one.
    if (cached) {
      return { ...cached, fromCache: true, stale: true };
    }
    throw e;
  }

  const entry = await saveToCache(path, params, json);
  return { ...entry, fromCache: false, stale: false };
}

// ---------- Mapping ----------

const toNumber = v => (v === null || v === undefined || v === '' ? null : Number(v));

// TrailAPI response -> the app's Trail model (see the proposal).
export function toTrail(t) {
  return {
    trailId: String(t.id),
    name: t.name || 'Unnamed trail',
    description: t.description || '',
    directions: t.directions || '',
    city: t.city || '',
    region: t.region || '',
    country: t.country || '',
    latitude: toNumber(t.lat),
    longitude: toNumber(t.lon),
    length: toNumber(t.length), // miles
    difficulty: t.difficulty || '',
    rating: toNumber(t.rating),
    features: t.features || '',
    thumbnail: t.thumbnail || null,
    url: t.url || '',
  };
}

// TrailAPI wraps results as { results, data: [...] }
const listFrom = json => (Array.isArray(json?.data) ? json.data : []);

// Round coordinates (~1 km) so small GPS drift still hits the cache.
const round = n => Math.round(n * 100) / 100;

// ---------- Endpoint helpers ----------

// Trails near a point -> [Trail]
export async function getNearbyTrails(lat, lon, radius, options) {
  const result = await fetchWithCache(
    '/trails/explore/',
    { lat: round(lat), lon: round(lon), radius, per_page: 25 },
    options,
  );
  return { ...result, data: listFrom(result.data).map(toTrail) };
}

// One trail by id -> Trail
export async function getTrail(trailId, options) {
  const result = await fetchWithCache(`/trails/${trailId}/`, {}, options);
  const raw = listFrom(result.data)[0] || (result.data?.id ? result.data : null);
  if (!raw) {
    throw new Error(`Trail ${trailId} not found`);
  }
  return { ...result, data: toTrail(raw) };
}
