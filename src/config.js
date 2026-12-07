import { TRAIL_API_KEY, TRAIL_API_HOST } from '@env';

export const API_KEY = TRAIL_API_KEY || '';
export const API_HOST = TRAIL_API_HOST || '';
export const BASE_URL = `https://${API_HOST}`;

export const CACHE_TTL_MS = 60 * 60 * 1000; // reuse saved results for 1 hour
