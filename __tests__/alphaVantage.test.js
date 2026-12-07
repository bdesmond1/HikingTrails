import AsyncStorage from '@react-native-async-storage/async-storage';
import { getQuote } from '../src/api/alphaVantage';

const quoteJson = {
  'Global Quote': {
    '01. symbol': 'IBM',
    '05. price': '200.00',
    '07. latest trading day': '2026-11-25',
    '08. previous close': '198.00',
    '09. change': '2.00',
    '10. change percent': '1.0101%',
  },
};
const rateLimitJson = { Information: 'Our standard API rate limit is 25 requests per day...' };

const mockFetch = json => {
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(json) }));
};

beforeEach(() => AsyncStorage.clear());

test('fresh cache is used instead of calling the API', async () => {
  mockFetch(quoteJson);
  const first = await getQuote('IBM');
  expect(first.fromCache).toBe(false);
  expect(first.data.price).toBe(200);

  const second = await getQuote('IBM');
  expect(second.fromCache).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test('rate-limit message falls back to the saved copy', async () => {
  mockFetch(quoteJson);
  await getQuote('IBM');

  mockFetch(rateLimitJson);
  const result = await getQuote('IBM', { force: true });
  expect(result.stale).toBe(true);
  expect(result.data.price).toBe(200);
});

test('rate-limit message with nothing saved throws', async () => {
  mockFetch(rateLimitJson);
  await expect(getQuote('IBM')).rejects.toThrow(/rate limit/);
});
