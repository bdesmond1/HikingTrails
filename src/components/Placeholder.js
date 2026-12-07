import React from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { colors } from '../theme';

/*
 * Temporary screen body used while the real screens are being built.
 * Shows what the screen will do, the route params it received, and
 * buttons to test the navigation flow.
 *   actions: [{ label, onPress }]
 */
export default function Placeholder({ title, description, params, actions = [] }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {params ? (
        <Text style={styles.params}>params: {JSON.stringify(params, null, 2)}</Text>
      ) : null}
      {actions.map(a => (
        <Pressable key={a.label} style={styles.button} onPress={a.onPress}>
          <Text style={styles.buttonText}>{a.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 8 },
  description: { fontSize: 15, color: colors.muted, marginBottom: 16 },
  params: {
    fontFamily: 'Courier',
    fontSize: 13,
    backgroundColor: '#F4F4F4',
    padding: 10,
    borderRadius: 6,
    marginBottom: 16,
  },
  button: {
    backgroundColor: colors.primary,
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
});
