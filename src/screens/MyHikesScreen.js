import React, { useCallback, useState } from 'react';
import { View, Text, Image, Pressable, FlatList, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import StarRating from '../components/StarRating';
import ConfirmModal from '../components/ConfirmModal';
import { getHikes, deleteHike } from '../storage/hikes';
import { photoUriFor } from '../storage/photos';
import { DIFFICULTY_MATCH } from '../constants';
import { formatHikeDate } from '../utils/date';
import { colors } from '../theme';

const MATCH_COLORS = {
  EasierThanListed: colors.success,
  Matched: colors.primary,
  HarderThanListed: colors.danger,
};

function HikeRow({ hike, onLongPress }) {
  const matchLabel = DIFFICULTY_MATCH[hike.difficultyMatch];
  const matchColor = MATCH_COLORS[hike.difficultyMatch] || colors.muted;

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onLongPress={onLongPress}
      delayLongPress={400}
      accessibilityHint="Long press to delete this hike"
      testID={`hike-${hike.hikeId}`}
    >
      {hike.photoUri ? (
        <Image source={{ uri: photoUriFor(hike.photoUri) }} style={styles.photo} />
      ) : (
        <View style={[styles.photo, styles.noPhoto]}>
          <Text style={styles.noPhotoText}>🥾</Text>
        </View>
      )}
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={2} testID="hikeName">
          {hike.trailName}
        </Text>
        <Text style={styles.date}>{formatHikeDate(hike.hikeDate)}</Text>
        <View style={styles.metaRow}>
          <StarRating value={hike.userRating} size={16} />
          {matchLabel ? (
            <Text style={[styles.badge, { color: matchColor, borderColor: matchColor }]}>
              {matchLabel}
            </Text>
          ) : null}
        </View>
        {hike.notes ? (
          <Text style={styles.notes} numberOfLines={2}>
            {hike.notes}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}

export default function MyHikesScreen({ navigation }) {
  const [hikes, setHikes] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [deleting, setDeleting] = useState(null); // hike pending deletion

  // Reload every time the tab is shown, so a hike saved on Log Hike appears.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      getHikes().then(list => {
        if (active) {
          setHikes(list);
          setLoaded(true);
        }
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const confirmDelete = async () => {
    const updated = await deleteHike(deleting.hikeId);
    setHikes(updated);
    setDeleting(null);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={hikes}
        keyExtractor={item => item.hikeId}
        renderItem={({ item }) => (
          <HikeRow hike={item} onLongPress={() => setDeleting(item)} />
        )}
        ListHeaderComponent={
          hikes.length > 0 ? (
            <Text style={styles.count}>
              {`${hikes.length} hike${hikes.length === 1 ? '' : 's'} · long press to delete`}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          loaded ? (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🥾</Text>
              <Text style={styles.emptyText}>
                No hikes logged yet. Find a trail and tap Log This Hike.
              </Text>
              <Pressable
                style={styles.button}
                onPress={() => navigation.navigate('NearbyTrails')}
                testID="findTrail"
              >
                <Text style={styles.buttonText}>Find a trail</Text>
              </Pressable>
            </View>
          ) : null
        }
        contentContainerStyle={hikes.length === 0 && styles.emptyList}
      />

      <ConfirmModal
        visible={deleting !== null}
        title="Delete this hike?"
        message={
          deleting
            ? `${deleting.trailName} on ${formatHikeDate(deleting.hikeDate)} will be removed from My Hikes.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  count: { fontSize: 13, color: colors.muted, paddingHorizontal: 16, paddingTop: 12 },
  row: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  pressed: { backgroundColor: '#F2F7F2' },
  photo: { width: 80, height: 80, borderRadius: 8, marginRight: 12 },
  noPhoto: { backgroundColor: '#EEF3EE', justifyContent: 'center', alignItems: 'center' },
  noPhotoText: { fontSize: 28 },
  text: { flex: 1 },
  name: { fontSize: 17, fontWeight: 'bold' },
  date: { fontSize: 13, color: colors.muted, marginTop: 2 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  badge: {
    fontSize: 12,
    fontWeight: '600',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  notes: { fontSize: 13, color: '#444444', marginTop: 4 },
  emptyList: { flexGrow: 1 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyIcon: { fontSize: 48, marginBottom: 10 },
  emptyText: { fontSize: 15, color: colors.muted, textAlign: 'center', marginBottom: 16 },
  button: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});
