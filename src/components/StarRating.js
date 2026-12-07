import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';

/*
 * 1–5 stars.
 *   value:    current rating (0 = none yet)
 *   onChange: called with 1–5 when a star is tapped; leave out for read-only
 *   size:     font size of each star
 */
export default function StarRating({ value = 0, onChange, size = 32 }) {
  const readOnly = !onChange;

  return (
    <View
      style={styles.row}
      accessibilityRole={readOnly ? 'text' : 'adjustable'}
      accessibilityLabel={`${value} of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map(n => {
        const star = (
          <Text style={[styles.star, { fontSize: size }, n <= value && styles.filled]}>
            {n <= value ? '★' : '☆'}
          </Text>
        );
        return readOnly ? (
          <View key={n}>{star}</View>
        ) : (
          <Pressable
            key={n}
            onPress={() => onChange(n)}
            hitSlop={4}
            accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
            testID={`star-${n}`}
          >
            {star}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4 },
  star: { color: colors.disabled },
  filled: { color: colors.star },
});
