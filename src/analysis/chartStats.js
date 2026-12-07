/*
 * Stats and a simple trend signal computed from the daily closing prices
 * we already download for the chart. No extra API calls.
 *
 * `points` = [{ date, close }] oldest first (from getDailySeries).
 *
 * The signal is a rule-of-thumb read of price action only. It knows nothing
 * about earnings, valuation, news or the wider market, so the UI always
 * shows it with a "not financial advice" note.
 */

const TRADING_DAYS_PER_YEAR = 252;

function average(values) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

// Simple moving average of the last `days` closes, or null if not enough data.
export function movingAverage(closes, days) {
  if (closes.length < days) return null;
  return average(closes.slice(-days));
}

// Relative Strength Index (Wilder's smoothing). 0-100; >70 overbought, <30 oversold.
export function rsi(closes, period = 14) {
  if (closes.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  gain /= period;
  loss /= period;
  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    gain = (gain * (period - 1) + Math.max(diff, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-diff, 0)) / period;
  }
  if (loss === 0) return 100;
  return 100 - 100 / (1 + gain / loss);
}

// Annualized volatility from daily returns, as a percent (e.g. 28 = 28%).
function volatility(closes) {
  const returns = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push(closes[i] / closes[i - 1] - 1);
  }
  const mean = average(returns);
  const variance = average(returns.map(r => (r - mean) ** 2));
  return Math.sqrt(variance) * Math.sqrt(TRADING_DAYS_PER_YEAR) * 100;
}

// Biggest peak-to-trough fall in the period, as a positive percent.
function maxDrawdown(closes) {
  let peak = closes[0];
  let worst = 0;
  for (const c of closes) {
    peak = Math.max(peak, c);
    worst = Math.max(worst, (peak - c) / peak);
  }
  return worst * 100;
}

export function computeStats(points) {
  if (!points || points.length < 2) return null;
  const closes = points.map(p => p.close);
  const first = closes[0];
  const last = closes[closes.length - 1];
  const high = Math.max(...closes);
  const low = Math.min(...closes);

  return {
    days: closes.length,
    last,
    periodChangePct: (last / first - 1) * 100,
    high,
    low,
    average: average(closes),
    fromHighPct: (last / high - 1) * 100, // 0 or negative
    sma20: movingAverage(closes, 20),
    sma50: movingAverage(closes, 50),
    rsi14: rsi(closes, 14),
    volatilityPct: volatility(closes),
    maxDrawdownPct: maxDrawdown(closes),
  };
}

/*
 * Turns stats into { rating, label, score, reasons, cautions }.
 *   rating: 'positive' | 'neutral' | 'negative'
 * Each rule adds or subtracts a point; reasons explain every point so the
 * user can see why, rather than trusting a black box.
 */
export function getSignal(stats) {
  if (!stats) return null;
  let score = 0;
  const reasons = [];
  const cautions = [];

  const pct = n => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

  // 1. Overall direction over the period
  if (stats.periodChangePct > 0) {
    score += 1;
    reasons.push({ good: true, text: `Up ${pct(stats.periodChangePct)} over ${stats.days} trading days` });
  } else {
    score -= 1;
    reasons.push({ good: false, text: `Down ${pct(stats.periodChangePct)} over ${stats.days} trading days` });
  }

  // 2. Price vs 50-day average (the longer-term trend)
  if (stats.sma50 !== null) {
    if (stats.last > stats.sma50) {
      score += 1;
      reasons.push({ good: true, text: 'Price is above its 50-day average' });
    } else {
      score -= 1;
      reasons.push({ good: false, text: 'Price is below its 50-day average' });
    }
  }

  // 3. Short-term vs long-term average (is the trend speeding up or fading?)
  if (stats.sma20 !== null && stats.sma50 !== null) {
    if (stats.sma20 > stats.sma50) {
      score += 1;
      reasons.push({ good: true, text: '20-day average is above the 50-day (rising trend)' });
    } else {
      score -= 1;
      reasons.push({ good: false, text: '20-day average is below the 50-day (falling trend)' });
    }
  }

  // 4. RSI: stretched in either direction
  if (stats.rsi14 !== null) {
    if (stats.rsi14 >= 70) {
      score -= 1;
      reasons.push({ good: false, text: `RSI ${stats.rsi14.toFixed(0)}: overbought, may be due a pullback` });
    } else if (stats.rsi14 <= 30) {
      score += 1;
      reasons.push({ good: true, text: `RSI ${stats.rsi14.toFixed(0)}: oversold, may be due a bounce` });
    }
  }

  // Risk notes don't change the score but are worth knowing
  if (stats.volatilityPct >= 50) {
    cautions.push(`Very volatile (${stats.volatilityPct.toFixed(0)}% a year): big swings both ways`);
  } else if (stats.volatilityPct >= 35) {
    cautions.push(`Fairly volatile (${stats.volatilityPct.toFixed(0)}% a year)`);
  }
  if (stats.maxDrawdownPct >= 20) {
    cautions.push(`Fell ${stats.maxDrawdownPct.toFixed(0)}% from a peak during this period`);
  }

  let rating = 'neutral';
  let label = 'Mixed signals';
  if (score >= 2) {
    rating = 'positive';
    label = 'Trend looks strong';
  } else if (score <= -2) {
    rating = 'negative';
    label = 'Trend looks weak';
  }

  return { rating, label, score, reasons, cautions };
}
