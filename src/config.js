import { TRAIL_API_KEY, TRAIL_API_HOST } from '@env';

export const API_KEY = TRAIL_API_KEY || '';
export const API_HOST = TRAIL_API_HOST || '';
export const BASE_URL = `https://${API_HOST}`;

export const CACHE_TTL_MS = 60 * 60 * 1000; // reuse saved results for 1 hour
export const REQUEST_TIMEOUT_MS = 15 * 1000; // give up on a TrailAPI request after 15 s

// Search radius choices on the Nearby Trails screen, in miles
export const RADIUS_OPTIONS = [10, 25, 50];
export const DEFAULT_RADIUS = 25;
