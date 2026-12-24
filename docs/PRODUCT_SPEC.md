# Nomwheel — Product Spec (v1)

> "Where are we eating?" — answered by a wheel, so nobody has to.

**Status:** v1 feature-complete, ship prep done (M1–M6) · **Last updated:** 2026-12-11

---

## 1. Decisions log

| # | Decision | Choice |
|---|---|---|
| D1 | Name | **Nomwheel** (web check Dec 10 2026: no app/product found; App Store, USPTO, domain still to verify manually) |
| D2 | Audience | Built for the two of us; structured so it can be published later |
| D3 | Devices | One phone only, no accounts, no sync, all data on device |
| D4 | Platform / stack | Expo (React Native, TypeScript) + small native Swift targets for Widget & Siri. iOS first; Android later from same codebase |
| D5 | Budget | As close to $0 as possible. Free APIs only (Apple MapKit). Paid keys → placeholders |
| D6 | Quality bar | Polished, shippable app |
| D7 | Slices | Equal size to start; app learns slowly over time |
| D8 | Rejection | Rejected slice shrinks for tonight **and** that spot's long-term odds drop slightly (learning) |
| D9 | Reject limit | Unlimited, **until every option has been touched** → next spin is the **Final Spin** (cannot be rejected) |
| D10 | Spin feel | Sound + haptics + slow, dramatic stop |
| D11 | Questionnaire | 6-question pre-spin flow (below); may consolidate later |

---

## 2. Core concepts

### Spot
Anything that can be a slice:
- **Place**: a real restaurant (from map search or entered by hand)
- **Cuisine**: e.g. "Thai", "Tacos" (handy in a new city, or when resolving to a place nearby)
- **Home**: "Cook pasta", "Leftovers", "Frozen pizza"

### Wheel
The set of slices for one decision. It's built from a source (favorites, nearby, mix), filtered by the questionnaire or a preset, and the user can switch individual slices on or off before spinning.

### Session
One "where are we eating" decision: the wheel, its spins, the rejections, and the final pick.

---

## 3. Features (v1)

### 3.1 Spots library
- List of saved spots, with search, filter by tag/cuisine, and sort (A–Z, recent, most picked)
- **Add via map search**: Apple MapKit (`MKLocalSearch` + autocomplete). Fills in name, address, coordinates, phone, website and category
- **Add manually**: name + optional fields (for home options, or places MapKit misses)
- Edit, delete, mark as favorite
- Fields: name, type (place/cuisine/home), cuisines (tags), price ($–$$$$), modes (dine-in/takeout/delivery), address + lat/lng, phone, website, notes ("get the spicy rigatoni"), favorite
- Stats (automatic): times picked, times rejected, last picked, learned weight

### 3.2 Pre-spin questionnaire (each question skippable, ~10 seconds)
1. **Vibe?** Date night · Lazy Sunday · Cheap & quick · Celebrate · No preference
2. **How are we eating?** Dine-in · Takeout · Delivery · Cook at home
3. **Budget?** $ · $$ · $$$ · Whatever
4. **How far?** Walkable (~1 km) · Short drive (~8 km) · Worth the trip (any)
5. **Craving?** Include cuisines and/or rule some out ("not pizza again")
6. **Where from?** Our favorites · New places nearby · Mix

If the filters leave fewer than 2 slices, the app offers to loosen a filter or pull in nearby places.

### 3.3 Mood presets
One tap fills in questions 1–4 (editable before spinning). Built-in presets:
- **Date night**: dine-in, $$–$$$, short drive
- **Lazy Sunday**: takeout/delivery or home, any price, walkable/short
- **Cheap & quick**: $, takeout, walkable/short
- **Celebrate**: dine-in, $$$+, worth the trip

Users can edit presets or create their own.

### 3.4 Spin modes
- **Quick Spin**: all favorites, no questions
- **Questionnaire Spin**: questionnaire → filtered wheel
- **Preset Spin**: one tap, using a preset
- **She Picks, Wheel Picks**: she picks one or more categories (cuisine grid), and the wheel holds only spots in those categories. A picked cuisine with nothing saved, or a wheel with fewer than 2 saved spots, is filled in from nearby places
- **Surprise Me** toggle: adds 1–2 nearby never-visited places (MapKit, matching current filters) as marked ✨ slices
- **Hand-pick**: before spinning, see the slice list and switch any slice off or on

### 3.5 The wheel
- **Fairness:** the winner is picked first by weighted random (probability = slice size), then the animation is planned to land on it. The visual result always matches the real odds
- **Feel:** 5–7 s spin with a long ease-out stop. A tick sound and light haptic as each slice boundary passes the pointer, slowing down with the wheel. A heavy haptic and sound when it lands
- **Grab, flick or tap to spin.** The wheel follows your finger around its center (either way). Letting go fast spins it from your finger's speed and direction; a harder flick goes more turns and takes longer to stop. A slow release only coasts a little and doesn't count ("Give it a real flick"). A tap spins at a standard speed. The winner is still chosen fairly before the wheel moves; the slowdown is tuned to stop on it, so the flick changes the ride, never the odds (`planSpin` in `src/domain/wheel.ts`)
- **Wheel physics:** slice edges flick the pointer aside and it springs back; at the stop the wheel overshoots slightly and rocks back (always inside the winning slice); tick sound and haptics weaken as the wheel slows. A spinning wheel can't be grabbed; a coasting one stops in your hand. Reduce Motion: short plain spin, no pointer bounce or rock
- Slice labels with an emoji/cuisine icon; colors from the theme palette
- Respects Reduce Motion (short spin, same result logic)

### 3.6 Rejection rules (D8 + D9)
- **Reject** on the result → that slice shrinks to **50%** of its current size for this session (visual minimum 15% of an equal slice so it stays visible), and the remaining slices grow to fill the space. It can still win
- **Long-term learning:** each rejection multiplies the spot's learned weight by **0.9**. Each accepted visit nudges it back up by **+0.05**. Weight is kept between **0.4 and 1.5**
- New spots start at weight **1.0**, so slices are effectively equal at first (D7)
- **Touched** = a slice that has won a spin at least once this session (and was rejected)
- **Final Spin:** once every slice on the wheel has been touched, the next spin is announced ("Final spin — no take-backs 🔒"). Its result can't be rejected, only accepted
- If the wheel has 1 slice, it's auto-picked with a playful message

### 3.7 Result screen
- Big reveal (name, cuisine, price, distance, notes)
- Actions: **Directions** (Apple Maps; Google Maps if installed), **Call**, **Website**, **Order** (opens DoorDash/Uber Eats search by name via universal link, no API), **Reject**, **Let's go ✅**
- "Let's go" logs the pick to History, updates stats, and saves the last pick for the widget
- Surprise (✨) places that win can be saved to the library with one tap

### 3.8 History
- Timeline of past picks: date, spot, mode/preset used, rejections that session
- Simple stats: most picked, cuisine streaks ("sushi 4× this month"), spots not visited in a while

### 3.9 Home screen widget (iOS, WidgetKit)
- **Small:** Nomwheel logo + "Spin" → deep link `nomwheel://spin`
- **Medium:** last pick + date, plus buttons for "Spin" and a favorite preset
- Data is shared from the app through an App Group

### 3.10 Siri / Shortcuts (App Intents)
- `SpinIntent` opens the app and starts a Quick Spin (or a chosen preset)
- App Shortcut phrases (Apple requires the app name in them): *"Where are we eating in Nomwheel"*, *"Spin Nomwheel"*, *"Spin Nomwheel for date night"*
- To get the exact phrase **"Hey Siri, where are we eating?"**: the onboarding tip walks the user through adding a personal Shortcut with that name that runs the Nomwheel intent (a one-time 20-second setup)

### 3.11 Settings
- Sound on/off, haptics on/off, spin length (normal/dramatic)
- Default spin mode/preset for the widget and Siri
- Distance units, theme (System/Light/Dark)
- Manage presets, reset learned weights, export/import data (JSON file)

### 3.12 Onboarding
- 3 screens: what it does → add your first spots (map search or quick-add starter home options) → location permission (when-in-use, explained) → optional Siri tip

---

## 4. Out of scope for v1 (later)
- Shared list / second phone / accounts / sync
- Android release polish and a paid Android places provider
- Per-person ratings, smarter learning (time of day, weather)
- Live Activities, Apple Watch
- Analytics (none planned; App Store Connect sales are the measure)

---

## 5. Technical plan

| Area | Choice | Cost |
|---|---|---|
| Framework | Expo (latest SDK), TypeScript, expo-router, dev client (not Expo Go) | Free |
| State + storage | Zustand + persist, backed by `expo-sqlite/kv-store` (sync, Expo-native; chosen over MMKV in M1); JSON export/import | Free |
| Wheel rendering | `@shopify/react-native-skia` + `react-native-reanimated` | Free |
| Haptics / sound | `expo-haptics`, `expo-audio` (bundled tick/land SFX) | Free |
| Location | `expo-location` (when-in-use only) | Free |
| Place search (iOS) | Custom Expo module (Swift) wrapping `MKLocalSearch` / `MKLocalSearchCompleter` | Free |
| Place search (Android) | `PlacesProvider` interface with a Google Places / Foursquare stub; key = `PLACES_API_KEY` placeholder | Deferred |
| Widget | SwiftUI WidgetKit target via `@bacons/apple-targets` | Free |
| Siri | App Intents (Swift) in the app target; App Group for shared state | Free |
| Theming | Light/dark palettes, system default | Free |
| Builds | Local Xcode builds; EAS free tier optional | Free |
| Publishing | Apple Developer Program | **$99/yr** (only when shipping or for long-term on-device Siri/widget testing) |

### Placeholders to fill in later
- `APPLE_TEAM_ID`, bundle id `com.<you>.nomwheel`, App Group `group.com.<you>.nomwheel`
- `PLACES_API_KEY` (Android only)
- EAS project id (optional)

### Data model (sketch)
```ts
type SpotType = 'place' | 'cuisine' | 'home';
type Mode = 'dineIn' | 'takeout' | 'delivery' | 'home';

interface Spot {
  id: string; name: string; type: SpotType;
  cuisines: string[]; price?: 1 | 2 | 3 | 4; modes: Mode[];
  address?: string; lat?: number; lng?: number;
  phone?: string; url?: string; mapItemId?: string; notes?: string;
  favorite: boolean;
  learnedWeight: number;            // 0.4–1.5, starts 1.0
  timesPicked: number; timesRejected: number; lastPickedAt?: string;
  createdAt: string;
}

interface Slice { spotId: string; sessionScale: number; touched: boolean; surprise?: boolean }

interface SpinSession {
  id: string; startedAt: string; mode: 'quick' | 'questionnaire' | 'preset' | 'category';
  presetId?: string; answers?: QuestionnaireAnswers;
  slices: Slice[]; rejections: string[]; finalSpin: boolean; pickedSpotId?: string;
}

interface Preset { id: string; name: string; emoji: string; answers: Partial<QuestionnaireAnswers>; builtIn: boolean }
```
Slice size = `learnedWeight × sessionScale`, normalized across the wheel.

---

## 6. Screen map
```
Onboarding (first run)
Tabs
├── Spin (home)
│   ├── Mode picker: Quick · Questionnaire · Presets · She Picks · [✨ Surprise toggle]
│   ├── Questionnaire (6 steps) / Category grid
│   ├── Wheel preview → Hand-pick slices
│   ├── Wheel (spinning)
│   └── Result → Reject (back to Wheel) / Let's go
├── Spots
│   ├── List + filters
│   ├── Add: Map search / Manual
│   └── Spot detail / edit
├── History
│   └── Session detail + stats
└── Settings
    ├── Presets (list / edit)
    ├── Sound, haptics, spin length, defaults
    └── Data: export / import / reset learning
Widget (small, medium) · Siri intents → deep links into Spin
```

---

## 7. Milestones
1. **Foundation** ✅ (Dec 10 2026): Expo SDK 58 project, expo-router tabs + modals, light/dark theming, persisted storage, Spots CRUD (manual add), Settings. Spin and History tabs are placeholders
2. **The Wheel** ✅ (Dec 10 2026): Skia wheel, fair weighted spin, sound + haptics, reject/shrink, Final Spin rule, result screen, wheel logo + app icon. Long-term learning and History logging on "Let's go" move to M3 with History
3. **Deciding** ✅ (Dec 10 2026): questionnaire, presets (edit built-ins, add your own), She Picks mode, hand-pick, History timeline + stats, long-term learning, spot stats + sort. Notes:
   - Questions 4 (*How far?*) and the *New places nearby* / *Mix* answers to question 6 need location, so they arrive with Maps in M4. Question 6 currently offers *Our favorites* / *All saved spots*. Presets already store a distance for M4
   - Learning applies from the next session: each slice keeps the learned weight it joined the wheel with, so a rejection shrinks it by exactly 50% tonight (×0.9 long-term starts tomorrow)
   - She Picks uses every saved spot in the category, favorite or not. Its "fill in from nearby" fallback is M4
   - Changing mode mid-session asks first, because it clears tonight's rejections. "Let's go" resets the Spin tab to Quick
   - Unknown spot fields never rule a spot out (no price passes any budget; no modes counts as dine-in/takeout/delivery)
4. **Maps** ✅ (Dec 11 2026): MapKit search module, distance filters, Surprise Me, directions/call/order actions. Notes:
   - Local Expo module `modules/nomwheel-maps` (Swift) wraps `MKLocalSearch` (text search) and `MKLocalPointsOfInterestRequest` (nearby), food & drink categories only. No autocomplete completer: a debounced search per keystroke pause is simpler and returns full place details in one step
   - Location is when-in-use only (expo-location), asked the first time a feature needs it, never at launch. The last position is kept on the phone so distances show instantly
   - Maps doesn't give cuisine or price. New places get cuisines guessed from their name (or the cuisine being searched for), no price, and dine-in/takeout/delivery. Unknown price never rules a place out, as with saved spots
   - Distance filters skip spots without a location and home options. Without location permission, distance doesn't filter at all
   - New places (✨) are never saved unless the user taps *Save to my spots* on the result. Rejecting one doesn't change learned odds; accepting one logs it to History
   - Surprise Me adds 1 new place to a wheel with fewer than 4 saved slices, 2 otherwise. *New places nearby* adds 8; *Mix* adds 3 to your favorites; She Picks fills a wheel with fewer than 2 saved spots up to 5, and adds one for each picked cuisine with nothing saved (at most 5 searches). Craving several cuisines searches for the first one
   - Order opens DoorDash or Uber Eats search by name (universal links). Directions offers Google Maps when installed. A *cuisine* spot gets *Find one* (Maps search) instead of directions
   - Android `PlacesProvider` is a stub in `src/lib/places.ts` (`EXPO_PUBLIC_PLACES_API_KEY` placeholder); Maps features are hidden where the module is missing
5. **Native extras** ✅ (Dec 11 2026): widget, App Intents / Siri, App Group sharing, onboarding. Notes:
   - Widget: WidgetKit extension in `targets/widget` via `@bacons/apple-targets`, iOS 17+ (the app stays 16.4+). Small = logo + Spin; medium = last pick + day, Spin, and one preset (chosen in Settings, default Date night). Buttons are `nomwheel://spin[?preset=<id>]` links, handled in `src/app/+native-intent.tsx`. Refreshes after each pick and at midnight (Today → Yesterday)
   - Siri: `SpinIntent` (optional preset parameter) + App Shortcuts in the app target, added at prebuild by `plugins/withAppIntents.js`. Phrases: *Spin Nomwheel*, *Where are we eating in Nomwheel*, *Where should we eat in Nomwheel*, *Spin Nomwheel for <preset>*. Presets are shared with Siri by name and refreshed when they change. The intent opens the app and leaves a request in the App Group that JS picks up (at launch, on return, or live)
   - "Default spin mode/preset for the widget and Siri" (§3.11) is *Usual spin* in Settings: Quick or a preset. A deleted preset falls back to the usual spin, then Quick
   - Widget and Siri spins build the wheel and **spin it automatically** (after ✨ places finish loading). They never skip a pending result, and asking for a different wheel while tonight's has rejections asks first, as in the app
   - App Group `group.<bundle id>` (`group.com.ojostudio.nomwheel`); the Swift code derives it from the bundle id, so only app.json names it. Signing for a real device needs the Apple Team ID and the group registered
   - Onboarding: welcome → first spots (Apple Maps / by hand / starter home options) → location (asked from a button, never on its own) → Siri tip. Skippable; *Show the intro again* in Settings. The full Shortcut walkthrough for "Hey Siri, where are we eating?" and widget steps live on a *Siri & widget* page
6. **Polish & ship prep** ✅ (Dec 11 2026): app icon, SFX, accessibility, empty states, App Store listing assets. Notes:
   - App icon: `scripts/make-icons.py` also draws the iOS 18+ dark (wheel on transparent) and tinted (white marks) variants, set via `ios.icon` in app.json. Launch screen: logo on the theme background, light and dark (`expo-splash-screen`)
   - Contrast: light `primary` darkened to `#C4381F` (and `primarySoft` to `#FDEAE5`) so coral text and white-on-coral buttons meet WCAG AA 4.5:1; dark mode uses dark text on coral buttons (white was 2.8:1). The widget palette matches
   - Accessibility: section and empty-state titles are headers, decorative emoji are hidden from VoiceOver, chips announce their label and selected state, spins and results are announced. Chip and mode bar text caps Dynamic Type growth so rows don't break
   - SFX were already in place (tick/land from `scripts/make-sounds.py`); they respect the silent switch and mix with music. Empty states were already on every list (Spots, History, search, category, missing records)
   - Ship config: `ITSAppUsesNonExemptEncryption = NO`, build number 1, privacy manifests for the app and the widget (no tracking, no data collected; UserDefaults reasons CA92.1 + 1C8F.1 for the App Group)
   - Themes (Dec 11 2026): **Gumball** is the default look (bold outlines, hard offset shadows, candy slices, Bricolage Grotesque). Settings › Theme also offers Diner, Night Market, Sticker Book, Snack Pack, Soft Pop and 90s Squiggle; each has a light and a dark palette, picked by Settings › Appearance. Definitions live in `src/theme/themes.ts` (colors, outline/shadow shape, display font, ornament); `node scripts/check-themes.mjs` checks every text pair for WCAG AA. Display fonts (OFL, Latin subset, ~260 KB) are bundled from `assets/fonts/` via the expo-font plugin; the squiggle art is generated by `scripts/make-decor.py`. The widget follows the chosen theme's colors. The app icon follows the theme too: Gumball is the primary icon, the others are iOS alternate icons (`scripts/make-icons.py` draws every set from `themes.ts`; `plugins/withAlternateIcons.js` adds them at prebuild). Since iOS shows an alert on each switch, the icon changes when you leave Settings, not on every theme tap (and catches up at launch if needed)
   - Landing polish: when the wheel stops, the other slices dim and the winner's outline pulses for ~1 s before the result opens. The result shows an Apple Maps snapshot of a place (on-device MapKit, cached in Caches; tap = directions); cuisines and home options get a larger badge and a one-line nudge. *Let's go* fires a confetti burst in the slice colors (skipped with Reduce Motion). The Final Spin keeps only its 🔒 label (user's call). The launch screen shows the light-theme logo in light mode
   - Store assets in `docs/app-store/`: listing copy (`scripts/check-listing.py` checks the limits), privacy policy, App Review notes, and a 6.9" screenshot set captured with demo data from `scripts/seed-screenshots.py`

## 8. Open items
- Consolidate questionnaire after real use (D11)
- Manual name checks: App Store search, USPTO (tmsearch.uspto.gov), nomwheel.com / .app
- Before submitting: register the App IDs + App Group under Ojo Studio's team (ids are set in app.json), test on a real iPhone (purchases, Siri voice, widget, signing). The privacy policy is hosted at ojoapp.io/nomwheel/privacy and the store listing fields are filled
- Tune learning constants (0.9 / +0.05 / bounds) after a few weeks of use

## 9. Purchases (Dec 12 2026)
Plan and reasoning: `docs/monetization/pricing-plan.html`. The 7 originals are free; each pack ($0.99) unlocks its 6 looks and their icons; All Looks ($2.99, called Plus in the plan and in its product id) unlocks every theme pack now and later; "complete the set" ($1.99 with one pack, $0.99 with two or more) grants All Looks. Deciding features are never locked.
- StoreKit 2 directly, through the local Expo module `modules/nomwheel-store` (no RevenueCat or other SDK: no server, nothing new on the privacy label). Apple-signed transactions are verified on the phone; `Transaction.updates` covers Ask to Buy, Family Sharing and refunds.
- `src/domain/purchases.ts` maps product ids to unlocks; `src/stores/purchaseStore.ts` caches what's owned (works offline), loads local prices, buys, restores and holds the preview. A look that's no longer owned falls back to Gumball everywhere: theme, app icon and widget.
- Previews: tapping a locked look in Settings dresses the whole app in it (not the icon or widget) with a bar to Unlock, Spin once or stop. Leaving Settings or backgrounding the app ends it. "Spin once" carries it to the Spin tab for one spin, then offers the look on the purchase sheet (`src/app/plus.tsx`). Each look gets that free spin once, remembered on the phone; after that the bar offers Unlock and browsing only.
- One-time card on the result screen after the fifth decision. Never before or during a spin.
- Testing: run from Xcode (Product › Run) to use `store/Nomwheel.storekit`, selected in the scheme by `plugins/withStoreKitConfig.js`. `expo run:ios` doesn't apply StoreKit testing; there, development builds simulate purchases on the phone (Reset in the sheet). Release builds never simulate.
