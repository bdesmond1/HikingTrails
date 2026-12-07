import React, { useCallback, useState } from 'react';
import { View, Text, Pressable, SectionList, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  getWatchlist,
  removeFromWatchlist,
  getTrades,
} from '../storage/portfolio';
import { getCachedQuote } from '../api/alphaVantage';
import ConfirmModal from '../components/ConfirmModal';
import { colors, formatMoney } from '../theme';

export default function WatchlistScreen({ navigation }) {
  const [watchlist, setWatchlist] = useState([]);
  const [trades, setTrades] = useState([]);
  const [removing, setRemoving] = useState(null); // symbol pending removal

  // Reload from AsyncStorage every time this tab is shown.
  // Prices come from the saved cache only, so this screen makes zero API calls.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        const list = await getWatchlist();
        const withPrices = await Promise.all(
          list.map(async item => ({ ...item, quote: await getCachedQuote(item.symbol) })),
        );
        const savedTrades = await getTrades();
        if (active) {
          setWatchlist(withPrices);
          setTrades(savedTrades);
        }
      })();
      return () => {
        active = false;
      };
    }, []),
  );

  const confirmRemove = async () => {
    await removeFromWatchlist(removing);
    setWatchlist(watchlist.filter(item => item.symbol !== removing));
    setRemoving(null);
  };

  const openDetail = (symbol, name) =>
    navigation.navigate('Detail', { symbol, name });

  const sections = [
    { title: 'Watchlist', key: 'watch', data: watchlist },
    { title: 'Paper trades', key: 'trades', data: trades },
  ];

  const renderWatchItem = item => (
    <Pressable style={styles.row} onPress={() => openDetail(item.symbol, item.name)}>
      <View style={styles.rowText}>
        <Text style={styles.symbol}>{item.symbol}</Text>
        {item.name ? (
          <Text style={styles.sub} numberOfLines={1}>
            {item.name}
          </Text>
        ) : null}
      </View>
      {item.quote ? (
        <View style={styles.priceCol}>
          <Text style={styles.price}>{formatMoney(item.quote.price)}</Text>
          <Text style={{ color: item.quote.change >= 0 ? colors.up : colors.down }}>
            {item.quote.changePercent}
          </Text>
        </View>
      ) : (
        <Text style={styles.sub}>Tap to load</Text>
      )}
      <Pressable
        style={styles.remove}
        hitSlop={10}
        onPress={() => setRemoving(item.symbol)}
      >
        <Text style={styles.removeText}>✕</Text>
      </Pressable>
    </Pressable>
  );

  const renderTrade = item => (
    <Pressable style={styles.row} onPress={() => openDetail(item.symbol)}>
      <View style={styles.rowText}>
        <Text style={styles.symbol}>
          {item.shares} × {item.symbol}
        </Text>
        <Text style={styles.sub}>
          @ {formatMoney(item.price)} · {new Date(item.date).toLocaleDateString()}
        </Text>
      </View>
      <Text style={styles.price}>{formatMoney(item.shares * item.price)}</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => (item.id || item.symbol) + index}
        renderSectionHeader={({ section }) => (
          <Text style={styles.header}>{section.title}</Text>
        )}
        renderItem={({ item, section }) =>
          section.key === 'watch' ? renderWatchItem(item) : renderTrade(item)
        }
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? (
            <Text style={styles.empty}>
              {section.key === 'watch'
                ? 'No saved tickers yet. Add one from a stock page.'
                : 'No trades yet.'}
            </Text>
          ) : null
        }
        stickySectionHeadersEnabled={false}
      />

      <ConfirmModal
        visible={removing !== null}
        title={`Remove ${removing}?`}
        message="It will be removed from your watchlist."
        confirmLabel="Remove"
        destructive
        onConfirm={confirmRemove}
        onCancel={() => setRemoving(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: colors.background },
  header: { fontSize: 20, fontWeight: 'bold', marginTop: 20, marginBottom: 6 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowText: { flex: 1, marginRight: 10 },
  symbol: { fontSize: 17, fontWeight: 'bold' },
  sub: { fontSize: 13, color: colors.muted },
  priceCol: { alignItems: 'flex-end' },
  price: { fontSize: 16, fontWeight: '600' },
  remove: { marginLeft: 14, padding: 4 },
  removeText: { fontSize: 16, color: colors.muted },
  empty: { color: colors.muted, paddingVertical: 12 },
});
