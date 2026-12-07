# HikingTrails 🥾

HikeTrails is my final project for this class. It's a React Native app that finds hiking trails
near you and lets you keep a log of the hikes you've done. The trail info comes from
[TrailAPI](https://rapidapi.com/trailapi/api/trailapi) on RapidAPI.

## Features
- **Onboarding:** the first time you open the app it asks for your name, age, hiking
  experience (Beginner, Intermediate or Advanced) and location access
- **Nearby Trails:** shows trails within 10, 25 or 50 miles of you. Pull down to refresh,
  tap a trail to see more, or double tap it to add it to your favorites
- **Trail Detail:** everything about the trail (description, directions, length, difficulty,
  rating, features, coordinates) plus a link to its full page and a **Log This Hike** button
- **Log Hike:** pick the date, add a photo, give it 1–5 stars, say whether the difficulty
  matched the listing, and write some notes
- **My Hikes:** all your hikes, newest first. Long press one to delete it
- **Profile:** your info (you can edit it) and your stats: total hikes, average rating and
  number of favorite trails

Everything is saved on the phone, so your hikes are still there after you close the app.

## Built with
- React Native and React Navigation (bottom tabs and stack screens)
- AsyncStorage for saving data
- TrailAPI on RapidAPI for trail data
- Libraries for location, the camera/photo library, pickers, the date picker and saving files
- Jest for testing (done with AI)

## How to run it
1. Sign up for TrailAPI on RapidAPI (the free plan works) and get your API key
2. Copy `.env.example` to `.env` and fill in your key:
   ```
   TRAIL_API_KEY=your_key
   TRAIL_API_HOST=trailapi-trailapi.p.rapidapi.com
   ```
3. Install everything:
   ```sh
   npm install
   cd ios && bundle exec pod install && cd ..
   ```
4. Start Metro in one terminal and leave it running:
   ```sh
   npm start -- --reset-cache
   ```
5. In a second terminal, run the app:
   ```sh
   npm run ios -- --simulator "iPhone 17"
   # or, with an Android emulator open:
   npm run android -- --active-arch-only
   ```

The first build takes a while (Android especially). After that, if you only change
JavaScript you can just press **r** in the Metro terminal to reload.

## Setting a location on the simulator
Simulators don't have GPS, so you have to give them a location or the app won't find any
trails. You can get coordinates by right-clicking a spot in Google Maps. For example,
`39.9727, -105.2831` is Boulder, CO.

- **iOS:** click the simulator, then in the menu bar go to **Features → Location → Custom
  Location…**
- **Android:** click **⋯** on the emulator's side toolbar, go to **Location**, pick a spot and
  click **Set Location**

The app holds on to your location for a few minutes, so if the trails don't change, close
the app and open it again.

## Testing
```sh
npm test
npm run lint
```
There are 77 tests covering the API, saving data, and how each screen behaves (like the
form checks, tap vs. double tap, and saving and deleting hikes). Testing was done with AI to ensure
there were no issues throughout.

## Problems I ran into
- **TrailAPI has a request limit.** I save each response for an hour and show the saved
  trails if the API can't be reached
- **The app got stuck loading on iOS.** The location permission request never answered if
  you'd already allowed location, so I changed how the app asks
- **Requests could load forever.** Now a request gives up after 15 seconds and shows a
  **Try again** button
- **Hike photos could disappear.** The camera saves photos to a temporary folder, so the app
  now copies them somewhere permanent when you save a hike

## What I'd add next
- A list of your favorite trails
- Editing a hike after you save it
- A map view of nearby trails
