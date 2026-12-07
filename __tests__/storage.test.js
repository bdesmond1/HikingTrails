import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUser, saveUser } from '../src/storage/user';
import { getHikes, addHike, deleteHike } from '../src/storage/hikes';
import { getFavorites, isFavorite, toggleFavorite } from '../src/storage/favorites';

beforeEach(() => AsyncStorage.clear());

test('user is null before onboarding, keeps its id on edit', async () => {
  expect(await getUser()).toBeNull();
  const first = await saveUser({
    firstName: ' Sam ', lastName: 'Lee', age: '30', experienceLevel: 'Beginner',
  });
  expect(first).toMatchObject({ firstName: 'Sam', age: 30 });
  const edited = await saveUser({ ...first, experienceLevel: 'Advanced' });
  expect(edited.userId).toBe(first.userId);
  expect((await getUser()).experienceLevel).toBe('Advanced');
});

test('hikes are sorted by hike date, newest first, and can be deleted', async () => {
  const older = await addHike({ trailName: 'A', hikeDate: '2026-05-01T12:00:00.000Z' });
  await addHike({ trailName: 'B', hikeDate: '2026-11-01T12:00:00.000Z' });
  await addHike({ trailName: 'C', hikeDate: '2026-08-01T12:00:00.000Z' });
  expect((await getHikes()).map(h => h.trailName)).toEqual(['B', 'C', 'A']);

  await deleteHike(older.hikeId);
  expect((await getHikes()).map(h => h.trailName)).toEqual(['B', 'C']);
});

test('toggleFavorite adds then removes', async () => {
  const trail = { trailId: '1', name: 'Mesa', thumbnail: null };
  expect((await toggleFavorite(trail)).isFavorite).toBe(true);
  expect(await isFavorite('1')).toBe(true);
  expect((await toggleFavorite(trail)).isFavorite).toBe(false);
  expect(await getFavorites()).toEqual([]);
});
