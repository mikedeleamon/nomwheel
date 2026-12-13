// Draft comic-book packs, kept apart from packs.mjs until they are reviewed. Same fields as there.
// Run: node scripts/make-theme-drafts.mjs --comics
//
// `inspiredBy` and `nod` are internal design notes. They never ship: no publisher, hero or story
// names, emblems, masks or signature gear in the app, the store listing, keywords or screenshots.
// `close` marks a theme whose colors and ornament together point hardest at one hero.
//
// `m` and `dm` are the ornament colors in light and dark, in the order art-comics.mjs reads them.

export const COMIC_PACKS = [
  {
    id: 'splashPage',
    name: 'Splash Page',
    inspiredBy: 'Marvel Comics',
    look: 'Fat uppercase titles, heavy ink, deep drop shadows, halftone dots.',
    font: 'TitanOne-Regular',
    shape: { line: 3, shadow: 5, glow: false, rim: 8, stroke: 3 },
    type: { scale: 0.9, uppercase: true },
    themes: [
      {
        id: 'rooftopSwing', name: 'Rooftop Swing', tagline: 'Red and blue over the city', close: true,
        nod: 'The friendly neighborhood one: red, blue, a corner web and rooftops. No spider, no mask.',
        bg: '#D3E2FF', primary: '#D7263D', accent: '#2456C8', ink: '#141833', dbg: '#0D1230',
        wheel: ['#D7263D', '#2456C8', '#FFFFFF', '#9E1830', '#9CBBFF', '#FF8B94'],
        motif: 'web', m: ['#141833', '#2456C8', '#D7263D', '#FFD45C', '#5A6FA8'], dm: ['#05081C', '#2A3F86', '#E0455A', '#FFD45C', '#8EA2E0'],
      },
      {
        id: 'frontLine', name: 'Front Line', tagline: 'Navy, brick red and a few stars',
        nod: 'The wartime captain: flag colors, stripes and stars. No round shield.',
        bg: '#E3E9F4', primary: '#B92F3C', accent: '#3565B0', ink: '#14203A', dbg: '#0C1830',
        wheel: ['#B92F3C', '#FFFFFF', '#2B4C8C', '#E2575F', '#BFD0EE', '#17294F'],
        motif: 'banner', m: ['#14203A', '#B92F3C', '#FFFFFF', '#2B4C8C'], dm: ['#050C1C', '#A32D3A', '#C9D3E8', '#31589E'],
      },
      {
        id: 'crimsonAlloy', name: 'Crimson Alloy', tagline: 'Hot red plate and polished gold', close: true,
        nod: 'The armored inventor: red and gold plating, seams and rivets, cyan lamps. No chest light or helmet.',
        bg: '#FFE4A6', primary: '#B3202A', accent: '#F2B233', ink: '#2B0D0D', dbg: '#200B0D', dprimary: '#FFC94D',
        wheel: ['#B3202A', '#F2B233', '#FFE9B0', '#7E121B', '#E8563F', '#8FE7F0'],
        motif: 'alloy', m: ['#2B0D0D', '#B3202A', '#F2B233', '#5FD6E6', '#7E121B'], dm: ['#0E0304', '#94202A', '#D9A032', '#7FE8F5', '#5E1017'],
      },
      {
        id: 'greenRumble', name: 'Green Rumble', tagline: 'Cracked ground, flying rock',
        nod: 'The big angry one: green with torn-trouser purple, an impact burst and broken earth.',
        bg: '#D8F1C4', primary: '#3D8C36', accent: '#7A4FB5', ink: '#142410', dbg: '#0F1C0D',
        wheel: ['#4FA83F', '#7A4FB5', '#D9F59A', '#2C6B28', '#B493DE', '#F4FBE9'],
        motif: 'rubble', m: ['#142410', '#4FA83F', '#7A4FB5', '#A9B79E', '#7E8D74'], dm: ['#040A03', '#3F8A33', '#6A429F', '#56654D', '#3B4834'],
      },
      {
        id: 'stormBridge', name: 'Storm Bridge', tagline: 'Thunderheads and a bridge of color',
        nod: 'The thunder god: storm blue, gold lightning, a rainbow bridge. No hammer or winged helmet.',
        bg: '#D7DEEC', primary: '#3A5BA0', accent: '#E0B04A', ink: '#161D2E', dbg: '#111628',
        wheel: ['#3A5BA0', '#C9D2E3', '#E0B04A', '#27365C', '#8FB6E8', '#B8453F'],
        motif: 'bridge', m: ['#161D2E', '#FFFFFF', '#FFC93C', '#8795B5'], dm: ['#04060F', '#3A4666', '#FFD45C', '#5A688C'],
      },
      {
        id: 'violetProwl', name: 'Violet Prowl', tagline: 'Black night, violet, silver edges', close: true,
        nod: 'The panther king: black and violet, silver points, three slashes. No mask or claws necklace.',
        bg: '#E6DCF8', primary: '#6B3FC4', accent: '#A9A3C2', ink: '#18112B', dbg: '#0E0A18',
        wheel: ['#6B3FC4', '#221A38', '#C9C6D9', '#9B6CF0', '#3E2A70', '#F1EEFA'],
        motif: 'prowl', m: ['#18112B', '#6B3FC4', '#C9C6D9', '#2B2145'], dm: ['#05030B', '#7F4FD8', '#B9B5CC', '#221A38'],
      },
    ],
  },
  {
    id: 'capeCowl',
    name: 'Cape & Cowl',
    inspiredBy: 'DC Comics',
    look: 'Golden-age poster capitals, crisp outlines, one bold scene per hero.',
    font: 'BowlbyOneSC-Regular',
    shape: { line: 2.5, shadow: 4, glow: false, rim: 7, stroke: 2.5 },
    type: { scale: 0.84, uppercase: false },
    themes: [
      {
        id: 'nightWatch', name: 'Night Watch', tagline: 'Moonlit towers and searchlights', close: true,
        nod: 'The dark detective: charcoal, amber, gothic rooftops. No bat, no emblem in the sky.',
        bg: '#D6DAE4', primary: '#F2B705', accent: '#4A5578', ink: '#151821', dbg: '#0B0E17', dprimary: '#FFCB2E',
        wheel: ['#2A2F3F', '#F2B705', '#6B7390', '#FFE38A', '#11131B', '#C3C9D8'],
        motif: 'nightCity', m: ['#151821', '#2A2F3F', '#FFD447', '#59617C'], dm: ['#030409', '#1A1F30', '#FFD447', '#39415C'],
      },
      {
        id: 'blueYonder', name: 'Blue Yonder', tagline: 'Open sky, a red streak, the sun',
        nod: 'The flying one: clear blue, red and yellow, a flight trail through clouds. No S shield.',
        bg: '#BFE1FF', primary: '#D22F2F', accent: '#FFCB2B', ink: '#0F1E46', dbg: '#0B1540',
        wheel: ['#D22F2F', '#1F5FCB', '#FFCB2B', '#8FCBFF', '#FFFFFF', '#163B86'],
        motif: 'yonder', m: ['#0F1E46', '#D22F2F', '#FFCB2B', '#FFFFFF'], dm: ['#030822', '#C9353A', '#FFD04A', '#33458A'],
      },
      {
        id: 'laurelGuard', name: 'Laurel Guard', tagline: 'Gold laurel and a Greek border',
        nod: 'The warrior princess: red, gold, night blue, laurel and meander. No tiara or lasso.',
        bg: '#FFE9C4', primary: '#B42230', accent: '#D9A21B', ink: '#2A1016', dbg: '#151340', dprimary: '#F0B93A',
        wheel: ['#B42230', '#F0B93A', '#24336E', '#FFF3D6', '#7C1420', '#7E9BE0'],
        motif: 'laurel', m: ['#2A1016', '#D9A21B', '#B42230', '#24336E'], dm: ['#06051A', '#F0B93A', '#A3202E', '#2F4390'],
      },
      {
        id: 'redShift', name: 'Red Shift', tagline: 'Scarlet, yellow and gone already',
        nod: 'The speedster: speed lines, dust and sparks. No bolt badge.',
        bg: '#FFE27A', primary: '#C62320', accent: '#FF8A1F', ink: '#2D0C05', dbg: '#2A0A0B', dprimary: '#FFCB1F',
        wheel: ['#C62320', '#FFCB1F', '#FFF3C4', '#8E1210', '#FF8A1F', '#FFFFFF'],
        motif: 'speed', m: ['#2D0C05', '#C62320', '#FF8A1F', '#FFFFFF'], dm: ['#0C0202', '#B8262A', '#FFB01F', '#FFE9A8'],
      },
      {
        id: 'emeraldOrbit', name: 'Emerald Orbit', tagline: 'Green light out among the stars',
        nod: 'The space guardian: emerald light built into blocks, a planet and stars. No lantern or ring.',
        bg: '#D4F4E1', primary: '#11845A', accent: '#45D98E', ink: '#0B2418', dbg: '#05130F', dprimary: '#3BE08F',
        wheel: ['#11845A', '#8CF0B8', '#0C3B2C', '#2FCB80', '#E3FFF0', '#4B5A78'],
        motif: 'orbit', m: ['#0B2418', '#11845A', '#45D98E', '#FFFFFF'], dm: ['#010604', '#1FA56F', '#6BFFB0', '#D9FFEC'],
      },
      {
        id: 'amberReef', name: 'Amber Reef', tagline: 'Orange scales and deep sea green',
        nod: 'The sea king: orange scale mail, green water, kelp and bubbles. No trident.',
        bg: '#CCEFEA', primary: '#E0741B', accent: '#1F8A7A', ink: '#062A2C', dbg: '#041F24',
        wheel: ['#F28C28', '#1F8A7A', '#FFD27A', '#0E5560', '#8ADCCF', '#FFF4E0'],
        motif: 'reef', m: ['#062A2C', '#F28C28', '#1F8A7A', '#FFFFFF', '#FFC15E'], dm: ['#010B0D', '#D4721C', '#1F8A7A', '#A8E8E0', '#F2A33A'],
      },
    ],
  },
];
