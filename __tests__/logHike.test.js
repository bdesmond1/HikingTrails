import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { copyFile } from '@dr.pogodin/react-native-fs';
import LogHikeScreen from '../src/screens/LogHikeScreen';
import StarRating from '../src/components/StarRating';
import { formatHikeDate } from '../src/utils/date';
import { getHikes } from '../src/storage/hikes';

const { act } = ReactTestRenderer;

const params = { trailId: '12345', trailName: 'Mesa Trail', listedDifficulty: 'Intermediate' };

let mounted = null;
const render = async () => {
  const navigation = { navigate: jest.fn(), goBack: jest.fn(), setOptions: jest.fn() };
  await act(async () => {
    mounted = ReactTestRenderer.create(
      <LogHikeScreen navigation={navigation} route={{ params }} />,
    );
  });
  const byId = id => mounted.root.findAll(n => n.props.testID === id)[0];
  const texts = () =>
    mounted.root
      .findAll(n => n.type === 'Text')
      .flatMap(n => [].concat(n.props.children))
      .filter(c => typeof c === 'string')
      .join(' | ');
  // Call outside act() and without returning a promise into a sync act
  const press = async id => {
    await act(async () => {
      await byId(id).props.onPress();
    });
  };
  return { navigation, byId, texts, press };
};

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
});
afterEach(() => {
  if (mounted) act(() => mounted.unmount());
  mounted = null;
});

test('shows the trail name and listed difficulty from Trail Detail', async () => {
  const { texts } = await render();
  expect(texts()).toContain('Mesa Trail');
  expect(texts()).toContain('Intermediate');
});

test('Save is disabled until a rating and difficulty match are chosen', async () => {
  const { byId, press, texts } = await render();
  expect(byId('save').props.disabled).toBe(true);
  expect(texts()).toContain('a star rating and how the difficulty compared');

  await press('star-4');
  expect(byId('save').props.disabled).toBe(true);

  await act(async () => byId('difficultyMatch').props.onValueChange('HarderThanListed'));
  expect(byId('save').props.disabled).toBe(false);
});

test('saving stores the HikeLog and goes to My Hikes', async () => {
  const { byId, press, navigation } = await render();
  const date = new Date('2026-11-20T15:00:00.000Z');
  await act(async () => byId('hikeDate').props.onValueChange({ type: 'set' }, date));
  await press('takePhoto');
  await press('star-5');
  await act(async () => byId('difficultyMatch').props.onValueChange('Matched'));
  await act(async () => byId('notes').props.onChangeText('  Windy at the top.  '));
  await press('save');

  const [hike] = await getHikes();
  expect(hike).toMatchObject({
    trailId: '12345',
    trailName: 'Mesa Trail',
    hikeDate: '2026-11-20T15:00:00.000Z',
    // copied out of the temporary folder into Documents/hike-photos
    photoUri: expect.stringMatching(/^hike-photos\/.+\.jpg$/),
    userRating: 5,
    listedDifficulty: 'Intermediate',
    difficultyMatch: 'Matched',
    notes: 'Windy at the top.',
  });
  expect(hike.hikeId).toBeTruthy();
  expect(copyFile).toHaveBeenCalledWith('file:///camera.jpg', `/app/Documents/${hike.photoUri}`);
  expect(navigation.navigate).toHaveBeenCalledWith('Tabs', { screen: 'MyHikes' });
});

test('date picker uses onValueChange, not the deprecated onChange', async () => {
  const { byId } = await render();
  const picker = byId('hikeDate');
  // onChange is deprecated in datetimepicker 9.x and logs a warning
  expect(picker.props.onChange).toBeUndefined();
  const before = picker.props.value;
  // No date (nothing picked) keeps the current date
  await act(async () => picker.props.onValueChange({ type: 'set' }, undefined));
  expect(byId('hikeDate').props.value).toBe(before);
});

test('Android date dialog uses onValueChange', async () => {
  const { Platform } = require('react-native');
  const { DateTimePickerAndroid } = require('@react-native-community/datetimepicker');
  const originalOS = Platform.OS;
  Platform.OS = 'android';
  try {
    const { byId } = await render();
    act(() => {
      byId('hikeDate').props.onPress();
    });
    const options = DateTimePickerAndroid.open.mock.calls[0][0];
    expect(options.onChange).toBeUndefined();
    const picked = new Date('2026-10-10T12:00:00.000Z');
    await act(async () => options.onValueChange({ type: 'set' }, picked));
    expect(DateTimePickerAndroid.open).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'date', value: expect.any(Date) }),
    );
    // The button now shows the picked date
    const label = byId('hikeDate').findAll(n => n.type === 'Text')[0].props.children;
    expect(label).toBe(formatHikeDate(picked));
  } finally {
    Platform.OS = originalOS;
  }
});

test('photo: library, remove, and cancel', async () => {
  const { byId, press } = await render();
  await press('choosePhoto');
  expect(launchImageLibrary).toHaveBeenCalled();
  expect(byId('photoPreview').props.source).toEqual({ uri: 'file:///library.jpg' });

  await press('removePhoto');
  expect(byId('photoPreview')).toBeUndefined();

  launchCamera.mockResolvedValueOnce({ didCancel: true });
  await press('takePhoto');
  expect(byId('photoPreview')).toBeUndefined();
});

test('no camera (simulator) shows a helpful message', async () => {
  launchCamera.mockResolvedValueOnce({ errorCode: 'camera_unavailable' });
  const { press, texts } = await render();
  await press('takePhoto');
  expect(texts()).toContain('No camera on this device');
});

test('Cancel in the header goes back', async () => {
  const { navigation } = await render();
  const options = navigation.setOptions.mock.calls.at(-1)[0];
  let header;
  act(() => {
    header = ReactTestRenderer.create(options.headerLeft());
  });
  act(() => {
    header.root.findAll(n => n.props.testID === 'cancel')[0].props.onPress();
  });
  expect(navigation.goBack).toHaveBeenCalled();
});

test('StarRating read-only has no buttons', () => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(<StarRating value={3} />);
  });
  expect(tree.root.findAll(n => n.props.onPress)).toHaveLength(0);
  const stars = tree.root.findAll(n => n.type === 'Text').map(n => n.props.children);
  expect(stars.join('')).toBe('★★★☆☆');
});
