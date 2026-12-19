# App Store screenshots

App Store Connect needs one iPhone set at **6.9"** (1320 × 2868 or 1290 × 2796). Apple scales
it down for smaller iPhones. iPad is not needed (the app is iPhone-only).

Raw captures live in `docs/app-store/screenshots/`. **Upload the captioned versions in
`docs/app-store/upload/`**, built from them with:

    python3 scripts/make-store-shots.py

Captions and background colors are set in that script. Run it again after re-capturing.

## How to capture

1. Build the Release app and install it on an iPhone Pro Max simulator (6.9").
2. Quit the app, then seed the demo data (made-up places around SF Civic Center). The seed also
   sets light mode and the Gumball theme:
   `python3 scripts/seed-screenshots.py <simulator-udid>`
3. Pin the simulator's location to the same spot and tidy the status bar:
   ```
   xcrun simctl location <udid> set 37.7793,-122.4193
   xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
   ```
4. Open the app and capture each shot with `xcrun simctl io <udid> screenshot <file>.png`.

## The set (in upload order)

| # | Screen | How to get there | Shows |
|---|---|---|---|
| 1 | Spin tab, Quick spin wheel | Launch | Can't decide? Spin for it. |
| 2 | Result sheet | Tap Spin, wait for the stop | The wheel has spoken. |
| 3 | Questions, first step | Tap *Questions*, pick *Date night*, then tap back | Your mood, budget and distance. |
| 4 | Spots tab | Spots tab | All your go-to spots, one wheel. |
| 5 | History tab | History tab | See what you picked, and what you skipped. |
| 6 | Home Screen widget | Long-press the app icon, pick the medium widget size, then drag the icon back from the App Library | Spin from your Home Screen. |
| 7 | Looks screen | Settings tab, tap the Look row | Pick a look you love. |

The current set is light mode in the Gumball theme (the default). Keep the whole set in one mode
and one theme; shot 7 is the place to show the others. The seed leaves the app on the Gumball look, with the free
looks and the pack shelves both visible on the Looks screen.
