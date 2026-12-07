import { computeStats, getSignal, rsi, movingAverage } from '../src/analysis/chartStats';

const series = closes => closes.map((close, i) => ({ date: `d${i}`, close }));

// Steady climb with small wiggles so RSI isn't pinned at 100
const rising = Array.from({ length: 100 }, (_, i) => 100 + i * 0.5 + (i % 2 ? -0.6 : 0.6));
const falling = rising.slice().reverse();

test('basic stats', () => {
  const s = computeStats(series([10, 12, 8, 11]));
  expect(s.high).toBe(12);
  expect(s.low).toBe(8);
  expect(s.average).toBeCloseTo(10.25);
  expect(s.periodChangePct).toBeCloseTo(10);
  expect(s.maxDrawdownPct).toBeCloseTo(33.33, 1);
  expect(s.sma50).toBeNull(); // not enough data
});

test('too little data returns null', () => {
  expect(computeStats(series([10]))).toBeNull();
  expect(getSignal(null)).toBeNull();
});

test('moving average and RSI', () => {
  expect(movingAverage([1, 2, 3, 4], 2)).toBe(3.5);
  expect(rsi([1, 2, 3, 4, 5], 14)).toBeNull();
  expect(rsi(Array.from({ length: 20 }, (_, i) => i), 14)).toBe(100);
});

test('rising chart reads positive', () => {
  const signal = getSignal(computeStats(series(rising)));
  expect(signal.rating).toBe('positive');
});

test('falling chart reads negative', () => {
  const signal = getSignal(computeStats(series(falling)));
  expect(signal.rating).toBe('negative');
});
