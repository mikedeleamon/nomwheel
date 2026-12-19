# App Store listing: Nomwheel

Copy for App Store Connect. Character limits are Apple's; counts are checked by
`python3 scripts/check-listing.py`.

## App information

| Field | Value |
|---|---|
| Name (30) | Nomwheel |
| Subtitle (30) | Spin to pick where to eat |
| Primary category | Food & Drink |
| Secondary category | Lifestyle |
| Age rating | 4+ (answer "None" / "No" to every question in the age rating questionnaire) |
| Price | Free, with in-app purchases (see below) |
| Copyright | 2026 Ojo Studio, LLC |
| Seller / developer | Ojo Studio, LLC (same App Store Connect account as Ojo) |
| Bundle ID | com.ojostudio.nomwheel |
| Support URL | https://ojoapp.io/nomwheel/support |
| Marketing URL | https://ojoapp.io/nomwheel |
| Privacy policy URL | https://ojoapp.io/nomwheel/privacy |

## Promotional text (170)

Can't decide where to eat? Spin for it. Your spots, your filters, fair odds, and one final spin that sticks. Now with a Home Screen widget and Siri.

## Keywords (100, comma-separated, no spaces after commas)

dinner,restaurant,decide,decision,picker,random,food,spinner,date night,takeout,couples,choose,lunch

## Description (4000)

"Where are we eating?" Nomwheel answers it with a wheel, so nobody has to.

Save the places you love, the cuisines you crave and your nights in. Each one becomes a slice. Spin, and the wheel decides.

NOT FEELING IT?
Reject the pick and spin again. The rejected slice shrinks for tonight, so it's less likely to come up, but it can still win. Once every slice has had its turn, the next spin is the Final Spin: no take-backs.

BUILD TONIGHT'S WHEEL
• Quick spin: all your favorites, no questions
• Questions: vibe, dine-in or takeout, budget, how far, cravings, and anything you're tired of ("not pizza again")
• Presets: Date night, Lazy Sunday, Cheap & quick, Celebrate, or make your own
• She picks: choose one or more cuisines, the wheel picks the spot
• Hand-pick: switch any slice off before you spin

DISCOVER SOMETHING NEW
• Search Apple Maps to add a spot with its address, phone and website filled in
• Surprise me adds one or two places nearby you haven't tried
• See how far every spot is, and filter to walkable or a short drive

WHEN IT LANDS
Get directions in Apple Maps or Google Maps, call ahead, open the website, or search DoorDash and Uber Eats for delivery.

IT LEARNS, SLOWLY
Spots you keep rejecting get a little rarer over time; the ones you pick bounce back. The odds you see are always the odds you get.

FROM YOUR HOME SCREEN
• A widget with your last pick and a one-tap Spin
• Siri: "Spin Nomwheel", or "Spin Nomwheel for date night". Make a Shortcut and just ask "Where are we eating?"

PRIVATE BY DESIGN
No account, no ads, no tracking. Your spots and history stay on your phone. Location is only used while the app is open, to show distances and find places nearby.

Sound and haptics on every tick, a dramatic slow stop, light and dark mode, and support for VoiceOver, larger text and Reduce Motion.

## What's New (version 1.0)

First release. Spin responsibly.

## App Review notes

- No account or sign-in. All data is stored on the device.
- To try it quickly: on first launch the intro offers "Add starter home options" (four stay-home slices). Star or add one or two more spots and tap Spin.
- Location (when in use) is optional. It's asked from a button in the intro or the first time a distance or "nearby" feature is used. Apple Maps search works without it.
- Siri: say "Spin Nomwheel" or run the "Spin the wheel" action in Shortcuts. The app opens and spins.
- Widget: add the Nomwheel widget (small or medium) from the Home Screen widget gallery.
- "Order" opens DoorDash or Uber Eats search pages in Safari or their apps. Nomwheel has no partnership or ordering of its own.
- Looks (themes) are optional one-time in-app purchases under Settings › Look. Nothing needed to decide dinner is locked.

## In-app purchases

All are **non-consumable** with **Family Sharing on**. Product ids must match `src/domain/purchases.ts`;
`store/Nomwheel.storekit` mirrors them for local testing. Each needs a review screenshot of the purchase
sheet or a pack in Settings. Keep names and descriptions generic: no series, characters or brands.

| Product id | Reference name | Display name | Price (USD tier) | Description (55) |
|---|---|---|---|---|
| nomwheel.plus | Nomwheel Plus | Nomwheel Plus | $2.99 | All 7 theme packs, and every pack added later. |
| nomwheel.pack.fieldfriends | Field Friends pack | Field Friends | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.pack.highseas | High Seas pack | High Seas | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.pack.scrollshadow | Scroll & Shadow pack | Scroll & Shadow | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.pack.fullpower | Full Power pack | Full Power | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.pack.sugarparlor | Sugar Parlor pack | Sugar Parlor | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.pack.moonblossom | Moon Blossom pack | Moon Blossom | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.pack.starlightcharm | Starlight Charm pack | Starlight Charm | $0.99 | 6 looks with drawings and app icons. |
| nomwheel.complete.one | Complete the set (1 pack owned) | Complete the Set | $1.99 | Every pack, for owners of one pack. |
| nomwheel.complete.two | Complete the set (2+ packs owned) | Complete the Set | $0.99 | Every pack, for owners of two or more packs. |

Before the first submission: sign the Paid Applications agreement, add banking and tax, enroll in the
Small Business Program (15%), and attach all ten products to the app version.
