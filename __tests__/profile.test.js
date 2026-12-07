import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ProfileScreen, { computeStats } from '../src/screens/ProfileScreen';
import { saveUser, getUser } from '../src/storage/user';
import { addHike } from '../src/storage/hikes';
import { toggleFavorite } from '../src/storage/favorites';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: cb => require('react').useEffect(cb, [cb]),
}));

const { act } = ReactTestRenderer;

let mounted = null;
const render = async () => {
  await act(async () => {
    mounted = ReactTestRenderer.create(<ProfileScreen />);
  });
  const byId = id => mounted.root.findAll(n => n.props.testID === id)[0];
  const texts = () =>
    mounted.root
      .findAll(n => n.type === 'Text')
      .flatMap(n => [].concat(n.props.children))
      .filter(c => typeof c === 'string')
      .join(' | ');
  const press = async id => {
    await act(async () => {
      await byId(id).props.onPress();
    });
  };
  // Value shown in a stat box (the Text element, not the Stat wrapper)
  const stat = id =>
    mounted.root.findAll(n => n.type === 'Text' && n.props.testID === id)[0].props.children;
  return { byId, texts, press, stat };
};

beforeEach(async () => {
  await AsyncStorage.clear();
  await saveUser({ firstName: 'Sam', lastName: 'Rivera', age: '28', experienceLevel: 'Beginner' });
});
afterEach(() => {
  if (mounted) act(() => mounted.unmount());
  mounted = null;
});

test('computeStats', () => {
  expect(computeStats([], [])).toEqual({ totalHikes: 0, averageRating: null, favoriteCount: 0 });
  expect(
    computeStats([{ userRating: 5 }, { userRating: 4 }, { userRating: 0 }], [{}, {}]),
  ).toEqual({ totalHikes: 3, averageRating: 4.5, favoriteCount: 2 });
});

test('shows name, age, experience and stats', async () => {
  await addHike({ trailName: 'A', hikeDate: '2026-05-01T12:00:00.000Z', userRating: 5 });
  await addHike({ trailName: 'B', hikeDate: '2026-06-01T12:00:00.000Z', userRating: 2 });
  await toggleFavorite({ trailId: '1', name: 'Mesa' });
  const { texts, stat } = await render();

  const all = texts();
  expect(all).toContain('Sam Rivera');
  expect(all).toContain('28');
  expect(all).toContain('Beginner');
  expect(stat('totalHikes')).toBe('2');
  expect(stat('averageRating')).toBe('★ 3.5');
  expect(stat('favoriteCount')).toBe('1');
});

test('no hikes shows a dash for the average', async () => {
  const { stat } = await render();
  expect(stat('totalHikes')).toBe('0');
  expect(stat('averageRating')).toBe('–');
});

test('editing saves the new details', async () => {
  const { byId, press, texts } = await render();
  const { userId } = await getUser();
  await press('edit');
  await act(async () => byId('firstName').props.onChangeText('Samantha'));
  await act(async () => byId('experienceLevel').props.onValueChange('Advanced'));
  await press('saveProfile');

  expect(await getUser()).toMatchObject({
    userId,
    firstName: 'Samantha',
    age: 28,
    experienceLevel: 'Advanced',
  });
  expect(texts()).toContain('Samantha Rivera');
  expect(byId('edit')).toBeDefined(); // back to view mode
});

test('Save is disabled for invalid input, and Cancel discards changes', async () => {
  const { byId, press, texts } = await render();
  await press('edit');
  await act(async () => byId('age').props.onChangeText(''));
  expect(byId('saveProfile').props.disabled).toBe(true);

  await press('cancelEdit');
  expect(texts()).toContain('28');
  expect((await getUser()).age).toBe(28);
});
