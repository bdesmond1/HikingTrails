import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import OnboardingScreen from '../src/screens/OnboardingScreen';
import { validateUser, isUserValid } from '../src/components/UserForm';
import { getUser } from '../src/storage/user';

jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});

const { act } = ReactTestRenderer;
const valid = { firstName: 'Sam', lastName: 'Rivera', age: '28', experienceLevel: 'Beginner' };

beforeEach(() => AsyncStorage.clear());

describe('validateUser', () => {
  test('accepts a complete user', () => {
    expect(validateUser(valid)).toEqual({});
    expect(isUserValid(valid)).toBe(true);
  });

  test.each([
    ['blank first name', { firstName: '  ' }, 'firstName'],
    ['blank last name', { lastName: '' }, 'lastName'],
    ['age 0', { age: '0' }, 'age'],
    ['age 121', { age: '121' }, 'age'],
    ['age with letters', { age: '2a' }, 'age'],
    ['no experience level', { experienceLevel: '' }, 'experienceLevel'],
    ['unknown experience level', { experienceLevel: 'Expert' }, 'experienceLevel'],
  ])('rejects %s', (_, change, field) => {
    expect(validateUser({ ...valid, ...change })).toHaveProperty(field);
  });
});

describe('OnboardingScreen', () => {
  const render = async () => {
    const navigation = { reset: jest.fn() };
    let tree;
    await act(async () => {
      tree = ReactTestRenderer.create(<OnboardingScreen navigation={navigation} />);
    });
    // testID is passed down to inner native views too; the first match is the
    // component itself, which holds the handlers (onPress, onChangeText...).
    const byId = id => tree.root.findAll(n => n.props.testID === id)[0];
    const submitDisabled = () => byId('submit').props.disabled;
    return { tree, navigation, byId, submitDisabled };
  };

  test('submit is disabled until the form is complete, then saves and goes to Tabs', async () => {
    const { navigation, byId, submitDisabled } = await render();
    expect(submitDisabled()).toBe(true);

    await act(async () => byId('firstName').props.onChangeText('Sam'));
    await act(async () => byId('lastName').props.onChangeText('Rivera'));
    await act(async () => byId('age').props.onChangeText('28'));
    expect(submitDisabled()).toBe(true); // experience level still missing

    await act(async () => byId('experienceLevel').props.onValueChange('Intermediate'));
    expect(submitDisabled()).toBe(false);

    await act(async () => byId('submit').props.onPress());
    expect(await getUser()).toMatchObject({
      firstName: 'Sam',
      lastName: 'Rivera',
      age: 28,
      experienceLevel: 'Intermediate',
    });
    expect(navigation.reset).toHaveBeenCalledWith({ index: 0, routes: [{ name: 'Tabs' }] });
  });

  test('age input strips non-digits', async () => {
    const { byId } = await render();
    await act(async () => byId('age').props.onChangeText('2x8'));
    expect(byId('age').props.value).toBe('28');
  });

  test('Allow Location shows a confirmation when granted', async () => {
    const { tree, byId } = await render();
    await act(async () => byId('allowLocation').props.onPress());
    const texts = tree.root.findAll(n => typeof n.props.children === 'string')
      .map(n => n.props.children);
    expect(texts).toContain('✓ Location access allowed');
  });
});
