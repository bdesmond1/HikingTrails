import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';
import NearbyTrailsScreen from '../src/screens/NearbyTrailsScreen';
import { getNearbyTrails } from '../src/api/trailApi';
import { ensureLocationPermission, getCurrentPosition } from '../src/location';
import { saveUser } from '../src/storage/user';
import { getFavorites } from '../src/storage/favorites';
import { formatLength, formatRating } from '../src/components/TrailRow';

jest.mock('../src/api/trailApi', () => ({ getNearbyTrails: jest.fn() }));
jest.mock('../src/location', () => ({
  ensureLocationPermission: jest.fn(() => Promise.resolve(true)),
  getCurrentPosition: jest.fn(() => Promise.resolve({ lat: 39.97, lon: -105.28 })),
}));
// Run focus effects like a normal effect (no NavigationContainer in tests)
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: cb => require('react').useEffect(cb, [cb]),
}));

const { act } = ReactTestRenderer;

const trail = (id, name) => ({
  trailId: id, name, length: 3, difficulty: 'Easy', rating: 4, city: 'Boulder',
  region: 'Colorado', thumbnail: null,
});
const apiResult = data => ({ data, savedAt: Date.now(), fromCache: false, stale: false });

let mounted = null;

const render = async () => {
  const navigation = { navigate: jest.fn(), setOptions: jest.fn() };
  let tree;
  await act(async () => {
    tree = ReactTestRenderer.create(<NearbyTrailsScreen navigation={navigation} />);
  });
  mounted = tree;
  const byId = id => tree.root.findAll(n => n.props.testID === id)[0];
  const texts = () =>
    tree.root.findAll(n => n.type === 'Text' || typeof n.props.children === 'string')
      .flatMap(n => [].concat(n.props.children))
      .filter(c => typeof c === 'string' || typeof c === 'number')
      .join(' ');
  return { tree, navigation, byId, texts };
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  getNearbyTrails.mockResolvedValue(apiResult([trail('1', 'Mesa Trail'), trail('2', 'Royal Arch')]));
});
afterEach(() => {
  // Unmount so the list's background timers stop before the next test
  if (mounted) act(() => mounted.unmount());
  mounted = null;
  jest.useRealTimers();
});

test('formatters', () => {
  expect(formatLength(6.5)).toBe('6.5 mi');
  expect(formatLength(3)).toBe('3 mi');
  expect(formatLength(null)).toBe('');
  expect(formatRating(4.5)).toBe('★ 4.5');
  expect(formatRating(0)).toBe('');
});

test('loads trails for the default 25 mile radius', async () => {
  const { byId } = await render();
  expect(getNearbyTrails).toHaveBeenCalledWith(39.97, -105.28, 25, { force: false });
  expect(byId('trail-1')).toBeDefined();
  expect(byId('trail-2')).toBeDefined();
});

test('shows the first name in the header', async () => {
  await saveUser({ firstName: 'Sam', lastName: 'R', age: '30', experienceLevel: 'Beginner' });
  const { navigation } = await render();
  const lastOptions = navigation.setOptions.mock.calls.at(-1)[0];
  let header;
  act(() => {
    header = ReactTestRenderer.create(lastOptions.headerLeft());
  });
  expect(header.toJSON().children.join('')).toBe('Hi, Sam');
});

test('changing the radius reloads with the new radius', async () => {
  const { byId } = await render();
  await act(async () => byId('radius-50').props.onPress());
  expect(getNearbyTrails).toHaveBeenLastCalledWith(39.97, -105.28, 50, { force: false });
});

test('pull to refresh skips the cache', async () => {
  const { tree } = await render();
  const list = tree.root.findAll(n => n.props.onRefresh)[0];
  await act(async () => list.props.onRefresh());
  expect(getNearbyTrails).toHaveBeenLastCalledWith(39.97, -105.28, 25, { force: true });
});

test('single tap opens the trail after the double-tap window', async () => {
  const { byId, navigation } = await render();
  jest.useFakeTimers();
  act(() => byId('trail-1').props.onPress());
  expect(navigation.navigate).not.toHaveBeenCalled();
  act(() => jest.advanceTimersByTime(300));
  expect(navigation.navigate).toHaveBeenCalledWith('TrailDetail', { trailId: '1' });
});

test('double tap favorites the trail and does not navigate', async () => {
  const { byId, navigation } = await render();
  jest.useFakeTimers();
  act(() => byId('trail-1').props.onPress());
  await act(async () => byId('trail-1').props.onPress());
  act(() => jest.advanceTimersByTime(1000));
  expect(navigation.navigate).not.toHaveBeenCalled();
  jest.useRealTimers();
  expect((await getFavorites()).map(f => f.trailId)).toEqual(['1']);
});

test('taps on two different trails are two single taps', async () => {
  const { byId, navigation } = await render();
  jest.useFakeTimers();
  act(() => byId('trail-1').props.onPress());
  act(() => byId('trail-2').props.onPress());
  act(() => jest.advanceTimersByTime(300));
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).toHaveBeenCalledWith('TrailDetail', { trailId: '2' });
});

test('location denied shows Open Settings', async () => {
  ensureLocationPermission.mockResolvedValueOnce(false);
  const spy = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  const { byId, texts } = await render();
  expect(getNearbyTrails).not.toHaveBeenCalled();
  expect(texts()).toContain('Location access is off');
  const button = byId('openSettings');
  await act(async () => button.props.onPress());
  expect(spy).toHaveBeenCalled();
});

test('denied reported by getCurrentPosition (iOS) also shows Open Settings', async () => {
  const denied = Object.assign(new Error('Location access is off.'), { denied: true });
  getCurrentPosition.mockRejectedValueOnce(denied);
  const { byId } = await render();
  expect(getNearbyTrails).not.toHaveBeenCalled();
  expect(byId('openSettings')).toBeDefined();
});

test('API error shows the message and a Try again button', async () => {
  getNearbyTrails.mockRejectedValueOnce(new Error('Rate limit reached, try again later'));
  const { byId, texts } = await render();
  expect(texts()).toContain('Rate limit reached');
  expect(byId('retry')).toBeDefined();
  expect(byId('openSettings')).toBeUndefined();
});

test('no trails suggests a bigger radius', async () => {
  getNearbyTrails.mockResolvedValue(apiResult([]));
  const { texts } = await render();
  expect(texts()).toContain('No trails found within');
  expect(texts()).toContain('Search');
});
