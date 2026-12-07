import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { searchSymbols } from '../api/alphaVantage';
import { colors, timeAgo } from '../theme';

export default function SearchScreen({ navigation }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  // Only search when the user presses Search (not on every keystroke),
  // otherwise typing "apple" would use 5 of our 25 daily requests.
  const handleSearch = async () => {
    if (query.trim() === '') return;
    setLoading(true);
    setError('');
    try {
      const result = await searchSymbols(query);
      setResults(result.data);
      setStatus(
        result.stale
          ? `Rate limited, showing saved results from ${timeAgo(result.savedAt)}`
          : result.fromCache
          ? `Saved results from ${timeAgo(result.savedAt)}`
          : '',
      );
    } catch (e) {
      setError(e.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const isValid = query.trim() !== '';

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.input}
          placeholder="Company or ticker (e.g. IBM)"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
        />
        <Pressable
          style={[styles.button, !isValid && styles.disabledButton]}
          disabled={!isValid || loading}
          onPress={handleSearch}
        >
          <Text style={styles.buttonText}>Search</Text>
        </Pressable>
      </View>

      {loading && <ActivityIndicator style={styles.spacer} />}
      {error !== '' && <Text style={styles.error}>{error}</Text>}
      {status !== '' && <Text style={styles.status}>{status}</Text>}

      <FlatList
        data={results}
        keyExtractor={item => item.symbol}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            // Pass the chosen symbol to the Detail screen as a route param
            onPress={() =>
              navigation.navigate('Detail', { symbol: item.symbol, name: item.name })
            }
          >
            <View style={styles.rowText}>
              <Text style={styles.symbol}>{item.symbol}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
            </View>
            <Text style={styles.meta}>
              {item.region} · {item.currency}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={
          !loading && error === '' ? (
            <Text style={styles.hint}>
              Search for a stock to see its price and chart.
            </Text>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: colors.background },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  disabledButton: { backgroundColor: colors.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  spacer: { marginVertical: 12 },
  error: { color: colors.down, marginBottom: 8 },
  status: { color: colors.muted, fontSize: 12, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowText: { flex: 1, marginRight: 10 },
  symbol: { fontSize: 17, fontWeight: 'bold' },
  name: { fontSize: 14, color: colors.muted },
  meta: { fontSize: 12, color: colors.muted },
  hint: { textAlign: 'center', color: colors.muted, marginTop: 40 },
});
