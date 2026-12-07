import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';

// "6.5 mi", or '' when the API has no length
export const formatLength = miles =>
  miles === null || miles === undefined || Number.isNaN(miles)
    ? ''
    : `${Number(miles).toFixed(1).replace(/\.0$/, '')} mi`;

// "★ 4.5", or '' when unrated (TrailAPI uses 0 for "no ratings yet")
export const formatRating = rating => (rating ? `★ ${Number(rating).toFixed(1)}` : '');

// "Boulder, Colorado"
export const formatPlace = (...parts) => parts.filter(Boolean).join(', ');

/*
 * One trail in the Nearby Trails list: picture, name, length, difficulty,
 * rating, city and state. Shows ♥ when the trail is a favorite.
 */
export default function TrailRow({ trail, favorite, onPress }) {
  const details = [formatLength(trail.length), trail.difficulty, formatRating(trail.rating)]
    .filter(Boolean)
    .join('  ·  ');

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Opens the trail. Double tap to add to favorites."
      testID={`trail-${trail.trailId}`}
    >
      {trail.thumbnail ? (
        <Image source={{ uri: trail.thumbnail }} style={styles.image} />
      ) : (
        <View style={[styles.image, styles.noImage]}>
          <Text style={styles.noImageText}>🏞️</Text>
        </View>
      )}
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={2}>
          {trail.name}
        </Text>
        {details !== '' && <Text style={styles.details}>{details}</Text>}
        <Text style={styles.place} numberOfLines={1}>
          {formatPlace(trail.city, trail.region)}
        </Text>
      </View>
      {favorite && (
        <Text style={styles.heart} accessibilityLabel="Favorite">
          ♥
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  pressed: { backgroundColor: '#F2F7F2' },
  image: { width: 72, height: 72, borderRadius: 8, marginRight: 12 },
  noImage: { backgroundColor: '#EEF3EE', justifyContent: 'center', alignItems: 'center' },
  noImageText: { fontSize: 28 },
  text: { flex: 1 },
  name: { fontSize: 17, fontWeight: 'bold' },
  details: { fontSize: 14, marginTop: 3 },
  place: { fontSize: 13, color: colors.muted, marginTop: 3 },
  heart: { fontSize: 22, color: colors.danger, marginLeft: 8 },
});
