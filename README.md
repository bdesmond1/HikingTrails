# Stock Watcher

A React Native app for looking up stocks, watching tickers, and making paper trades.
It uses the [Alpha Vantage](https://www.alphavantage.co) API.

## Screens
- **Search**: looks up tickers with `SYMBOL_SEARCH`
- **Detail**: shows the current price and daily change (`GLOBAL_QUOTE`) plus a 100-day chart (`TIME_SERIES_DAILY`),
  a stats grid, and a chart signal (see below)
- **Buy** (modal): takes a share count and saves a paper trade
- **My Watchlist**: saved tickers and trades, loaded from AsyncStorage

## Project layout
```
App.js                      navigation (tabs + stack + modal)
src/config.js               API key, base URL, cache times
src/api/alphaVantage.js     every API call goes through the cache + rate-limit handling here
src/storage/portfolio.js    watchlist + trades in AsyncStorage
src/analysis/chartStats.js  stats + trend signal from the daily closes
src/theme.js                colors, formatMoney, timeAgo
src/screens/                Search, Detail, Buy, Watchlist
src/components/             PriceChart, ChartStats, ConfirmModal
__tests__/                  Jest tests (API cache, chart stats, app render)
```

## Stats and chart signal
The Detail screen works these out from the daily closes it already downloads for the
chart, so they cost no extra API calls:

- **Stats**: period change, distance from the period high, high, low, average,
  50-day average, RSI (14-day, Wilder's smoothing) and annualized volatility
- **Chart signal**: each rule adds or subtracts a point, and every point is listed
  on screen with its reason:
  - up or down over the period
  - price above or below its 50-day average
  - 20-day average above or below the 50-day
  - RSI of 70 or more (overbought, −1) or 30 or less (oversold, +1)

  A score of +2 or more shows "Trend looks strong", −2 or less "Trend looks weak",
  anything else "Mixed signals". High volatility (35%+ a year) and a drop of 20%+
  from a peak are shown as warnings but don't change the score.

The signal looks at price only. It knows nothing about earnings, valuation or news.

## Setup
1. Get a free key at https://www.alphavantage.co/support/#api-key
2. `cp .env.example .env`, then set `ALPHA_VANTAGE_API_KEY=your_key` (keep `demo` while developing)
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
A free key allows 25 requests a day and 5 a minute. Every response is saved with a timestamp
and reused for 15 minutes (search results for 24 hours). If Alpha Vantage replies with a
rate-limit message, the app shows the last saved copy. Pull down on a stock page to skip
the cache and fetch fresh data (this uses API calls).
