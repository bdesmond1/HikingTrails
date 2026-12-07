import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  Linking,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getTrail } from '../api/trailApi';
import { isFavorite, toggleFavorite } from '../storage/favorites';
import { formatLength, formatRating, formatPlace } from '../components/TrailRow';
import { stripHtml, splitList } from '../utils/text';
import { colors, timeAgo } from '../theme';

// Label + value pair in the facts grid
function Fact({ label, value }) {
  return (
    <View style={styles.fact}>
      <Text style={styles.factLabel}>{label}</Text>
      <Text style={styles.factValue}>{value || '–'}</Text>
    </View>
  );
}

// Titled block of text; hidden when there's nothing to show
function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const formatCoordinates = (lat, lon) =>
  lat === null || lon === null ? '' : `${lat.toFixed(4)}, ${lon.toFixed(4)}`;

export default function TrailDetailScreen({ route, navigation }) {
  // Passed from Nearby Trails
  const { trailId } = route.params;

  const [trail, setTrail] = useState(null);
  const [savedAt, setSavedAt] = useState(null);
  const [stale, setStale] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [favorite, setFavorite] = useState(false);

  const load = useCallback(
    async (force = false) => {
      setError('');
      try {
        const result = await getTrail(trailId, { force });
        setTrail(result.data);
        setSavedAt(result.savedAt);
        setStale(result.stale);
      } catch (e) {
        setError(e.message);
      }
    },
    [trailId],
  );

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  // Favorite status can change on Nearby Trails, so re-check on focus
  useFocusEffect(
    useCallback(() => {
      isFavorite(trailId).then(setFavorite);
    }, [trailId]),
  );

  const handleToggleFavorite = useCallback(async () => {
    if (!trail) return;
    const result = await toggleFavorite(trail);
    setFavorite(result.isFavorite);
  }, [trail]);

  // Trail name as the title, heart button on the right
  useLayoutEffect(() => {
    navigation.setOptions({
      title: trail ? trail.name : 'Trail',
      headerRight: () =>
        trail ? (
          <Pressable
            onPress={handleToggleFavorite}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={favorite ? 'Remove from favorites' : 'Add to favorites'}
            testID="favoriteButton"
          >
            <Text style={[styles.headerHeart, favorite && styles.headerHeartOn]}>
              {favorite ? '♥' : '♡'}
            </Text>
          </Pressable>
        ) : null,
    });
  }, [navigation, trail, favorite, handleToggleFavorite]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true); // skips the cache (uses an API call)
    setRefreshing(false);
  };

  const logHike = () =>
    navigation.navigate('LogHike', {
      trailId: trail.trailId,
      trailName: trail.name,
      listedDifficulty: trail.difficulty,
    });

  if (loading) {
    return <ActivityIndicator style={styles.loading} size="large" color={colors.primary} />;
  }

  if (!trail) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error || 'Trail not found'}</Text>
        <Pressable style={styles.button} onPress={onRefresh} testID="retry">
          <Text style={styles.buttonText}>{refreshing ? 'Loading…' : 'Try again'}</Text>
        </Pressable>
      </View>
    );
  }

  const description = stripHtml(trail.description);
  const directions = stripHtml(trail.directions);
  const features = splitList(trail.features);
  const coordinates = formatCoordinates(trail.latitude, trail.longitude);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {trail.thumbnail ? (
          <Image source={{ uri: trail.thumbnail }} style={styles.image} />
        ) : null}

        <View style={styles.body}>
          <Text style={styles.name}>{trail.name}</Text>
          <Text style={styles.place}>
            {formatPlace(trail.city, trail.region, trail.country)}
          </Text>

          {stale && (
            <Text style={styles.status}>
              Couldn't refresh, showing saved info from {timeAgo(savedAt)}
            </Text>
          )}
          {error !== '' && <Text style={styles.error}>{error}</Text>}

          <View style={styles.facts}>
            <Fact label="Length" value={formatLength(trail.length)} />
            <Fact label="Difficulty" value={trail.difficulty} />
            <Fact label="Rating" value={formatRating(trail.rating) || 'Not rated'} />
            <Fact label="Coordinates" value={coordinates} />
          </View>

          {description !== '' && (
            <Section title="Description">
              <Text style={styles.paragraph}>{description}</Text>
            </Section>
          )}

          {directions !== '' && (
            <Section title="Directions">
              <Text style={styles.paragraph}>{directions}</Text>
            </Section>
          )}

          {features.length > 0 && (
            <Section title="Features">
              <View style={styles.chips}>
                {features.map(f => (
                  <Text key={f} style={styles.chip}>
                    {f}
                  </Text>
                ))}
              </View>
            </Section>
          )}

          {trail.url !== '' && (
            <Pressable
              onPress={() => Linking.openURL(trail.url)}
              accessibilityRole="link"
              testID="trailLink"
            >
              <Text style={styles.link}>View full trail page ↗</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <Pressable style={styles.button} onPress={logHike} testID="logHike">
          <Text style={styles.buttonText}>Log This Hike</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  container: { paddingBottom: 20 },
  image: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#EEF3EE' },
  body: { padding: 20 },
  name: { fontSize: 26, fontWeight: 'bold' },
  place: { fontSize: 15, color: colors.muted, marginTop: 4 },
  status: { fontSize: 12, color: colors.muted, marginTop: 8 },
  error: { color: colors.danger, marginVertical: 8, textAlign: 'center' },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.boxBorder,
  },
  fact: { width: '50%', paddingVertical: 8 },
  factLabel: { fontSize: 13, color: colors.muted },
  factValue: { fontSize: 17, fontWeight: '600', marginTop: 2 },
  section: { marginTop: 22 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 6 },
  paragraph: { fontSize: 15, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    fontSize: 14,
    color: colors.primary,
    backgroundColor: '#EAF3EA',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    overflow: 'hidden',
  },
  link: { fontSize: 16, color: colors.primary, fontWeight: '600', marginTop: 24 },
  headerHeart: { fontSize: 24, color: colors.muted },
  headerHeartOn: { color: colors.danger },
  bottomBar: {
    padding: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    paddingHorizontal: 28,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
});
