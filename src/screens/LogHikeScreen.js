import React, { useLayoutEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  PermissionsAndroid,
  Platform,
  StyleSheet,
} from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import StarRating from '../components/StarRating';
import { DIFFICULTY_MATCH } from '../constants';
import { addHike } from '../storage/hikes';
import { formatHikeDate } from '../utils/date';
import { colors } from '../theme';

const PHOTO_OPTIONS = { mediaType: 'photo', quality: 0.7, maxWidth: 1600, maxHeight: 1600 };

// On Android the camera permission must be asked for at runtime
// because it's declared in AndroidManifest.xml.
async function ensureCameraPermission() {
  if (Platform.OS !== 'android') return true;
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

// Image picker result -> { uri } or { error } or {} when cancelled
function readPickerResult(res) {
  if (!res || res.didCancel) return {};
  if (res.errorCode === 'camera_unavailable') {
    return { error: 'No camera on this device. Choose a photo from your library instead.' };
  }
  if (res.errorCode === 'permission') {
    return { error: 'Camera access is off. Turn it on in Settings to take a photo.' };
  }
  if (res.errorCode) return { error: res.errorMessage || 'Could not get the photo.' };
  const uri = res.assets?.[0]?.uri;
  return uri ? { uri } : {};
}

export default function LogHikeScreen({ route, navigation }) {
  // Passed from Trail Detail
  const { trailId, trailName, listedDifficulty } = route.params;

  const [hikeDate, setHikeDate] = useState(() => new Date());
  const [photoUri, setPhotoUri] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [userRating, setUserRating] = useState(0);
  const [difficultyMatch, setDifficultyMatch] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canSave = userRating >= 1 && difficultyMatch !== '' && !saving;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable onPress={() => navigation.goBack()} hitSlop={10} testID="cancel">
          <Text style={styles.headerButton}>Cancel</Text>
        </Pressable>
      ),
    });
  }, [navigation]);

  // ---------- Date ----------

  // Called only when a date is picked. Closing the picker without picking
  // (onDismiss) keeps the current date, so we don't need a handler for it.
  const onDateValueChange = (event, date) => {
    if (date) setHikeDate(date);
  };

  // iOS shows the picker inline; Android opens a dialog.
  const openAndroidDatePicker = () =>
    DateTimePickerAndroid.open({
      value: hikeDate,
      mode: 'date',
      maximumDate: new Date(),
      onValueChange: onDateValueChange,
    });

  // ---------- Photo ----------

  const handlePhoto = async fromCamera => {
    setPhotoError('');
    if (fromCamera && !(await ensureCameraPermission())) {
      setPhotoError('Camera access is off. Turn it on in Settings to take a photo.');
      return;
    }
    const res = await (fromCamera
      ? launchCamera({ ...PHOTO_OPTIONS, saveToPhotos: false })
      : launchImageLibrary({ ...PHOTO_OPTIONS, selectionLimit: 1 }));
    const { uri, error: pickError } = readPickerResult(res);
    if (pickError) setPhotoError(pickError);
    if (uri) setPhotoUri(uri);
  };

  // ---------- Save ----------

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await addHike({
        trailId,
        trailName,
        hikeDate: hikeDate.toISOString(),
        photoUri,
        userRating,
        listedDifficulty: listedDifficulty || '',
        difficultyMatch,
        notes: notes.trim(),
      });
      // Back to the tabs, on My Hikes, where the new hike is at the top
      navigation.navigate('Tabs', { screen: 'MyHikes' });
    } catch (e) {
      setError('Could not save the hike: ' + e.message);
      setSaving(false);
    }
  };

  const missing = [
    userRating < 1 && 'a star rating',
    difficultyMatch === '' && 'how the difficulty compared',
  ].filter(Boolean);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        {/* Filled in from Trail Detail, not editable */}
        <View style={styles.trailBox}>
          <Text style={styles.trailName}>{trailName}</Text>
          <Text style={styles.listed}>
            Listed difficulty: {listedDifficulty || 'Not listed'}
          </Text>
        </View>

        <Text style={styles.label}>Date</Text>
        {Platform.OS === 'ios' ? (
          <View style={styles.dateRow}>
            <DateTimePicker
              value={hikeDate}
              mode="date"
              display="compact"
              maximumDate={new Date()}
              onValueChange={onDateValueChange}
              accentColor={colors.primary}
              testID="hikeDate"
            />
          </View>
        ) : (
          <Pressable style={styles.input} onPress={openAndroidDatePicker} testID="hikeDate">
            <Text style={styles.inputText}>{formatHikeDate(hikeDate)}</Text>
          </Pressable>
        )}

        <Text style={styles.label}>Photo</Text>
        {photoUri ? (
          <View>
            <Image source={{ uri: photoUri }} style={styles.photo} testID="photoPreview" />
            <Pressable onPress={() => setPhotoUri(null)} testID="removePhoto">
              <Text style={styles.link}>Remove photo</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.photoButtons}>
          <Pressable
            style={[styles.outlineButton, styles.flex]}
            onPress={() => handlePhoto(true)}
            testID="takePhoto"
          >
            <Text style={styles.outlineText}>📷 {photoUri ? 'Retake' : 'Take Photo'}</Text>
          </Pressable>
          <Pressable
            style={[styles.outlineButton, styles.flex]}
            onPress={() => handlePhoto(false)}
            testID="choosePhoto"
          >
            <Text style={styles.outlineText}>🖼️ Library</Text>
          </Pressable>
        </View>
        {photoError !== '' && <Text style={styles.error}>{photoError}</Text>}

        <Text style={styles.label}>Your rating</Text>
        <StarRating value={userRating} onChange={setUserRating} size={36} />

        <Text style={styles.label}>How did the difficulty compare?</Text>
        <View style={styles.pickerBox}>
          <Picker
            selectedValue={difficultyMatch}
            onValueChange={setDifficultyMatch}
            style={Platform.OS === 'ios' ? styles.pickerIOS : undefined}
            itemStyle={styles.pickerItem}
            testID="difficultyMatch"
          >
            <Picker.Item label="Select…" value="" color={colors.muted} />
            {Object.entries(DIFFICULTY_MATCH).map(([value, label]) => (
              <Picker.Item key={value} label={label} value={value} />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>Notes</Text>
        <TextInput
          style={[styles.input, styles.notes]}
          placeholder="Trail conditions, highlights, who you went with…"
          value={notes}
          onChangeText={setNotes}
          multiline
          textAlignVertical="top"
          maxLength={2000}
          testID="notes"
        />

        {error !== '' && <Text style={styles.error}>{error}</Text>}
        {missing.length > 0 && (
          <Text style={styles.hint}>To save, add {missing.join(' and ')}.</Text>
        )}

        <Pressable
          style={[styles.button, !canSave && styles.disabled]}
          disabled={!canSave}
          onPress={handleSave}
          testID="save"
        >
          <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Save'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: 20, paddingBottom: 40, backgroundColor: colors.background },
  headerButton: { fontSize: 17, color: colors.primary },
  trailBox: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#EAF3EA',
  },
  trailName: { fontSize: 20, fontWeight: 'bold' },
  listed: { fontSize: 14, color: colors.muted, marginTop: 4 },
  label: { fontSize: 16, fontWeight: '600', marginTop: 20, marginBottom: 8 },
  dateRow: { flexDirection: 'row' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  inputText: { fontSize: 16 },
  notes: { minHeight: 110 },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 8,
    backgroundColor: '#EEF3EE',
  },
  photoButtons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  outlineButton: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  outlineText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  link: { color: colors.danger, fontSize: 14, marginTop: 6 },
  pickerBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    overflow: 'hidden',
  },
  pickerIOS: { height: 150 },
  pickerItem: { fontSize: 18, height: 150 },
  error: { color: colors.danger, marginTop: 10 },
  hint: { color: colors.muted, marginTop: 20, textAlign: 'center' },
  button: {
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  disabled: { backgroundColor: colors.disabled },
  buttonText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
});
