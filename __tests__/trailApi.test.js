import AsyncStorage from '@react-native-async-storage/async-storage';
import { getNearbyTrails, getTrail, toTrail } from '../src/api/trailApi';

const rawTrail = {
  id: 12345,
  name: 'Mesa Trail',
  url: 'https://example.com/trail/12345',
  length: '6.5',
  description: 'A rolling trail.',
  directions: 'Park at the trailhead.',
  city: 'Boulder',
  region: 'Colorado',
  country: 'United States',
  lat: '39.9727',
  lon: '-105.2831',
  difficulty: 'Intermediate',
  features: 'Views, Wildflowers',
  rating: '4.5',
  thumbnail: 'https://example.com/12345.jpg',
};
const listJson = { results: 1, data: [rawTrail] };

const mockFetch = (json, status = 200) => {
  global.fetch = jest.fn(() =>
    Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(json) }),
  );
};

beforeEach(() => AsyncStorage.clear());

test('toTrail maps API fields to the Trail model', () => {
  expect(toTrail(rawTrail)).toEqual({
    trailId: '12345',
    name: 'Mesa Trail',
    description: 'A rolling trail.',
    directions: 'Park at the trailhead.',
    city: 'Boulder',
    region: 'Colorado',
    country: 'United States',
    latitude: 39.9727,
    longitude: -105.2831,
    length: 6.5,
    difficulty: 'Intermediate',
    rating: 4.5,
    features: 'Views, Wildflowers',
    thumbnail: 'https://example.com/12345.jpg',
    url: 'https://example.com/trail/12345',
  });
});

test('nearby trails: sends RapidAPI headers and rounds coordinates', async () => {
  mockFetch(listJson);
  const result = await getNearbyTrails(39.97271, -105.28312, 25);
  expect(result.data).toHaveLength(1);
  const [url, init] = global.fetch.mock.calls[0];
  expect(url).toContain('/trails/explore/?lat=39.97&lon=-105.28&per_page=25&radius=25');
  expect(init.headers).toHaveProperty('X-RapidAPI-Key');
  expect(init.headers).toHaveProperty('X-RapidAPI-Host');
});

test('fresh cache is used instead of calling the API', async () => {
  mockFetch(listJson);
  const first = await getNearbyTrails(39.97, -105.28, 25);
  expect(first.fromCache).toBe(false);
  const second = await getNearbyTrails(39.97, -105.28, 25);
  expect(second.fromCache).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('rate limit (429) falls back to the saved copy', async () => {
  mockFetch(listJson);
  await getNearbyTrails(39.97, -105.28, 25);
  mockFetch({ message: 'Too many requests' }, 429);
  const result = await getNearbyTrails(39.97, -105.28, 25, { force: true });
  expect(result.stale).toBe(true);
  expect(result.data[0].name).toBe('Mesa Trail');
});

test('rate limit with nothing saved throws', async () => {
  mockFetch({ message: 'Too many requests' }, 429);
  await expect(getNearbyTrails(1, 2, 10)).rejects.toThrow('Rate limit');
});

test('getTrail returns one trail and throws when missing', async () => {
  mockFetch(listJson);
  const result = await getTrail('12345');
  expect(result.data.name).toBe('Mesa Trail');
  expect(global.fetch.mock.calls[0][0]).toContain('/trails/12345/');

  mockFetch({ results: 0, data: [] });
  await expect(getTrail('999')).rejects.toThrow('not found');
});
