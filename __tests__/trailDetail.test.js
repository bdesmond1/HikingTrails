import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';
import TrailDetailScreen from '../src/screens/TrailDetailScreen';
import { getTrail } from '../src/api/trailApi';
import { getFavorites } from '../src/storage/favorites';
import { stripHtml, splitList } from '../src/utils/text';

jest.mock('../src/api/trailApi', () => ({ getTrail: jest.fn() }));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: cb => require('react').useEffect(cb, [cb]),
}));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});

const { act } = ReactTestRenderer;

const trail = {
  trailId: '12345',
  name: 'Mesa Trail',
  description: 'A rolling trail.<br>Great views &amp; shade.',
  directions: '<p>Park at the trailhead.</p>',
  city: 'Boulder',
  region: 'Colorado',
  country: 'United States',
  latitude: 39.97271,
  longitude: -105.28312,
  length: 6.5,
  difficulty: 'Intermediate',
  rating: 4.5,
  features: 'Views, Wildflowers',
  thumbnail: 'https://example.com/12345.jpg',
  url: 'https://example.com/trail/12345',
};

let mounted = null;
const render = async () => {
  const navigation = { navigate: jest.fn(), setOptions: jest.fn() };
  await act(async () => {
    mounted = ReactTestRenderer.create(
      <TrailDetailScreen navigation={navigation} route={{ params: { trailId: '12345' } }} />,
    );
  });
  const byId = id => mounted.root.findAll(n => n.props.testID === id)[0];
  const texts = () =>
    mounted.root
      .findAll(n => n.type === 'Text')
      .flatMap(n => [].concat(n.props.children))
      .filter(c => typeof c === 'string' || typeof c === 'number')
      .join(' | ');
  // Render the current header button so it can be pressed.
  // Call this outside act(): React defers rendering inside a nested act.
  const headerRight = () => {
    const options = navigation.setOptions.mock.calls.at(-1)[0];
    let header;
    act(() => {
      header = ReactTestRenderer.create(options.headerRight());
    });
    return header.root.findAll(n => n.props.testID === 'favoriteButton')[0];
  };
  return { navigation, byId, texts, headerRight };
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  getTrail.mockResolvedValue({ data: trail, savedAt: Date.now(), fromCache: false, stale: false });
});
afterEach(() => {
  if (mounted) act(() => mounted.unmount());
  mounted = null;
});

test('stripHtml and splitList', () => {
  expect(stripHtml('A<br>B &amp; C<p>D</p>')).toBe('A\nB & C\nD');
  expect(stripHtml(null)).toBe('');
  expect(stripHtml('Tom&#39;s &quot;loop&quot;')).toBe('Tom\'s "loop"');
  expect(splitList('Views, Wildflowers; Dogs')).toEqual(['Views', 'Wildflowers', 'Dogs']);
  expect(splitList('')).toEqual([]);
});

test('loads the trail by id and shows every attribute', async () => {
  const { texts, navigation } = await render();
  expect(getTrail).toHaveBeenCalledWith('12345', { force: false });
  const all = texts();
  for (const expected of [
    'Mesa Trail',
    'Boulder, Colorado, United States',
    '6.5 mi',
    'Intermediate',
    '★ 4.5',
    '39.9727, -105.2831',
    'A rolling trail.\nGreat views & shade.',
    'Park at the trailhead.',
    'Views',
    'Wildflowers',
    'View full trail page ↗',
  ]) {
    expect(all).toContain(expected);
  }
  expect(navigation.setOptions).toHaveBeenLastCalledWith(
    expect.objectContaining({ title: 'Mesa Trail' }),
  );
});

test('Log This Hike passes name, id and listed difficulty', async () => {
  const { byId, navigation } = await render();
  act(() => {
    byId('logHike').props.onPress();
  });
  expect(navigation.navigate).toHaveBeenCalledWith('LogHike', {
    trailId: '12345',
    trailName: 'Mesa Trail',
    listedDifficulty: 'Intermediate',
  });
});

test('link opens the full trail page', async () => {
  const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue();
  const { byId } = await render();
  // Braces so act() gets no promise back (openURL returns one)
  act(() => {
    byId('trailLink').props.onPress();
  });
  expect(spy).toHaveBeenCalledWith('https://example.com/trail/12345');
  spy.mockRestore();
});

test('header heart toggles the favorite', async () => {
  const { headerRight } = await render();
  const heart = headerRight();
  await act(async () => heart.props.onPress());
  expect((await getFavorites()).map(f => f.trailId)).toEqual(['12345']);
  // The header re-renders with the new state; press the updated button
  const filledHeart = headerRight();
  await act(async () => filledHeart.props.onPress());
  expect(await getFavorites()).toEqual([]);
});

test('pull to refresh skips the cache', async () => {
  await render();
  const scroll = mounted.root.findAll(n => n.props.refreshControl)[0];
  await act(async () => scroll.props.refreshControl.props.onRefresh());
  expect(getTrail).toHaveBeenLastCalledWith('12345', { force: true });
});

test('error with nothing saved shows Try again', async () => {
  getTrail.mockRejectedValueOnce(new Error('Network error'));
  const { texts, byId } = await render();
  expect(texts()).toContain('Network error');
  await act(async () => byId('retry').props.onPress());
  expect(texts()).toContain('Mesa Trail');
});

test('missing optional fields are hidden', async () => {
  getTrail.mockResolvedValueOnce({
    data: { ...trail, description: '', directions: '', features: '', url: '', thumbnail: null,
      rating: 0, latitude: null, longitude: null },
    savedAt: Date.now(),
  });
  const { texts, byId } = await render();
  expect(texts()).not.toContain('Description');
  expect(texts()).not.toContain('Features');
  expect(texts()).toContain('Not rated');
  expect(byId('trailLink')).toBeUndefined();
});
