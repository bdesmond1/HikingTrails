import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getQuote, getDailySeries } from '../api/alphaVantage';
import {
  isInWatchlist,
  addToWatchlist,
  removeFromWatchlist,
} from '../storage/portfolio';
import PriceChart from '../components/PriceChart';
import ChartStats from '../components/ChartStats';
import ConfirmModal from '../components/ConfirmModal';
import { colors, formatMoney, timeAgo } from '../theme';

export default function DetailScreen({ route, navigation }) {
  // The symbol came from Search (or Watchlist) as a route param
  const { symbol, name = '' } = route.params;

  const [quote, setQuote] = useState(null);
  const [points, setPoints] = useState([]);
  const [savedAt, setSavedAt] = useState(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [chartError, setChartError] = useState('');
  const [watching, setWatching] = useState(false);
  const [showRemove, setShowRemove] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({ title: symbol });
  }, [navigation, symbol]);

  const load = useCallback(
    async (force = false) => {
      setError('');
      setChartError('');
      try {
        const q = await getQuote(symbol, { force });
        setQuote(q.data);
        setSavedAt(q.savedAt);
        setStale(q.stale);
      } catch (e) {
        setError(e.message);
      }
      // The chart is a separate request; if it fails we still show the price.
      try {
        const series = await getDailySeries(symbol, { force });
        setPoints(series.data);
      } catch (e) {
        setChartError(e.message);
      }
    },
    [symbol],
  );

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  // Re-check watchlist status whenever we come back to this screen
  useFocusEffect(
    useCallback(() => {
      isInWatchlist(symbol).then(setWatching);
    }, [symbol]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true); // pull-to-refresh skips the cache (uses API calls!)
    setRefreshing(false);
  };

  const handleWatchPress = async () => {
    if (watching) {
      setShowRemove(true);
    } else {
      await addToWatchlist(symbol, name);
      setWatching(true);
    }
  };

  const confirmRemove = async () => {
    await removeFromWatchlist(symbol);
    setWatching(false);
    setShowRemove(false);
  };

  if (loading) {
    return <ActivityIndicator style={styles.loading} size="large" />;
  }

  const isUp = quote && quote.change >= 0;
  const changeColor = isUp ? colors.up : colors.down;

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {name !== '' && <Text style={styles.name}>{name}</Text>}

      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {quote && (
        <>
          <Text style={styles.price}>{formatMoney(quote.price)}</Text>
          <Text style={[styles.change, { color: changeColor }]}>
            {isUp ? '+' : ''}
            {quote.change.toFixed(2)} ({quote.changePercent}) today
          </Text>
          <Text style={styles.status}>
            {stale ? 'Rate limited, showing saved data from ' : 'Updated '}
            {timeAgo(savedAt)} · trading day {quote.latestTradingDay}
          </Text>
        </>
      )}

      <Text style={styles.label}>Last {points.length} trading days</Text>
      <View style={styles.chartCard}>
        {chartError !== '' ? (
          <Text style={styles.error}>{chartError}</Text>
        ) : (
          <PriceChart points={points} />
        )}
      </View>

      {chartError === '' && <ChartStats points={points} />}

      <Pressable
        style={[styles.button, watching ? styles.outlineButton : null]}
        onPress={handleWatchPress}
      >
        <Text style={[styles.buttonText, watching && styles.outlineText]}>
          {watching ? '✓ In watchlist (tap to remove)' : '+ Add to watchlist'}
        </Text>
      </Pressable>

      <Pressable
        style={[styles.button, !quote && styles.disabledButton]}
        disabled={!quote}
        // Pass the current price on to the Buy form
        onPress={() =>
          navigation.navigate('Buy', { symbol, name, price: quote.price })
        }
      >
        <Text style={styles.buttonText}>Buy shares</Text>
      </Pressable>

      <ConfirmModal
        visible={showRemove}
        title={`Remove ${symbol}?`}
        message="It will be removed from your watchlist."
        confirmLabel="Remove"
        destructive
        onConfirm={confirmRemove}
        onCancel={() => setShowRemove(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  container: { padding: 20, backgroundColor: colors.background, flexGrow: 1 },
  name: { fontSize: 16, color: colors.muted, marginBottom: 4 },
  price: { fontSize: 40, fontWeight: 'bold' },
  change: { fontSize: 18, fontWeight: '600', marginTop: 2 },
  status: { fontSize: 12, color: colors.muted, marginTop: 6 },
  error: { color: colors.down, marginVertical: 8 },
  label: { fontSize: 16, marginTop: 20, marginBottom: 8 },
  chartCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.boxBorder,
    marginBottom: 20,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  disabledButton: { backgroundColor: colors.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: 'bold' },
  outlineText: { color: colors.primary },
});
