import AsyncStorage from '@react-native-async-storage/async-storage';

// Saved on the device, so these survive closing and reopening the app.
const WATCHLIST_KEY = 'watchlist';
const TRADES_KEY = 'trades';

async function readJson(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.log(`Could not read ${key}:`, e.message);
    return fallback;
  }
}

// ---------- Watchlist: [{ symbol, name, addedAt }] ----------

export function getWatchlist() {
  return readJson(WATCHLIST_KEY, []);
}

export async function isInWatchlist(symbol) {
  const list = await getWatchlist();
  return list.some(item => item.symbol === symbol);
}

export async function addToWatchlist(symbol, name = '') {
  const list = await getWatchlist();
  if (list.some(item => item.symbol === symbol)) {
    return list;
  }
  const updated = [...list, { symbol, name, addedAt: Date.now() }];
  await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
  return updated;
}

export async function removeFromWatchlist(symbol) {
  const list = await getWatchlist();
  const updated = list.filter(item => item.symbol !== symbol);
  await AsyncStorage.setItem(WATCHLIST_KEY, JSON.stringify(updated));
  return updated;
}

// ---------- Paper trades: [{ id, symbol, shares, price, date }] ----------

export function getTrades() {
  return readJson(TRADES_KEY, []);
}

export async function addTrade({ symbol, shares, price }) {
  const trades = await getTrades();
  const trade = {
    id: String(Date.now()),
    symbol,
    shares,
    price,
    date: new Date().toISOString(),
  };
  const updated = [trade, ...trades]; // newest first
  await AsyncStorage.setItem(TRADES_KEY, JSON.stringify(updated));
  return trade;
}
