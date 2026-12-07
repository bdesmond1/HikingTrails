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

async function requestAndroidPermission() {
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

/*
 * Shows the "Allow location?" prompt (Onboarding). Resolves true if granted.
 *
 * iOS: we don't use Geolocation.requestAuthorization(). It only calls back
 * when the permission status *changes*, so calling it when access was already
 * granted (or already denied) never resolves and the app waits forever.
 * Instead we ask for a position: that shows the prompt if needed, fails right
 * away if access is denied, and always ends (it has a timeout). Any failure
 * other than "denied" (e.g. a simulator with no location set) still means
 * access was granted.
 */
export async function requestLocationPermission() {
  if (Platform.OS === 'android') {
    return requestAndroidPermission();
  }
  return new Promise(resolve =>
    Geolocation.getCurrentPosition(
      () => resolve(true),
      e => resolve(e?.code !== PERMISSION_DENIED),
      // Long timeout: the user may take a while to answer the prompt
      { enableHighAccuracy: false, timeout: 60000, maximumAge: 5 * 60 * 1000 },
    ),
  );
}

/*
 * Before loading nearby trails. Resolves true if we may ask for a position.
 * Android: asks (no prompt if already granted).
 * iOS: nothing to do; getCurrentPosition() asks if needed and rejects with
 * `denied` if access is off, so this can never hang.
 */
export async function ensureLocationPermission() {
  if (Platform.OS === 'android') {
    return requestAndroidPermission();
  }
  return true;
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
