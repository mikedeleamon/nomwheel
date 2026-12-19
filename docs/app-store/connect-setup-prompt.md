# Prompt for Claude in Chrome: App Store Connect setup

Paste everything in the block below into Claude in Chrome, with Chrome signed in to
developer.apple.com and appstoreconnect.apple.com. Values come from `listing.md` in this folder;
if you change one there, change it here.

```text
I'm Mike at Ojo Studio, LLC. I'm getting my iPhone app Nomwheel ready for its first App Store
submission and want you to do the form-filling in the Apple Developer portal and App Store
Connect. Work in my signed-in Chrome, one part at a time, in the order below.

RULES
- I sign in. If you hit a login, password, two-factor or verification code, or a CAPTCHA, stop and
  tell me. Never type a password or a code. I'll do it and tell you to continue.
- Don't touch Agreements, Tax, or Banking forms, and don't accept any agreement or terms. You may
  open those pages to read their status and tell me what's missing.
- Never click Submit for Review, Add for Review, or Release, and never delete anything.
- I have another app (Ojo) in this account. Don't open or change it. Only Nomwheel.
- Only upload the files listed under FILES. If you can't upload a file, tell me which one and I'll
  drag it in myself.
- If a field isn't covered below, or something doesn't match what I describe, stop and ask me.
  Don't guess, and never invent contact details.
- After each part, give me a short list of what you entered and anything you skipped.

FILES (on my Mac)
Version screenshots, upload in this order to the iPhone 6.9" slot (1320 x 2868):
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/1-spin.png
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/2-result.png
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/3-questions.png
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/4-spots.png
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/5-history.png
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/6-widget.png
  /Users/deleamon/Documents/nomwheel/docs/app-store/upload/7-themes.png
In-app purchase review screenshot (use the same file for all ten products):
  /Users/deleamon/Documents/nomwheel/docs/app-store/iap-review.png

PART A: Developer portal (developer.apple.com/account > Certificates, Identifiers & Profiles)
Team ID is 37L8H5D9PQ. For each item, check whether it already exists. If it does, don't recreate
it: just tell me its capabilities.
1. App Group: group.com.ojostudio.nomwheel (Identifiers > App Groups). Description "Nomwheel".
2. App ID (explicit, type App): com.ojostudio.nomwheel. Description "Nomwheel". Capabilities: App
   Groups (select the group above) and In-App Purchase.
3. App ID (explicit, type App): com.ojostudio.nomwheel.widget. Description "Nomwheel Widget".
   Capability: App Groups (the same group).
Don't create certificates or provisioning profiles. I'll handle signing from Xcode.

PART B: New app (App Store Connect > Apps > + > New App)
- Platform: iOS. Name: Nomwheel (if it's taken, stop and tell me). Primary language: English (U.S.).
- Bundle ID: com.ojostudio.nomwheel (pick it from the list; it only appears after Part A).
- SKU: nomwheel-ios. User access: Full Access.

PART C: App-level settings
- App Information: Subtitle "Spin to pick where to eat". Primary category Food & Drink,
  secondary Lifestyle. Privacy Policy URL https://ojoapp.io/nomwheel/privacy.
  Content Rights: ask me before answering.
- Pricing and Availability: Free, all countries and regions (the default).
- App Privacy: "Data Not Collected" (Nomwheel collects no data and does no tracking). Publish it.
- Age Rating: answer None / No to every question. The result should be 4+. If it comes out as
  anything else, or a question is unclear, stop and ask me.

PART D: Version 1.0 page
- Promotional text:
Can't decide where to eat? Spin for it. Your spots, your filters, fair odds, and one final spin that sticks. Now with a Home Screen widget and Siri.
- Keywords (exactly, no spaces after commas):
dinner,restaurant,decide,decision,picker,random,food,spinner,date night,takeout,couples,choose,lunch
- Support URL https://ojoapp.io/nomwheel/support. Marketing URL https://ojoapp.io/nomwheel.
- Copyright: 2026 Ojo Studio, LLC. Version: 1.0.
- What's New, if the field is shown: First release. Spin responsibly.
- Description (paste exactly, keep the line breaks):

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

- Screenshots: upload the seven files above, in order, to the iPhone 6.9" slot.
- App Review Information: Sign-in required: off. Contact name, phone and email: ask me. Notes:
  - No account or sign-in. All data is stored on the device.
  - To try it quickly: on first launch the intro offers "Add starter home options" (four stay-home slices). Star or add one or two more spots and tap Spin.
  - Location (when in use) is optional. It's asked from a button in the intro or the first time a distance or "nearby" feature is used. Apple Maps search works without it.
  - Siri: say "Spin Nomwheel" or run the "Spin the wheel" action in Shortcuts. The app opens and spins.
  - Widget: add the Nomwheel widget (small or medium) from the Home Screen widget gallery.
  - "Order" opens DoorDash or Uber Eats search pages in Safari or their apps. Nomwheel has no partnership or ordering of its own.
  - Looks (themes) are optional one-time in-app purchases under Settings > Look. Nothing needed to decide dinner is locked.
- Version release: ask me which option.
- Build: leave empty. I'll upload the build from Xcode later. Don't try to select one.

PART E: In-app purchases (Monetization > In-App Purchases > + )
Create these ten, all Non-Consumable. For each one:
- Reference name and Product ID as in the table (the Product ID can't be changed later, so copy it
  exactly).
- Price: the USD price in the table, as the base price (let Apple fill in other countries).
- Availability: all countries and regions.
- Family Sharing: ON. This can't be turned off once saved, and the app tells people their partner
  gets purchases through Family Sharing, so it's intended.
- Localization: English (U.S.) with the Display name and Description from the table.
- Review information: upload iap-review.png as the screenshot. Review notes: "Unlocks looks
  (themes) in Settings > Look. Shown on the Looks screen."
- Save. Each should end as "Ready to Submit". If one says "Missing Metadata", tell me what's missing.

Product ID | Reference name | Display name | Price | Description
nomwheel.plus | Nomwheel Plus | Nomwheel Plus | 2.99 | All 7 theme packs, and every pack added later.
nomwheel.pack.fieldfriends | Field Friends pack | Field Friends | 0.99 | 6 looks with drawings and app icons.
nomwheel.pack.highseas | High Seas pack | High Seas | 0.99 | 6 looks with drawings and app icons.
nomwheel.pack.scrollshadow | Scroll & Shadow pack | Scroll & Shadow | 0.99 | 6 looks with drawings and app icons.
nomwheel.pack.fullpower | Full Power pack | Full Power | 0.99 | 6 looks with drawings and app icons.
nomwheel.pack.sugarparlor | Sugar Parlor pack | Sugar Parlor | 0.99 | 6 looks with drawings and app icons.
nomwheel.pack.moonblossom | Moon Blossom pack | Moon Blossom | 0.99 | 6 looks with drawings and app icons.
nomwheel.pack.starlightcharm | Starlight Charm pack | Starlight Charm | 0.99 | 6 looks with drawings and app icons.
nomwheel.complete.one | Complete the set (1 pack owned) | Complete the Set | 1.99 | Every pack, for owners of one pack.
nomwheel.complete.two | Complete the set (2+ packs owned) | Complete the Set | 0.99 | Every pack, for owners of two or more packs.

Then, on the Version 1.0 page, under "In-App Purchases and Subscriptions", add all ten products to
the version.

PART F: Report back
- A checklist of every field and product you completed, and anything you skipped or that needs me.
- The status (not the details) of Agreements, Tax and Banking, and whether the Paid Applications
  agreement is active. I'll handle those myself, along with the Small Business Program enrollment.
- Anything that would block submission once I upload a build.
Don't submit anything.
```

## What stays with you
Sign-ins and codes, the Paid Applications agreement, tax and banking, Small Business Program
enrollment, the contact details for App Review, the export-compliance answer when you upload a
build, uploading the build itself, and pressing Submit for Review.
