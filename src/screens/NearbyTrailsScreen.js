import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  FlatList,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import TrailRow from '../components/TrailRow';
import { getNearbyTrails } from '../api/trailApi';
import { getCurrentPosition, requestLocationPermission } from '../location';
import { getUser } from '../storage/user';
import { getFavorites, toggleFavorite } from '../storage/favorites';
import { RADIUS_OPTIONS, DEFAULT_RADIUS } from '../config';
import { colors, timeAgo } from '../theme';

// Two taps on the same trail within this many ms count as a double tap.
const DOUBLE_TAP_MS = 300;

export default function NearbyTrailsScreen({ navigation }) {
  const [firstName, setFirstName] = useState('');
  const [radius, setRadius] = useState(DEFAULT_RADIUS);
  const [trails, setTrails] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [locationDenied, setLocationDenied] = useState(false);
  const [status, setStatus] = useState('');
  const [toast, setToast] = useState('');

  // ---------- Header: first name in the top left ----------

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () =>
        firstName ? <Text style={styles.headerName}>Hi, {firstName}</Text> : null,
    });
  }, [navigation, firstName]);

  // Re-read name and favorites whenever the tab is shown
  // (they can change on the Profile and Trail Detail screens).
  useFocusEffect(
    useCallback(() => {
      getUser().then(user => setFirstName(user?.firstName || ''));
      getFavorites().then(list => setFavoriteIds(new Set(list.map(f => f.trailId))));
    }, []),
  );

  // ---------- Loading trails ----------

  const load = useCallback(
    async (force = false) => {
      setError('');
      setLocationDenied(false);
      try {
        const granted = await requestLocationPermission();
        if (!granted) {
          const e = new Error(
            'Location access is off. Turn it on in Settings to see nearby trails.',
          );
          e.denied = true;
          throw e;
        }
        const { lat, lon } = await getCurrentPosition();
        const result = await getNearbyTrails(lat, lon, radius, { force });
        setTrails(result.data);
        setStatus(
          result.stale
            ? `Couldn't refresh, showing saved trails from ${timeAgo(result.savedAt)}`
            : result.fromCache
            ? `Updated ${timeAgo(result.savedAt)}`
            : '',
        );
      } catch (e) {
        setError(e.message);
        setLocationDenied(Boolean(e.denied));
        setTrails([]);
        setStatus('');
      }
    },
    [radius],
  );

  // Load on first show and whenever the radius changes
  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  // Pull to refresh skips the cache (uses an API call)
  const onRefresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  // ---------- Tap vs double tap ----------

  const lastTap = useRef({ trailId: null, time: 0, timer: null });
  const toastTimer = useRef(null);

  // Clear pending timers if the screen goes away
  useEffect(
    () => () => {
      clearTimeout(lastTap.current.timer);
      clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = message => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1500);
  };

  const handleFavorite = async trail => {
    const result = await toggleFavorite(trail);
    setFavoriteIds(new Set(result.favorites.map(f => f.trailId)));
    showToast(result.isFavorite ? '♥ Added to favorites' : 'Removed from favorites');
  };

  // A single tap waits DOUBLE_TAP_MS before opening the trail, so a
  // second tap can turn it into "favorite" instead.
  const handlePress = trail => {
    const now = Date.now();
    const last = lastTap.current;
    clearTimeout(last.timer);

    if (last.trailId === trail.trailId && now - last.time < DOUBLE_TAP_MS) {
      lastTap.current = { trailId: null, time: 0, timer: null };
      handleFavorite(trail);
      return;
    }

    lastTap.current = {
      trailId: trail.trailId,
      time: now,
      timer: setTimeout(() => {
        lastTap.current = { trailId: null, time: 0, timer: null };
        navigation.navigate('TrailDetail', { trailId: trail.trailId });
      }, DOUBLE_TAP_MS),
    };
  };

  // ---------- UI ----------

  const radiusPicker = (
    <View style={styles.radiusRow}>
      <Text style={styles.radiusLabel}>Within</Text>
      {RADIUS_OPTIONS.map(miles => {
        const selected = miles === radius;
        return (
          <Pressable
            key={miles}
            style={[styles.radiusButton, selected && styles.radiusSelected]}
            onPress={() => setRadius(miles)}
            disabled={loading || refreshing}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            testID={`radius-${miles}`}
          >
            <Text style={[styles.radiusText, selected && styles.radiusTextSelected]}>
              {miles} mi
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const emptyState = () => {
    if (loading) return null;
    if (error) {
      return (
        <View style={styles.message}>
          <Text style={styles.error}>{error}</Text>
          {locationDenied ? (
            <Pressable
              style={styles.button}
              onPress={() => Linking.openSettings()}
              testID="openSettings"
            >
              <Text style={styles.buttonText}>Open Settings</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.button} onPress={onRefresh} testID="retry">
              <Text style={styles.buttonText}>Try again</Text>
            </Pressable>
          )}
        </View>
      );
    }
    const nextRadius = RADIUS_OPTIONS.find(r => r > radius);
    return (
      <View style={styles.message}>
        <Text style={styles.hint}>No trails found within {radius} miles.</Text>
        {nextRadius && (
          <Pressable style={styles.button} onPress={() => setRadius(nextRadius)}>
            <Text style={styles.buttonText}>Search {nextRadius} miles</Text>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {radiusPicker}
      {status !== '' && <Text style={styles.status}>{status}</Text>}
      {loading && <ActivityIndicator style={styles.spinner} size="large" color={colors.primary} />}

      <FlatList
        data={trails}
        keyExtractor={item => item.trailId}
        renderItem={({ item }) => (
          <TrailRow
            trail={item}
            favorite={favoriteIds.has(item.trailId)}
            onPress={() => handlePress(item)}
          />
        )}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={emptyState}
        ListFooterComponent={
          trails.length > 0 ? (
            <Text style={styles.footer}>Tap a trail for details · double tap to favorite</Text>
          ) : null
        }
        contentContainerStyle={trails.length === 0 && styles.emptyList}
      />

      {toast !== '' && (
        <View style={styles.toast} pointerEvents="none">
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  headerName: { fontSize: 17, fontWeight: '600', color: colors.primary, marginLeft: 16 },
  radiusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  radiusLabel: { fontSize: 15, color: colors.muted, marginRight: 2 },
  radiusButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  radiusSelected: { backgroundColor: colors.primary },
  radiusText: { fontSize: 15, color: colors.primary, fontWeight: '600' },
  radiusTextSelected: { color: '#FFFFFF' },
  status: { fontSize: 12, color: colors.muted, paddingHorizontal: 16, paddingTop: 6 },
  spinner: { marginTop: 30 },
  emptyList: { flexGrow: 1 },
  message: { padding: 30, alignItems: 'center' },
  error: { color: colors.danger, textAlign: 'center', marginBottom: 16, fontSize: 15 },
  hint: { color: colors.muted, textAlign: 'center', marginBottom: 16, fontSize: 15 },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  footer: { textAlign: 'center', color: colors.muted, fontSize: 12, padding: 16 },
  toast: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
  },
  toastText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
});
