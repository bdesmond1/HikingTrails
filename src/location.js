import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

/*
 * Location helpers for finding nearby trails.
 *
 * Simulators have no GPS: set a location in
 *   iOS:     Simulator > Features > Location > Custom Location
 *   Android: emulator ... (Extended controls) > Location
 */

// Standard geolocation error codes
const PERMISSION_DENIED = 1;
const POSITION_UNAVAILABLE = 2;
const TIMEOUT = 3;

// Ask for "while using the app" location access. Resolves true if granted.
// Safe to call again later: if already granted it resolves without a prompt.
export async function requestLocationPermission() {
  if (Platform.OS === 'android') {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: 'Allow location access',
        message: 'HikeTrails uses your location to find trails near you.',
        buttonPositive: 'Allow',
        buttonNegative: 'Not now',
      },
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  return new Promise(resolve =>
    Geolocation.requestAuthorization(
      () => resolve(true),
      () => resolve(false),
    ),
  );
}

/*
 * Resolves { lat, lon }.
 * Rejects with an Error whose `denied` is true when location access is off,
 * so the screen can offer an "Open Settings" button (Linking.openSettings()).
 */
export function getCurrentPosition() {
  return new Promise((resolve, reject) =>
    Geolocation.getCurrentPosition(
      position =>
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        }),
      e => {
        let message = e?.message || 'Could not get your location';
        if (e?.code === PERMISSION_DENIED) {
          message = 'Location access is off. Turn it on in Settings to see nearby trails.';
        } else if (e?.code === POSITION_UNAVAILABLE) {
          message = 'Your location is unavailable right now.';
        } else if (e?.code === TIMEOUT) {
          message = 'Finding your location took too long. Pull down to try again.';
        }
        const error = new Error(message);
        error.denied = e?.code === PERMISSION_DENIED;
        reject(error);
      },
      // City-level accuracy is plenty for a 10+ mile search, and is faster.
      // A position up to 5 minutes old is reused.
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 },
    ),
  );
}
