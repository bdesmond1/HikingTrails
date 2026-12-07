import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Switch,
  Pressable,
  StyleSheet,
} from 'react-native';
import { addTrade, addToWatchlist } from '../storage/portfolio';
import { colors, formatMoney } from '../theme';

// Shown as a modal screen. Gets symbol + price from DetailScreen's route params.
export default function BuyScreen({ route, navigation }) {
  const { symbol, name = '', price } = route.params;

  const [shares, setShares] = useState('');
  const [alsoWatch, setAlsoWatch] = useState(true);
  const [saving, setSaving] = useState(false);

  const shareCount = Number(shares);
  const isValid =
    shares.trim() !== '' && Number.isInteger(shareCount) && shareCount > 0;
  const total = isValid ? shareCount * price : 0;

  const handleBuy = async () => {
    setSaving(true);
    await addTrade({ symbol, shares: shareCount, price });
    if (alsoWatch) {
      await addToWatchlist(symbol, name);
    }
    setSaving(false);
    navigation.goBack();
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Buy {symbol}</Text>
      <Text style={styles.subtitle}>Paper trade at {formatMoney(price)} per share</Text>

      <Text style={styles.label}>Number of shares</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 10"
        keyboardType="number-pad"
        value={shares}
        onChangeText={setShares}
        autoFocus
      />

      <View style={styles.switchRow}>
        <Text style={styles.label}>Also add to watchlist</Text>
        <Switch value={alsoWatch} onValueChange={setAlsoWatch} />
      </View>

      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Estimated total</Text>
        <Text style={styles.totalValue}>{formatMoney(total)}</Text>
      </View>

      <Pressable
        style={[styles.button, (!isValid || saving) && styles.disabledButton]}
        disabled={!isValid || saving}
        onPress={handleBuy}
      >
        <Text style={styles.buttonText}>Confirm purchase</Text>
      </Pressable>
      <Pressable style={styles.cancel} onPress={() => navigation.goBack()}>
        <Text style={styles.cancelText}>Cancel</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 25, backgroundColor: colors.background },
  title: { fontSize: 28, fontWeight: 'bold' },
  subtitle: { fontSize: 15, color: colors.muted, marginBottom: 30 },
  label: { fontSize: 16, marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
    fontSize: 18,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: { fontSize: 18 },
  totalValue: { fontSize: 18, fontWeight: 'bold' },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 'auto',
  },
  disabledButton: { backgroundColor: colors.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  cancel: { padding: 16, alignItems: 'center', marginBottom: 10 },
  cancelText: { color: colors.primary, fontSize: 16 },
});
