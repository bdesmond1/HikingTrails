import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { computeStats, getSignal } from '../analysis/chartStats';
import { colors, formatMoney } from '../theme';

const RATING_COLORS = {
  positive: colors.up,
  neutral: '#C98A00',
  negative: colors.down,
};

function Stat({ label, value, color }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color && { color }]}>{value}</Text>
    </View>
  );
}

const pct = n => `${n >= 0 ? '+' : ''}${n.toFixed(1)}%`;

// Stats grid + trend signal, both worked out from the chart's closing prices.
export default function ChartStats({ points }) {
  const stats = computeStats(points);
  const signal = getSignal(stats);
  if (!stats) return null;

  const ratingColor = RATING_COLORS[signal.rating];

  return (
    <View>
      <Text style={styles.label}>Stats</Text>
      <View style={styles.card}>
        <View style={styles.grid}>
          <Stat
            label="Period change"
            value={pct(stats.periodChangePct)}
            color={stats.periodChangePct >= 0 ? colors.up : colors.down}
          />
          <Stat label="From high" value={pct(stats.fromHighPct)} />
          <Stat label="High" value={formatMoney(stats.high)} />
          <Stat label="Low" value={formatMoney(stats.low)} />
          <Stat label="Average" value={formatMoney(stats.average)} />
          <Stat
            label="50-day avg"
            value={stats.sma50 !== null ? formatMoney(stats.sma50) : '–'}
          />
          <Stat
            label="RSI (14)"
            value={stats.rsi14 !== null ? stats.rsi14.toFixed(0) : '–'}
          />
          <Stat label="Volatility" value={`${stats.volatilityPct.toFixed(0)}%`} />
        </View>
      </View>

      <Text style={styles.label}>Chart signal</Text>
      <View style={styles.card}>
        <Text style={[styles.rating, { color: ratingColor }]}>{signal.label}</Text>

        {signal.reasons.map(r => (
          <Text key={r.text} style={styles.reason}>
            <Text style={{ color: r.good ? colors.up : colors.down }}>
              {r.good ? '▲ ' : '▼ '}
            </Text>
            {r.text}
          </Text>
        ))}
        {signal.cautions.map(c => (
          <Text key={c} style={styles.reason}>
            ⚠️ {c}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, marginBottom: 8 },
  card: {
    marginBottom: 20,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.boxBorder,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  stat: { width: '50%', paddingVertical: 8 },
  statLabel: { fontSize: 14, color: colors.muted },
  statValue: { fontSize: 18, fontWeight: 'bold', marginTop: 2 },
  rating: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
  },
  reason: { fontSize: 16, marginVertical: 4 },
});
