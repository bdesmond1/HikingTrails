# HikeTrails

A React Native app for finding hiking trails near you and logging the hikes you finish.
Trail data comes from [TrailAPI](https://rapidapi.com/trailapi/api/trailapi) on RapidAPI.

## Screens
- **Onboarding**: shown on first launch. Asks for first name, last name, age and experience
  level (Beginner, Intermediate, Advanced), and asks for location access. Submit is enabled
  once every field is valid
- **Nearby Trails**: trails within 10, 25 or 50 miles of you, showing picture, length,
  difficulty, rating, city and state, with your first name in the top left.
  Pull down to refresh, double tap to favorite, tap to open the trail
- **Trail Detail**: every field TrailAPI has for a trail (description, directions, length,
  difficulty, rating, location, features, coordinates), a link to the full trail page,
  a ♡ button to favorite it, and a **Log This Hike** button
- **Log Hike**: the trail name and listed difficulty are filled in. Add the date, a photo
  (camera or library), your 1–5 star rating, whether the difficulty matched the listing,
  and notes
- **My Hikes**: your logged hikes, newest first, with photo, trail name, date, stars and
  difficulty match. Long press to delete
- **Profile**: your details (editable) and stats: total hikes, average rating, favorite trails

A bottom tab bar switches between Nearby Trails, My Hikes and Profile.

## Data
Everything the user enters is saved on the device with AsyncStorage, so it survives closing
and reopening the app.

| Model | Fields | Code |
|---|---|---|
| User | `userId, firstName, lastName, age, experienceLevel` | `src/storage/user.js` |
| Trail (from TrailAPI) | `trailId, name, description, directions, city, region, country, latitude, longitude, length, difficulty, rating, features, thumbnail, url` | `src/api/trailApi.js` |
| HikeLog | `hikeId, trailId, trailName, hikeDate, photoUri, userRating, listedDifficulty, difficultyMatch, notes` | `src/storage/hikes.js` |
| Favorite | `trailId, name, thumbnail, addedAt` | `src/storage/favorites.js` |

Enums (`src/constants.js`): `ExperienceLevel { Beginner, Intermediate, Advanced }` and
`DifficultyMatch { EasierThanListed, Matched, HarderThanListed }`.

## Project layout
```
App.js                  navigation: onboarding gate, bottom tabs, detail and log-hike screens
src/config.js           API key/host from .env, cache time, request time limit, radius options
src/constants.js        ExperienceLevel and DifficultyMatch enums
src/theme.js            colors, timeAgo()
src/location.js         location permission and current position
src/api/trailApi.js     TrailAPI requests, caching, time limit, Trail mapping
src/storage/            user, hikes, favorites, photos
src/screens/            Onboarding, NearbyTrails, TrailDetail, LogHike, MyHikes, Profile
src/components/         UserForm, TrailRow, StarRating, ConfirmModal
src/utils/              date formatting, HTML-to-text for trail descriptions
__tests__/              Jest tests, one file per screen or module
__mocks__/              Jest stand-ins for native modules (location, pickers, files...)
```

## Setup
1. Subscribe to TrailAPI on RapidAPI (the free plan is enough) and copy your key
2. `cp .env.example .env`, then set `TRAIL_API_KEY=your_key` and
   `TRAIL_API_HOST=trailapi-trailapi.p.rapidapi.com`
3. `npm install`, then `cd ios && bundle exec pod install && cd ..`

After you edit `.env`, restart Metro with `--reset-cache`, or the old value will stick around.

### Run on iOS
Use two terminals in the project folder:
```sh
npm start -- --reset-cache                   # terminal 1: Metro, leave it running
npm run ios -- --simulator "iPhone 17"       # terminal 2: build and open the simulator
```
- **The simulator has no GPS.** Give it a location before opening Nearby Trails:
  see [Setting the device location](#setting-the-device-location)
- **The simulator has no camera.** Use **Library** on the Log Hike screen. To add photos,
  drag an image from Finder onto the simulator window
- To see onboarding again, long press the app icon, choose **Remove App**, and run
  `npm run ios` again
- After JavaScript changes, press **r** in the Metro terminal. After adding a native library,
  run `pod install` and `npm run ios` again

### Run on Android
One-time setup on macOS:
1. `brew install --cask zulu@17 android-studio`
2. Open Android Studio, finish the setup wizard (it installs the SDK to `~/Library/Android/sdk`),
   and create an emulator in **More Actions → Virtual Device Manager**
3. Add to `~/.zshrc`, then open a new terminal (VS Code terminals too):
   ```sh
   export JAVA_HOME=/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools
   ```

Start the emulator, then run `npm run android` with Metro running. The first build downloads
the NDK (about 1 GB) and can sit at `0% CONFIGURING` for several minutes; later builds are faster.
To build only for the running emulator (much faster), use `npm run android -- --active-arch-only`.
Run one Android build at a time: two builds at once break each other's files.

The emulator has no GPS either: see [Setting the device location](#setting-the-device-location).

### Setting the device location
Simulators and emulators don't know where you are, so Nearby Trails shows trails around
whatever location the device is set to. Pick the coordinates you want first: in Google Maps,
right-click a spot and click the coordinates at the top of the menu to copy them
(e.g. `39.9727, -105.2831` is Boulder, CO). The first number is the latitude, the second the
longitude.

**iOS simulator**
- Menu: click the simulator window so the Mac's menu bar says **Simulator**, then choose
  **Features → Location → Custom Location…**, enter the latitude and longitude, and click **OK**
- Or from a terminal (latitude first):
  ```sh
  xcrun simctl location booted set 39.9727,-105.2831
  ```
- **Features → Location → None** (or `xcrun simctl location booted clear`) removes the location,
  which is a quick way to check the "location unavailable" message

**Android emulator**
- Toolbar: click **⋯** (Extended controls) on the emulator's side toolbar, open **Location**,
  search for a place or click on the map, then click **Set Location**
- Or from a terminal. Note the order: **longitude first**, then latitude:
  ```sh
  adb emu geo fix -105.2831 39.9727
  ```

**Then reload the trails.** The app reuses a location it already has for up to 5 minutes, so
pulling down on Nearby Trails right after a change may still show the old area. To see the new
area straight away, close the app completely (swipe it away) and reopen it. Pulling down after
5 minutes also works.

## Tests and linting
```sh
npm test           # Jest: 77 tests across 11 files
npm run lint       # ESLint
npx tsc --noEmit   # type check
```
The tests cover the API layer (caching, rate limits, time limit), storage, location
permission, and each screen's behavior: form validation, tap vs. double tap, saving and
deleting hikes, profile editing, and the onboarding gate in `App.js`.

`npm run lint` passes `--resolve-plugins-relative-to node_modules/@react-native/eslint-config`
because npm installs ESLint's Jest plugin inside that package rather than at the top level.

## How it works
- **Caching and rate limits**: TrailAPI's free plan has a request limit, so every response is
  saved with a timestamp and reused for an hour. Pull down on a list or trail to skip the
  cache and fetch fresh data
- **No endless spinners**: a TrailAPI request that hasn't answered after 15 seconds is
  cancelled. When a request fails (offline, timed out, rate-limited) the app shows the last
  saved copy with a note, or an error with **Try again** if nothing is saved
- **Location**: if location access is off, Nearby Trails explains why and offers
  **Open Settings**. On iOS the app doesn't call `Geolocation.requestAuthorization()` before
  loading trails: it only calls back when the permission *changes*, so it would wait forever
  if access was already granted
- **Photos**: the camera and photo library return files in a temporary folder the phone can
  clear, so saving a hike copies its photo into the app's Documents folder (`hike-photos/`).
  Deleting a hike deletes its photo
