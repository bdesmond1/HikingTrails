import AsyncStorage from '@react-native-async-storage/async-storage';

// Saved on the device, so data survives closing and reopening the app.

export async function readJson(key, fallback) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    console.log(`Could not read ${key}:`, e.message);
    return fallback;
  }
}

export function writeJson(key, value) {
  return AsyncStorage.setItem(key, JSON.stringify(value));
}

// Simple unique id: time + random suffix (two saves in the same ms won't clash)
export const makeId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
