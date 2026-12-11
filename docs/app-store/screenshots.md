# App Store screenshots

App Store Connect needs one iPhone set at **6.9"** (1320 × 2868 or 1290 × 2796). Apple scales
it down for smaller iPhones. iPad is not needed (the app is iPhone-only).

Raw captures live in `docs/app-store/screenshots/`. They are the plain app screens; captions
(below) can be added on top in any design tool, or uploaded as-is.

## How to capture

1. Build the Release app and install it on an iPhone Pro Max simulator (6.9").
2. Quit the app, then seed the demo data (made-up places around SF Civic Center):
   `python3 scripts/seed-screenshots.py <simulator-udid>`
3. Pin the simulator's location to the same spot and tidy the status bar:
   ```
   xcrun simctl location <udid> set 37.7793,-122.4193
   xcrun simctl status_bar <udid> override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3
   ```
4. Open the app and capture each shot with `xcrun simctl io <udid> screenshot <file>.png`.

## The set (in upload order)

| # | Screen | How to get there | Caption idea |
|---|---|---|---|
| 1 | Spin tab, Quick spin wheel | Launch | Can't decide? Spin for it. |
| 2 | Result sheet | Tap Spin, wait for the stop | The wheel has spoken. |
| 3 | Spin tab, Questions mode | Tap *Questions* in the mode bar | Your mood, budget and distance. |
| 4 | Spots tab | Spots tab | All your go-to spots, one wheel. |
| 5 | History tab | History tab | See what you picked, and what you skipped. |
| 6 | Home Screen widget | Add the medium widget | Spin from your Home Screen. |

Dark mode makes the wheel colors pop; light mode reads better on the store page's white background.
Pick one and keep the whole set in it.
