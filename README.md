# Nomwheel

Spin a wheel to decide where we're eating. Full scope: [docs/PRODUCT_SPEC.md](docs/PRODUCT_SPEC.md).

## Run it

Requires Node 22+ (`nvm use`) and Xcode.

```bash
npm install
npx expo run:ios        # first time, or after adding native modules (builds the dev client)
npx expo start          # day to day, once the dev client is installed
```

Checks: `npm run typecheck`, `npm run lint` and `npx expo-doctor`.

If `pod install` fails with a Unicode normalization error, run it with `LANG=en_US.UTF-8`.

## Layout

```
src/app/          routes (expo-router): (tabs)/ Spin · Spots · History · Settings; modals: spot/ (search = Apple
                  Maps search, new, [id]), result,
                  questionnaire, category (She Picks), preset/, history/, siri (Siri & widget tips); presets list;
                  onboarding (first run); +native-intent.tsx turns nomwheel://spin links into a spin
src/components/   shared UI (ui.tsx primitives, Wheel, Logo, Icon, SpotForm, SpotRow, Screen, ModeBar,
                  AnswerFields)
src/domain/       types, catalog (cuisines, modes, starter spots), wheel.ts (odds, spin math, session rules),
                  filters.ts (questionnaire, presets, She Picks, loosening, nearby plan), history.ts (learning,
                  stats), geo.ts (distances, units), nearby.ts (choosing new places for the wheel), launch.ts
                  (widget/Siri spin requests, widget payload)
src/lib/          haptics + sound effects (both respect Settings), places.ts (place search provider),
                  nearby.ts (fetches ✨ places for tonight's wheel), actions.ts (directions/call/website/order),
                  launch.ts (Siri/widget spins, keeps widget + Siri presets in sync)
src/stores/       Zustand stores: spots, settings, presets, history, last location persisted on device;
                  tonight's wheel session (criteria, hand-picks, rejections, ✨ places) in memory
modules/          local Expo modules (Swift): nomwheel-maps (Apple MapKit search), nomwheel-shared (App Group data
                  for the widget/Siri, widget reloads, Siri spin events). Adding or changing native files here
                  needs `npx expo prebuild --platform ios` (or pod install)
targets/widget/   WidgetKit extension (SwiftUI), wired in by @bacons/apple-targets at prebuild
plugins/          withAppIntents.js copies plugins/ios/NomwheelIntents.swift (Siri: SpinIntent, App Shortcuts,
                  preset entity) into the app target at prebuild
scripts/          make-icons.py (logo → app icons incl. iOS dark/tinted), make-sounds.py (tick/land SFX),
                  check-listing.py (App Store text limits), seed-screenshots.py (demo data in a simulator)
docs/app-store/   listing copy, privacy policy, screenshot plan + captured screenshots
src/theme/        light/dark palettes, useTheme(), makeStyles((colors) => …)
```

## Gotchas
- Import icons from `@/components/Icon`, not `@expo/vector-icons/Ionicons`. The stock set makes expo-font 58 load the font at runtime, which crashes iOS on launch. Ours uses the copy bundled at build time.
- Zustand selectors must not return new arrays or objects (`s.spots.filter(...)`): that re-renders forever. Select the slice and derive it with `useMemo`.

## Placeholders to fill in later
- Owner: **Ojo Studio, LLC** (same Apple developer team as Ojo). Bundle id / package `com.ojostudio.nomwheel`,
  Team ID `37L8H5D9PQ`, App Group `group.com.ojostudio.nomwheel`, all in `app.json`. Register the App ID (with
  the App Groups capability), the widget's App ID `com.ojostudio.nomwheel.widget` and the group in the developer
  portal before the first device or TestFlight build. Native code derives the group from the bundle id
  (`group.<bundle id>`), so keep that pattern if it ever changes
- `PLACES_API_KEY` for Android (milestone 4)
- App Store: copyright name, support URL, privacy policy URL (host `docs/app-store/privacy-policy.md`) and
  contact email, all marked *[placeholder]* in `docs/app-store/`
