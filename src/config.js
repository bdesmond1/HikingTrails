import { ALPHA_VANTAGE_API_KEY } from '@env';

// Falls back to the public "demo" key if .env is missing.
export const API_KEY = ALPHA_VANTAGE_API_KEY || 'demo';
export const BASE_URL = 'https://www.alphavantage.co/query';

// Re-use a saved API response if it's younger than this.
export const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
// Search results barely change, so keep them for a day.
export const SEARCH_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
