import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import UserForm, { isUserValid } from '../components/UserForm';
import { getUser, saveUser } from '../storage/user';
import { getHikes } from '../storage/hikes';
import { getFavorites } from '../storage/favorites';
import { colors } from '../theme';

// { totalHikes, averageRating (number or null), favoriteCount }
export function computeStats(hikes, favorites) {
  const rated = hikes.filter(h => h.userRating >= 1);
  const averageRating = rated.length
    ? rated.reduce((sum, h) => sum + h.userRating, 0) / rated.length
    : null;
  return {
    totalHikes: hikes.length,
    averageRating,
    favoriteCount: favorites.length,
  };
}

function Stat({ label, value, testID }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} testID={testID}>
        {value}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(computeStats([], []));
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Reload every time the tab is shown: hikes and favorites change elsewhere.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getUser(), getHikes(), getFavorites()]).then(
        ([savedUser, hikes, favorites]) => {
          if (!active) return;
          setUser(savedUser);
          setStats(computeStats(hikes, favorites));
        },
      );
      return () => {
        active = false;
      };
    }, []),
  );

  const startEditing = () => {
    // The form edits age as text
    setForm({ ...user, age: String(user.age) });
    setError('');
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const updated = await saveUser(form);
      setUser(updated);
      setEditing(false);
    } catch (e) {
      setError('Could not save: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return <View style={styles.container} />;
  }

  const canSave = editing && isUserValid(form) && !saving;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user.firstName[0] || '') + (user.lastName[0] || '')}
          </Text>
        </View>
        <Text style={styles.name}>
          {`${user.firstName} ${user.lastName}`}
        </Text>

        <Text style={styles.sectionTitle}>Stats</Text>
        <View style={styles.stats}>
          <Stat label="Hikes logged" value={String(stats.totalHikes)} testID="totalHikes" />
          <Stat
            label="Avg rating"
            value={stats.averageRating === null ? '–' : `★ ${stats.averageRating.toFixed(1)}`}
            testID="averageRating"
          />
          <Stat
            label="Favorite trails"
            value={String(stats.favoriteCount)}
            testID="favoriteCount"
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your details</Text>
          {!editing && (
            <Pressable onPress={startEditing} hitSlop={10} testID="edit">
              <Text style={styles.link}>Edit</Text>
            </Pressable>
          )}
        </View>

        {editing ? (
          <View>
            <UserForm values={form} onChange={setForm} />
            {error !== '' && <Text style={styles.error}>{error}</Text>}
            <View style={styles.editButtons}>
              <Pressable
                style={[styles.button, styles.cancelButton]}
                onPress={() => setEditing(false)}
                testID="cancelEdit"
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.button, !canSave && styles.disabled]}
                disabled={!canSave}
                onPress={handleSave}
                testID="saveProfile"
              >
                <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Save'}</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.card}>
            <InfoRow label="First name" value={user.firstName} />
            <InfoRow label="Last name" value={user.lastName} />
            <InfoRow label="Age" value={String(user.age)} />
            <InfoRow label="Experience" value={user.experienceLevel} />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, paddingBottom: 40, backgroundColor: colors.background },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  avatarText: { color: '#FFFFFF', fontSize: 30, fontWeight: 'bold' },
  name: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginTop: 10 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginTop: 26, marginBottom: 10 },
  stats: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.boxBorder,
    paddingVertical: 14,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: 'bold', color: colors.primary },
  statLabel: { fontSize: 13, color: colors.muted, marginTop: 4 },
  card: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.boxBorder,
    paddingHorizontal: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  infoLabel: { fontSize: 15, color: colors.muted },
  infoValue: { fontSize: 15, fontWeight: '600' },
  link: { fontSize: 16, color: colors.primary, fontWeight: '600' },
  error: { color: colors.danger, marginTop: 12 },
  editButtons: { flexDirection: 'row', gap: 10, marginTop: 24 },
  button: {
    flex: 1,
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: { backgroundColor: '#EEEEEE' },
  cancelText: { fontSize: 16, color: '#333333', fontWeight: '600' },
  disabled: { backgroundColor: colors.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});
