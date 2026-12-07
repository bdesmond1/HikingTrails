import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  API_KEY,
  BASE_URL,
  CACHE_TTL_MS,
  SEARCH_CACHE_TTL_MS,
} from '../config';

/*
 * Every Alpha Vantage call goes to the same BASE_URL; the `function`
 * param picks the data (SYMBOL_SEARCH, GLOBAL_QUOTE, TIME_SERIES_DAILY...).
 *
 * The free key allows only 25 requests/day and 5/minute, so every response
 * is saved in AsyncStorage with a timestamp. We only hit the network again
 * when the saved copy is older than the TTL. If the API refuses because of
 * the rate limit, we fall back to the saved copy (even if it's old).
 */

const CACHE_PREFIX = 'cache:';

// Build "function=GLOBAL_QUOTE&symbol=IBM" (no api key, so it's safe as a cache key).
function buildQuery(params) {
  return Object.keys(params)
    .sort()
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
    .join('&');
}

// Read a saved response without calling the API. Returns { data, savedAt } or null.
export async function getCached(params) {
  try {
    const raw = await AsyncStorage.getItem(CACHE_PREFIX + buildQuery(params));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function saveToCache(params, data) {
  const entry = { data, savedAt: Date.now() };
  await AsyncStorage.setItem(
    CACHE_PREFIX + buildQuery(params),
    JSON.stringify(entry),
  );
  return entry;
}

/*
 * Alpha Vantage returns HTTP 200 even when it refuses a request. Instead of
 * data you get one of:
 *   { "Note": "...call frequency..." }          (older rate-limit message)
 *   { "Information": "...rate limit..." }       (current rate-limit / demo-key message)
 *   { "Error Message": "Invalid API call..." }  (bad symbol / bad params)
 */
function getApiProblem(json) {
  if (json['Error Message']) {
    return { message: json['Error Message'], rateLimited: false };
  }
  const note = json.Note || json.Information;
  if (note) {
    return { message: note, rateLimited: true };
  }
  return null;
}

/*
 * Returns { data, savedAt, fromCache, stale }.
 *   fromCache: true if we didn't call the API
 *   stale:     true if the API refused and we're showing an old saved copy
 * Throws an Error if there's no data at all to show.
 */
export async function fetchWithCache(params, { ttl = CACHE_TTL_MS, force = false } = {}) {
  const cached = await getCached(params);

  if (!force && cached && Date.now() - cached.savedAt < ttl) {
    return { ...cached, fromCache: true, stale: false };
  }

  const url = `${BASE_URL}?${buildQuery(params)}&apikey=${API_KEY}`;

  let json;
  try {
    const response = await fetch(url);
    json = await response.json();
    if (!response.ok) {
      throw new Error('Request failed: ' + response.status);
    }
  } catch (e) {
    // Offline or server error: use the old copy if we have one.
    if (cached) {
      return { ...cached, fromCache: true, stale: true };
    }
    throw new Error('Network error: ' + e.message);
  }

  const problem = getApiProblem(json);
  if (problem) {
    console.log('Alpha Vantage refused request:', problem.message);
    if (problem.rateLimited && cached) {
      return { ...cached, fromCache: true, stale: true };
    }
    throw new Error(problem.message);
  }

  const entry = await saveToCache(params, json);
  return { ...entry, fromCache: false, stale: false };
}

// ---------- Endpoint helpers ----------

// SYMBOL_SEARCH -> [{ symbol, name, type, region, currency }]
export async function searchSymbols(keywords) {
  const result = await fetchWithCache(
    { function: 'SYMBOL_SEARCH', keywords: keywords.trim().toLowerCase() },
    { ttl: SEARCH_CACHE_TTL_MS },
  );
  const matches = (result.data.bestMatches || []).map(m => ({
    symbol: m['1. symbol'],
    name: m['2. name'],
    type: m['3. type'],
    region: m['4. region'],
    currency: m['8. currency'],
  }));
  return { ...result, data: matches };
}

function parseQuote(json) {
  const q = json['Global Quote'];
  if (!q || !q['05. price']) {
    return null; // Alpha Vantage returns {} for unknown symbols
  }
  return {
    symbol: q['01. symbol'],
    price: Number(q['05. price']),
    change: Number(q['09. change']),
    changePercent: q['10. change percent'], // e.g. "1.2345%"
    previousClose: Number(q['08. previous close']),
    latestTradingDay: q['07. latest trading day'],
  };
}

// GLOBAL_QUOTE -> { symbol, price, change, changePercent, ... }
export async function getQuote(symbol, options) {
  const result = await fetchWithCache(
    { function: 'GLOBAL_QUOTE', symbol: symbol.toUpperCase() },
    options,
  );
  const quote = parseQuote(result.data);
  if (!quote) {
    throw new Error(`No quote found for ${symbol}`);
  }
  return { ...result, data: quote };
}

// Last known quote from storage only (no API call). Used by the watchlist
// so opening it doesn't burn through the daily limit.
export async function getCachedQuote(symbol) {
  const cached = await getCached({
    function: 'GLOBAL_QUOTE',
    symbol: symbol.toUpperCase(),
  });
  return cached ? parseQuote(cached.data) : null;
}

// TIME_SERIES_DAILY -> [{ date, close }] oldest first.
// Free keys get the most recent 100 days ("compact"), plenty for a chart.
export async function getDailySeries(symbol, options) {
  const result = await fetchWithCache(
    { function: 'TIME_SERIES_DAILY', symbol: symbol.toUpperCase(), outputsize: 'compact' },
    options,
  );
  const series = result.data['Time Series (Daily)'] || {};
  const points = Object.keys(series)
    .sort() // "YYYY-MM-DD" sorts correctly as text
    .map(date => ({ date, close: Number(series[date]['4. close']) }));
  return { ...result, data: points };
}
