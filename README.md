# HikeTrails

A React Native app for finding hiking trails near you and logging the hikes you finish.
Trail data comes from [TrailAPI](https://rapidapi.com/trailapi/api/trailapi) on RapidAPI.

## Screens
- **Onboarding**: shown on first launch. Asks for first name, last name, age and experience
  level (Beginner, Intermediate, Advanced), and asks for location access
- **Nearby Trails**: trails within 10, 25 or 50 miles of you, showing picture, length,
  difficulty, rating, city and state. Pull down to refresh, double tap to favorite,
  tap to open the trail
- **Trail Detail**: every field TrailAPI has for a trail, a link to the full trail page,
  and a **Log This Hike** button
- **Log Hike**: date, a camera photo, your 1–5 star rating, whether the difficulty matched
  the listing, and notes
- **My Hikes**: your logged hikes, newest first, saved on the device. Long press to delete
- **Profile**: your details (editable) and stats: total hikes, average rating, favorite trails

A bottom tab bar switches between Nearby Trails, My Hikes and Profile.

## Setup
1. Subscribe to TrailAPI on RapidAPI and copy your key
2. `cp .env.example .env`, then set `TRAIL_API_KEY=your_key` and
   `TRAIL_API_HOST=trailapi-trailapi.p.rapidapi.com`
3. `npm install`, then `cd ios && bundle exec pod install && cd ..`
4. `npm start -- --reset-cache`, then `npm run ios` or `npm run android`

Run the tests with `npm test` and the linter with `npm run lint`.

After you edit `.env`, restart Metro with `--reset-cache`, or the old value will stick around.

### Android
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


## Rate limits
TrailAPI's free RapidAPI plan has a request limit, so every response is saved with a timestamp
and reused for an hour. If the API is unreachable or rate-limited, the app shows the last
saved copy. Pull down on a list or trail to skip the cache and fetch fresh data.
