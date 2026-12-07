import React from 'react';
import { View, Text, TextInput, StyleSheet, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { EXPERIENCE_LEVELS } from '../constants';
import { colors } from '../theme';

/*
 * First name, last name, age and experience level.
 * Used by Onboarding (Step 9) and the Profile edit mode (Step 14).
 *
 *   values:   { firstName, lastName, age, experienceLevel }  (age is a string while typing)
 *   onChange: called with the updated values object
 */

export const MIN_AGE = 1;
export const MAX_AGE = 120;

export const emptyUser = { firstName: '', lastName: '', age: '', experienceLevel: '' };

// Returns { field: 'message' } for each problem; {} means valid.
export function validateUser({ firstName, lastName, age, experienceLevel }) {
  const errors = {};
  if (!firstName.trim()) errors.firstName = 'Enter your first name';
  if (!lastName.trim()) errors.lastName = 'Enter your last name';
  const ageText = String(age).trim();
  const ageNum = Number(ageText);
  if (!/^\d+$/.test(ageText) || ageNum < MIN_AGE || ageNum > MAX_AGE) {
    errors.age = `Enter an age from ${MIN_AGE} to ${MAX_AGE}`;
  }
  if (!EXPERIENCE_LEVELS.includes(experienceLevel)) {
    errors.experienceLevel = 'Choose your experience level';
  }
  return errors;
}

export const isUserValid = values => Object.keys(validateUser(values)).length === 0;

export default function UserForm({ values, onChange }) {
  const errors = validateUser(values);
  const set = field => value => onChange({ ...values, [field]: value });

  // Only show a field's error once the user has typed something into it,
  // so a fresh form isn't covered in red.
  const showError = field =>
    String(values[field]).trim() !== '' && errors[field] ? (
      <Text style={styles.error}>{errors[field]}</Text>
    ) : null;

  return (
    <View>
      <Text style={styles.label}>First name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Sam"
        value={values.firstName}
        onChangeText={set('firstName')}
        autoCapitalize="words"
        textContentType="givenName"
        autoComplete="name-given"
        returnKeyType="next"
        testID="firstName"
      />

      <Text style={styles.label}>Last name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Rivera"
        value={values.lastName}
        onChangeText={set('lastName')}
        autoCapitalize="words"
        textContentType="familyName"
        autoComplete="name-family"
        returnKeyType="next"
        testID="lastName"
      />

      <Text style={styles.label}>Age</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 28"
        value={String(values.age)}
        onChangeText={text => set('age')(text.replace(/[^0-9]/g, ''))}
        keyboardType="number-pad"
        maxLength={3}
        testID="age"
      />
      {showError('age')}

      <Text style={styles.label}>Hiking experience</Text>
      <View style={styles.pickerBox}>
        <Picker
          selectedValue={values.experienceLevel}
          onValueChange={set('experienceLevel')}
          style={Platform.OS === 'ios' ? styles.pickerIOS : undefined}
          itemStyle={styles.pickerItem}
          testID="experienceLevel"
        >
          <Picker.Item label="Select a level…" value="" color={colors.muted} />
          {EXPERIENCE_LEVELS.map(level => (
            <Picker.Item key={level} label={level} value={level} />
          ))}
        </Picker>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 16, marginBottom: 6, marginTop: 14 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 17,
  },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  pickerBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    overflow: 'hidden',
  },
  pickerIOS: { height: 150 },
  pickerItem: { fontSize: 18, height: 150 },
});
