import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { getCurrentPosition, requestLocationPermission } from '../src/location';

const originalOS = Platform.OS;
afterEach(() => {
  Platform.OS = originalOS;
  jest.restoreAllMocks();
});

test('getCurrentPosition resolves { lat, lon }', async () => {
  await expect(getCurrentPosition()).resolves.toEqual({ lat: 39.9727, lon: -105.2831 });
});

test('permission denied rejects with denied: true', async () => {
  Geolocation.getCurrentPosition.mockImplementationOnce((ok, fail) =>
    fail({ code: 1, message: 'User denied' }),
  );
  await expect(getCurrentPosition()).rejects.toMatchObject({ denied: true });
});

test('timeout rejects with denied: false', async () => {
  Geolocation.getCurrentPosition.mockImplementationOnce((ok, fail) =>
    fail({ code: 3, message: 'Timeout' }),
  );
  const error = await getCurrentPosition().catch(e => e);
  expect(error.denied).toBe(false);
  expect(error.message).toMatch(/too long/);
});

test('iOS permission uses requestAuthorization', async () => {
  Platform.OS = 'ios';
  await expect(requestLocationPermission()).resolves.toBe(true);
  Geolocation.requestAuthorization.mockImplementationOnce((ok, fail) => fail({ code: 1 }));
  await expect(requestLocationPermission()).resolves.toBe(false);
});

test('Android permission uses PermissionsAndroid', async () => {
  Platform.OS = 'android';
  const spy = jest
    .spyOn(PermissionsAndroid, 'request')
    .mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
  await expect(requestLocationPermission()).resolves.toBe(true);
  expect(spy).toHaveBeenCalledWith(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    expect.any(Object),
  );
  spy.mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);
  await expect(requestLocationPermission()).resolves.toBe(false);
});
