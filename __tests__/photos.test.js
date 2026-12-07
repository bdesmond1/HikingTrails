import AsyncStorage from '@react-native-async-storage/async-storage';
import { copyFile, mkdir, unlink, __files } from '@dr.pogodin/react-native-fs';
import { savePhoto, photoUriFor, deletePhoto } from '../src/storage/photos';
import { addHike, deleteHike } from '../src/storage/hikes';

beforeEach(async () => {
  await AsyncStorage.clear();
  __files.clear();
  jest.clearAllMocks();
});

test('savePhoto copies into Documents/hike-photos and returns a relative path', async () => {
  const stored = await savePhoto('file:///tmp/ImagePicker/ABC.JPG');
  expect(stored).toMatch(/^hike-photos\/.+\.jpg$/);
  expect(mkdir).toHaveBeenCalledWith('/app/Documents/hike-photos');
  expect(copyFile).toHaveBeenCalledWith(
    'file:///tmp/ImagePicker/ABC.JPG',
    `/app/Documents/${stored}`,
  );
});

test('savePhoto keeps the extension and defaults to .jpg', async () => {
  expect(await savePhoto('file:///tmp/a.heic')).toMatch(/\.heic$/);
  expect(await savePhoto('content://media/external/images/123')).toMatch(/\.jpg$/);
});

test('savePhoto with no photo returns null and copies nothing', async () => {
  expect(await savePhoto(null)).toBeNull();
  expect(copyFile).not.toHaveBeenCalled();
});

test('if the copy fails the original URI is kept so the hike still saves', async () => {
  copyFile.mockRejectedValueOnce(new Error('disk full'));
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  expect(await savePhoto('file:///tmp/a.jpg')).toBe('file:///tmp/a.jpg');
  log.mockRestore();
});

test('photoUriFor resolves relative paths and leaves full URIs alone', () => {
  expect(photoUriFor('hike-photos/x.jpg')).toBe('file:///app/Documents/hike-photos/x.jpg');
  expect(photoUriFor('file:///tmp/a.jpg')).toBe('file:///tmp/a.jpg');
  expect(photoUriFor('/var/tmp/a.jpg')).toBe('file:///var/tmp/a.jpg');
  expect(photoUriFor(null)).toBeNull();
});

test('deletePhoto removes our copies only', async () => {
  const stored = await savePhoto('file:///tmp/a.jpg');
  await deletePhoto(stored);
  expect(unlink).toHaveBeenCalledWith(`/app/Documents/${stored}`);

  unlink.mockClear();
  await deletePhoto('file:///tmp/someone-elses.jpg');
  await deletePhoto('hike-photos/missing.jpg');
  await deletePhoto(null);
  expect(unlink).not.toHaveBeenCalled();
});

test('adding then deleting a hike copies then removes its photo', async () => {
  const hike = await addHike({
    trailName: 'Mesa',
    hikeDate: '2026-11-01T12:00:00.000Z',
    photoUri: 'file:///tmp/a.jpg',
  });
  const path = `/app/Documents/${hike.photoUri}`;
  expect(__files.has(path)).toBe(true);

  await deleteHike(hike.hikeId);
  expect(__files.has(path)).toBe(false);
});
