import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MyHikesScreen from '../src/screens/MyHikesScreen';
import { addHike, getHikes } from '../src/storage/hikes';

jest.mock('@react-navigation/native', () => ({
  useFocusEffect: cb => require('react').useEffect(cb, [cb]),
}));

const { act } = ReactTestRenderer;

const hike = (trailName, hikeDate, extra = {}) => ({
  trailId: '1',
  trailName,
  hikeDate,
  photoUri: null,
  userRating: 4,
  listedDifficulty: 'Easy',
  difficultyMatch: 'Matched',
  notes: '',
  ...extra,
});

let mounted = null;
const render = async () => {
  const navigation = { navigate: jest.fn() };
  await act(async () => {
    mounted = ReactTestRenderer.create(<MyHikesScreen navigation={navigation} />);
  });
  const byId = id => mounted.root.findAll(n => n.props.testID === id)[0];
  const rows = () =>
    mounted.root.findAll(n => /^hike-/.test(n.props.testID || '') && n.props.onLongPress);
  const texts = () =>
    mounted.root
      .findAll(n => n.type === 'Text')
      .flatMap(n => [].concat(n.props.children))
      .filter(c => typeof c === 'string')
      .join(' | ');
  const modal = () => mounted.root.findAll(n => n.props.confirmLabel === 'Delete')[0];
  return { navigation, byId, rows, texts, modal };
};

beforeEach(() => AsyncStorage.clear());
afterEach(() => {
  if (mounted) act(() => mounted.unmount());
  mounted = null;
});

test('empty state offers to find a trail', async () => {
  const { texts, byId, navigation } = await render();
  expect(texts()).toContain('No hikes logged yet');
  act(() => {
    byId('findTrail').props.onPress();
  });
  expect(navigation.navigate).toHaveBeenCalledWith('NearbyTrails');
});

test('lists hikes newest first with name, date, rating and difficulty match', async () => {
  await addHike(hike('Older Trail', '2026-05-01T12:00:00.000Z'));
  await addHike(hike('Newer Trail', '2026-11-01T12:00:00.000Z', {
    difficultyMatch: 'HarderThanListed',
    photoUri: 'file:///p.jpg',
    notes: 'Steep!',
  }));
  const { rows, texts } = await render();

  const order = rows().map(
    r => r.findAll(n => n.props.testID === 'hikeName')[0].props.children,
  );
  expect(order).toEqual(['Newer Trail', 'Older Trail']);

  const all = texts();
  expect(all).toContain('Harder Than Listed');
  expect(all).toContain('Matched');
  expect(all).toContain('Steep!');
  expect(all).toContain('2 hikes');
  expect(all).toMatch(/Nov 1, 2026|1 Nov 2026/);
  const images = mounted.root.findAll(n => n.type === 'Image');
  // The photo is shown from its permanent copy in Documents
  expect(images).toHaveLength(1);
  expect(images[0].props.source.uri).toMatch(/^file:\/\/\/app\/Documents\/hike-photos\/.+\.jpg$/);
});

test('long press asks to delete; Delete removes the hike', async () => {
  await addHike(hike('Keep Me', '2026-05-01T12:00:00.000Z'));
  const gone = await addHike(hike('Delete Me', '2026-11-01T12:00:00.000Z'));
  const { rows, modal } = await render();
  expect(modal().props.visible).toBe(false);

  act(() => {
    rows()[0].props.onLongPress();
  });
  expect(modal().props.visible).toBe(true);
  expect(modal().props.message).toContain('Delete Me');

  await act(async () => {
    await modal().props.onConfirm();
  });
  expect(modal().props.visible).toBe(false);
  expect(rows()).toHaveLength(1);
  expect((await getHikes()).map(h => h.hikeId)).not.toContain(gone.hikeId);
});

test('Cancel keeps the hike', async () => {
  await addHike(hike('Stay', '2026-05-01T12:00:00.000Z'));
  const { rows, modal } = await render();
  act(() => {
    rows()[0].props.onLongPress();
  });
  act(() => {
    modal().props.onCancel();
  });
  expect(modal().props.visible).toBe(false);
  expect(await getHikes()).toHaveLength(1);
});
