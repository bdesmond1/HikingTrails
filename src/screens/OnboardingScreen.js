import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import UserForm, { emptyUser, isUserValid } from '../components/UserForm';
import { requestLocationPermission } from '../location';
import { saveUser } from '../storage/user';
import { colors } from '../theme';

/*
 * First-run screen. Collects the user's details and asks for location access.
 * Submit is enabled once every field is valid. Location is asked for here but
 * not required: if it's denied, Nearby Trails explains how to turn it on.
 */
export default function OnboardingScreen({ navigation }) {
  const [values, setValues] = useState(emptyUser);
  // 'unknown' | 'granted' | 'denied'
  const [locationStatus, setLocationStatus] = useState('unknown');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canSubmit = isUserValid(values) && !saving;

  const handleAllowLocation = async () => {
    const granted = await requestLocationPermission();
    setLocationStatus(granted ? 'granted' : 'denied');
  };

  const handleSubmit = async () => {
    setSaving(true);
    setError('');
    try {
      await saveUser(values);
      // Reset so the Back button can't return to onboarding
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch (e) {
      setError('Could not save your profile: ' + e.message);
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>Welcome to HikeTrails 🥾</Text>
          <Text style={styles.subtitle}>
            Tell us a bit about yourself to find trails and log your hikes.
          </Text>

          <UserForm values={values} onChange={setValues} />

          <Text style={styles.label}>Location</Text>
          <Text style={styles.help}>
            HikeTrails uses your location to find trails near you.
          </Text>
          {locationStatus === 'granted' ? (
            <Text style={styles.granted}>✓ Location access allowed</Text>
          ) : (
            <Pressable
              style={[styles.button, styles.outlineButton]}
              onPress={handleAllowLocation}
              testID="allowLocation"
            >
              <Text style={[styles.buttonText, styles.outlineText]}>
                📍 Allow Location
              </Text>
            </Pressable>
          )}
          {locationStatus === 'denied' && (
            <Text style={styles.help}>
              Location is off. You can still continue and turn it on later in
              Settings.
            </Text>
          )}

          {error !== '' && <Text style={styles.error}>{error}</Text>}

          <Pressable
            style={[styles.button, styles.submit, !canSubmit && styles.disabled]}
            disabled={!canSubmit}
            onPress={handleSubmit}
            testID="submit"
          >
            <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Submit'}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  container: { padding: 24, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: 'bold' },
  subtitle: { fontSize: 15, color: colors.muted, marginTop: 6, marginBottom: 6 },
  label: { fontSize: 16, marginTop: 20, marginBottom: 4 },
  help: { fontSize: 13, color: colors.muted, marginBottom: 10 },
  granted: { fontSize: 16, color: colors.success, fontWeight: '600', marginVertical: 8 },
  error: { color: colors.danger, marginTop: 12 },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  outlineButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  outlineText: { color: colors.primary },
  submit: { marginTop: 28 },
  disabled: { backgroundColor: colors.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
});
