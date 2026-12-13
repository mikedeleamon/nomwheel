// The theme packs: what each theme is made from. src/theme/palette.ts turns these seed colors into
// full light and dark palettes, and scripts/make-theme-art.mjs draws the backgrounds.
// Names and taglines ship in the app, so they stay free of any franchise or character names.

export type PackId = 'fieldFriends' | 'highSeas' | 'scrollShadow' | 'fullPower' | 'sugarParlor' | 'moonBlossom' | 'starlightCharm';

export type PackThemeId =
  | 'sproutPatch'
  | 'zipStripe'
  | 'toasty'
  | 'shellSplash'
  | 'bigNap'
  | 'lullabyPink'
  | 'strawSail'
  | 'greenSteel'
  | 'tangerineChart'
  | 'galleyFlame'
  | 'blossomSnow'
  | 'midnightTide'
  | 'sunsetDash'
  | 'indigoStatic'
  | 'petalPunch'
  | 'quietSlate'
  | 'crowDusk'
  | 'duneDrift'
  | 'dawnDrills'
  | 'goldenSurge'
  | 'bluePride'
  | 'greenSage'
  | 'violetFrost'
  | 'pinkSteam'
  | 'cherryRibbon'
  | 'cloudCream'
  | 'strawberryMilk'
  | 'mischiefPlum'
  | 'custardDrip'
  | 'lilyPond'
  | 'wisteriaHour'
  | 'stillWater'
  | 'thunderhead'
  | 'hearthFlame'
  | 'flutterGarden'
  | 'charcoalDawn'
  | 'silverCrescent'
  | 'aquaMist'
  | 'shrineScarlet'
  | 'evergreenRose'
  | 'sweetheartGold'
  | 'midnightGala';

export interface ThemeSeed {
  id: PackThemeId;
  name: string;
  tagline: string;
  /** Light background, main button, second color, text and outlines. */
  bg: string;
  primary: string;
  accent: string;
  ink: string;
  /** Dark background and, where the main button changes, its dark color. */
  dbg: string;
  dprimary?: string;
  /** Slice colors. */
  wheel: string[];
}

export interface Pack {
  id: PackId;
  name: string;
  /** PostScript names of bundled fonts: titles and buttons, then wheel labels if different. */
  font: string;
  labelFont?: string;
  shape: { line: number; shadow: number; glow: boolean; rimWidth: number; sliceStroke: number };
  type: { scale: number; uppercase: boolean };
  themes: ThemeSeed[];
}

export const PACKS: Pack[] = [
  {
    id: 'fieldFriends',
    name: 'Field Friends',
    font: 'Fredoka-Bold',
    shape: { line: 2, shadow: 3, glow: false, rimWidth: 5, sliceStroke: 2 },
    type: { scale: 1, uppercase: false },
    themes: [
      {
        id: 'sproutPatch', name: 'Sprout Patch', tagline: 'Leaves, vines and new buds',
        bg: '#D5F0C4', primary: '#5BB873', accent: '#4FC1B0', ink: '#15301F', dbg: '#10261A',
        wheel: ['#5BB873', '#F7F3D6', '#4FC1B0', '#A8E08F', '#2F7D57', '#F6A5B4'],
      },
      {
        id: 'zipStripe', name: 'Zip Stripe', tagline: 'Sunny yellow, two brown stripes',
        bg: '#FFD84A', primary: '#8A5226', accent: '#FFB300', ink: '#2B1B0E', dbg: '#241A0C', dprimary: '#FFD84A',
        wheel: ['#FFE476', '#8A5226', '#FFF6C9', '#C98A3D', '#FFB300', '#5C3517'],
      },
      {
        id: 'toasty', name: 'Toasty', tagline: 'Campfire orange, cream belly',
        bg: '#FFC08A', primary: '#E4572E', accent: '#FFD166', ink: '#2E150A', dbg: '#2A120A',
        wheel: ['#F9844A', '#FFE8C2', '#C8431D', '#FFD166', '#3B8EA5', '#FFF6E6'],
      },
      {
        id: 'shellSplash', name: 'Shell Splash', tagline: 'Sky blue, shell tiles, bubbles',
        bg: '#BFE6FA', primary: '#2E86C1', accent: '#C8935A', ink: '#0F2A3D', dbg: '#0B2336',
        wheel: ['#5BB8E8', '#FFF1D0', '#1F6A9E', '#C8935A', '#9FE0F5', '#8A5A35'],
      },
      {
        id: 'bigNap', name: 'Big Nap', tagline: 'Slate teal and cream, very sleepy',
        bg: '#CFE3E4', primary: '#2F6F7E', accent: '#F2E3C2', ink: '#132B31', dbg: '#0E2127',
        wheel: ['#2F6F7E', '#F2E3C2', '#77AEB9', '#E8CFA0', '#1F4E5A', '#FFFFFF'],
      },
      {
        id: 'lullabyPink', name: 'Lullaby Pink', tagline: 'Soft pink and floating notes',
        bg: '#FFD9E6', primary: '#E8739E', accent: '#4CC9C0', ink: '#3A1426', dbg: '#2C1220',
        wheel: ['#F7A1C0', '#FFFFFF', '#4CC9C0', '#FFD0DF', '#B83D6C', '#BFEDEA'],
      },
    ],
  },
  {
    id: 'highSeas',
    name: 'High Seas',
    font: 'BowlbyOneSC-Regular',
    shape: { line: 2.5, shadow: 4, glow: false, rimWidth: 7, sliceStroke: 2.5 },
    type: { scale: 0.86, uppercase: false },
    themes: [
      {
        id: 'strawSail', name: 'Straw & Sail', tagline: 'Woven straw, red band, open sea',
        bg: '#F6DFA4', primary: '#D62839', accent: '#1D7FBF', ink: '#2A1A08', dbg: '#1F170A',
        wheel: ['#D62839', '#E9BE5A', '#1D7FBF', '#FFF6DC', '#0E4C78', '#F4A259'],
      },
      {
        id: 'greenSteel', name: 'Green Steel', tagline: 'Moss green, three clean cuts',
        bg: '#D3E5D0', primary: '#2F6B3F', accent: '#A9B4BC', ink: '#0F2114', dbg: '#0C1A10',
        wheel: ['#2F6B3F', '#C9D1D6', '#77AC72', '#111B14', '#AFCFA2', '#7A1F2B'],
      },
      {
        id: 'tangerineChart', name: 'Tangerine Chart', tagline: 'Orange groves and sea maps',
        bg: '#FFE9C7', primary: '#F7941D', accent: '#2BB7A9', ink: '#33190A', dbg: '#23160A',
        wheel: ['#F7941D', '#FFE27A', '#2BB7A9', '#FFF8EC', '#B8481A', '#8CC76B'],
      },
      {
        id: 'galleyFlame', name: 'Galley Flame', tagline: 'Navy suit, gold curls of flame',
        bg: '#E4E9F4', primary: '#1F2F5C', accent: '#F2B705', ink: '#10162B', dbg: '#0C1022', dprimary: '#F2B705',
        wheel: ['#1F2F5C', '#F2B705', '#FFFFFF', '#3D5A99', '#FFDD7A', '#111111'],
      },
      {
        id: 'blossomSnow', name: 'Blossom Snow', tagline: 'Pink blossom on fresh snow',
        bg: '#E6F1FA', primary: '#E86F8E', accent: '#8B5E3C', ink: '#2A1F2D', dbg: '#16202E',
        wheel: ['#F29BB2', '#FFFFFF', '#8FC7EA', '#C94D6E', '#FBD3DC', '#8B5E3C'],
      },
      {
        id: 'midnightTide', name: 'Midnight Tide', tagline: 'Moonlit waves and gold stars',
        bg: '#C9D9EE', primary: '#16427A', accent: '#FFC857', ink: '#0A1A33', dbg: '#081528', dprimary: '#FFC857',
        wheel: ['#16427A', '#FFC857', '#2E77B5', '#EAF2FF', '#0A1A33', '#6CC7D2'],
      },
    ],
  },
  {
    id: 'scrollShadow',
    name: 'Scroll & Shadow',
    font: 'Rubik-Black',
    shape: { line: 2.5, shadow: 4, glow: false, rimWidth: 7, sliceStroke: 2.5 },
    type: { scale: 0.86, uppercase: true },
    themes: [
      {
        id: 'sunsetDash', name: 'Sunset Dash', tagline: 'Orange streaks on deep blue',
        bg: '#FFD9AE', primary: '#F26B1D', accent: '#1E3A5F', ink: '#221207', dbg: '#171C2B',
        wheel: ['#F26B1D', '#1E3A5F', '#FFC15E', '#FFF3E3', '#3D6B99', '#B83C0A'],
      },
      {
        id: 'indigoStatic', name: 'Indigo Static', tagline: 'Indigo night, crackling blue',
        bg: '#D9DCF5', primary: '#3B2F8F', accent: '#7FD1FF', ink: '#120E30', dbg: '#0E0C24',
        wheel: ['#3B2F8F', '#7FD1FF', '#1B1840', '#C7CBF2', '#6C5FD0', '#FFFFFF'],
      },
      {
        id: 'petalPunch', name: 'Petal Punch', tagline: 'Blossom pink that hits hard',
        bg: '#FFD6DE', primary: '#D7315E', accent: '#5FAE7A', ink: '#3B0F1E', dbg: '#2A0E19',
        wheel: ['#D7315E', '#FFB3C4', '#5FAE7A', '#FFF0F3', '#8E1F45', '#F9849F'],
      },
      {
        id: 'quietSlate', name: 'Quiet Slate', tagline: 'Silver, charcoal, paw prints',
        bg: '#DCE0E5', primary: '#4A5563', accent: '#B23A48', ink: '#161B22', dbg: '#12161C', dprimary: '#C3CAD3',
        wheel: ['#4A5563', '#C3CAD3', '#2F3A45', '#FFFFFF', '#8D9AAA', '#B23A48'],
      },
      {
        id: 'crowDusk', name: 'Crow Dusk', tagline: 'Black feathers, crimson moon',
        bg: '#EADFE0', primary: '#9E1B32', accent: '#1B1418', ink: '#1B1418', dbg: '#120B0E',
        wheel: ['#9E1B32', '#1B1418', '#D9CCCF', '#5C0F1F', '#FFFFFF', '#4A3B44'],
      },
      {
        id: 'duneDrift', name: 'Dune Drift', tagline: 'Sand swirls and desert rust',
        bg: '#F1DDB4', primary: '#A5432A', accent: '#3E7C74', ink: '#2D1B0E', dbg: '#23170D',
        wheel: ['#C98B4B', '#A5432A', '#F7E7C3', '#2F6B63', '#E4B673', '#6B3A22'],
      },
    ],
  },
  {
    id: 'fullPower',
    name: 'Full Power',
    font: 'TitanOne',
    shape: { line: 3, shadow: 5, glow: false, rimWidth: 8, sliceStroke: 3 },
    type: { scale: 0.92, uppercase: true },
    themes: [
      {
        id: 'dawnDrills', name: 'Dawn Drills', tagline: 'Training orange and royal blue',
        bg: '#FFC266', primary: '#1F4FB5', accent: '#F4511E', ink: '#1A1206', dbg: '#101A33', dprimary: '#FF8A3D',
        wheel: ['#F4511E', '#1F4FB5', '#FFD54A', '#FFFFFF', '#0D2C6C', '#FF8A3D'],
      },
      {
        id: 'goldenSurge', name: 'Golden Surge', tagline: 'Electric gold, maximum effort',
        bg: '#FFE45C', primary: '#FF8A00', accent: '#12B5CB', ink: '#1F1600', dbg: '#171200', dprimary: '#FFD400',
        wheel: ['#FFB800', '#FFF6B0', '#1F1600', '#12B5CB', '#FF8A00', '#FFFFFF'],
      },
      {
        id: 'bluePride', name: 'Blue Pride', tagline: 'Royal blue with gold armor',
        bg: '#D6E4FF', primary: '#173A8C', accent: '#E8B339', ink: '#0B1633', dbg: '#0A1230', dprimary: '#E8B339',
        wheel: ['#173A8C', '#FFFFFF', '#E8B339', '#2F63D6', '#0B1633', '#B9CCFF'],
      },
      {
        id: 'greenSage', name: 'Green Sage', tagline: 'Leaf green, purple and calm',
        bg: '#D9EFB8', primary: '#5E2B97', accent: '#C8323C', ink: '#17240B', dbg: '#171029', dprimary: '#9BD15F',
        wheel: ['#6FAE3B', '#5E2B97', '#C8323C', '#F2F7DC', '#2F5E1A', '#B79AE0'],
      },
      {
        id: 'violetFrost', name: 'Violet Frost', tagline: 'Icy white, imperial purple',
        bg: '#EEE8FA', primary: '#6D28B8', accent: '#B9A2EC', ink: '#1D0F33', dbg: '#140B26',
        wheel: ['#6D28B8', '#FFFFFF', '#B9A2EC', '#3A1470', '#E5DCFA', '#9B59D0'],
      },
      {
        id: 'pinkSteam', name: 'Pink Steam', tagline: 'Bubblegum with puffs of steam',
        bg: '#FFD0E8', primary: '#D9368B', accent: '#FFD23F', ink: '#3A0A24', dbg: '#2B0B1D',
        wheel: ['#F978B8', '#FFFFFF', '#FFD23F', '#B8206F', '#FFB6DA', '#6E35A0'],
      },
    ],
  },
  {
    id: 'sugarParlor',
    name: 'Sugar Parlor',
    font: 'BagelFatOne-Regular',
    labelFont: 'BricolageGrotesque-ExtraBold',
    shape: { line: 2, shadow: 3, glow: false, rimWidth: 5, sliceStroke: 2 },
    type: { scale: 0.94, uppercase: false },
    themes: [
      {
        id: 'cherryRibbon', name: 'Cherry Ribbon', tagline: 'Red gingham and little bows',
        bg: '#FFF2F3', primary: '#E0243C', accent: '#FFD23F', ink: '#3A0D12', dbg: '#2A0C11',
        wheel: ['#E0243C', '#FFFFFF', '#FFB3BD', '#FFD23F', '#A8122B', '#FFE3E7'],
      },
      {
        id: 'cloudCream', name: 'Cloud Cream', tagline: 'Baby blue and whipped clouds',
        bg: '#CDEBFF', primary: '#4A9FE0', accent: '#FFB6C9', ink: '#13314D', dbg: '#10243A',
        wheel: ['#8FD0FF', '#FFFFFF', '#FFC9D8', '#2F7FBF', '#E6F5FF', '#FFE8A3'],
      },
      {
        id: 'strawberryMilk', name: 'Strawberry Milk', tagline: 'Berries in pink milk',
        bg: '#FFDCE4', primary: '#EC5A7A', accent: '#7BC47F', ink: '#3D1220', dbg: '#2B1019',
        wheel: ['#EC5A7A', '#FFF6F0', '#FF9FB4', '#7BC47F', '#FFD1DC', '#B02E4E'],
      },
      {
        id: 'mischiefPlum', name: 'Mischief Plum', tagline: 'Purple, black and pink stars',
        bg: '#E9DDF7', primary: '#5B2A86', accent: '#FF6FB5', ink: '#17101F', dbg: '#120B1A', dprimary: '#FF6FB5',
        wheel: ['#17101F', '#B77BE0', '#FF6FB5', '#F4ECFF', '#5B2A86', '#FFB3D9'],
      },
      {
        id: 'custardDrip', name: 'Custard Drip', tagline: 'Pudding yellow, caramel top',
        bg: '#FFEFB0', primary: '#A0622D', accent: '#E5484D', ink: '#33200C', dbg: '#221808', dprimary: '#FFD75E',
        wheel: ['#FFD75E', '#A0622D', '#FFF6CF', '#E5484D', '#F2B441', '#6E3F18'],
      },
      {
        id: 'lilyPond', name: 'Lily Pond', tagline: 'Lily pads and polka dots',
        bg: '#D4F3D0', primary: '#2E9E5B', accent: '#FF7A8A', ink: '#0F2A18', dbg: '#0C2216',
        wheel: ['#5CC878', '#FFFFFF', '#FF7A8A', '#1F7A45', '#BFEBB4', '#FFE27A'],
      },
    ],
  },
  {
    id: 'moonBlossom',
    name: 'Moon Blossom',
    font: 'Unbounded-Bold',
    shape: { line: 1.5, shadow: 0, glow: true, rimWidth: 4, sliceStroke: 1.5 },
    type: { scale: 0.8, uppercase: false },
    themes: [
      {
        id: 'wisteriaHour', name: 'Wisteria Hour', tagline: 'Hanging blooms at dusk',
        bg: '#E8DDF8', primary: '#6A3FB5', accent: '#E7A9D9', ink: '#22133A', dbg: '#150E26',
        wheel: ['#8D63D6', '#F2EBFF', '#5B33A3', '#E7A9D9', '#BFA3F0', '#3F2370'],
      },
      {
        id: 'stillWater', name: 'Still Water', tagline: 'Ink-brush waves, deep teal',
        bg: '#DCEBF0', primary: '#155E75', accent: '#E8DCC0', ink: '#0B2530', dbg: '#08202A',
        wheel: ['#155E75', '#E8F4F7', '#2C8C9E', '#0B2F3D', '#9CD0D9', '#E8DCC0'],
      },
      {
        id: 'thunderhead', name: 'Thunderhead', tagline: 'Amber sky, forked lightning',
        bg: '#FFE9AD', primary: '#C77700', accent: '#2E2A44', ink: '#241A05', dbg: '#141224', dprimary: '#FFC83D',
        wheel: ['#F2B01E', '#2E2A44', '#FFF3C4', '#A86400', '#5A5378', '#FFD75E'],
      },
      {
        id: 'hearthFlame', name: 'Hearth Flame', tagline: 'Brushed fire, warm feast',
        bg: '#FFE0C7', primary: '#C62F13', accent: '#FFB100', ink: '#2E0C04', dbg: '#220B05',
        wheel: ['#C62F13', '#FFB100', '#FFF0DC', '#7A1505', '#F26A21', '#2E0C04'],
      },
      {
        id: 'flutterGarden', name: 'Flutter Garden', tagline: 'Butterflies over mint',
        bg: '#DDF1EA', primary: '#5B4BB7', accent: '#2FB6A0', ink: '#14203A', dbg: '#0E1A24',
        wheel: ['#5B4BB7', '#2FB6A0', '#EFE9FF', '#9C8BE6', '#BDEFE3', '#1F2A5C'],
      },
      {
        id: 'charcoalDawn', name: 'Charcoal Dawn', tagline: 'Ash peaks under first light',
        bg: '#F3E1D8', primary: '#2B2B33', accent: '#E8825C', ink: '#17171C', dbg: '#101014', dprimary: '#E8825C',
        wheel: ['#2B2B33', '#E8825C', '#F7EBDD', '#2F6F63', '#F2B28C', '#7A2E2E'],
      },
    ],
  },
  {
    id: 'starlightCharm',
    name: 'Starlight Charm',
    font: 'Fredoka-Bold',
    shape: { line: 1.5, shadow: 0, glow: true, rimWidth: 5, sliceStroke: 1.5 },
    type: { scale: 1, uppercase: false },
    themes: [
      {
        id: 'silverCrescent', name: 'Silver Crescent', tagline: 'Pearl, royal blue and a gold crescent',
        bg: '#EEEAFF', primary: '#D62F6B', accent: '#FFC94A', ink: '#171645', dbg: '#12123A',
        wheel: ['#2C46B8', '#FFFFFF', '#D62F6B', '#FFC94A', '#FFB7D5', '#8E9CEA'],
      },
      {
        id: 'aquaMist', name: 'Aqua Mist', tagline: 'Cool droplets and drifting mist',
        bg: '#D8F1FB', primary: '#1769C4', accent: '#5FD3D0', ink: '#0B2240', dbg: '#081C33',
        wheel: ['#1769C4', '#E9F9FF', '#5FD3D0', '#8CC4F2', '#0E3F7A', '#BDE8F2'],
      },
      {
        id: 'shrineScarlet', name: 'Shrine Scarlet', tagline: 'Red gate, paper charms, small flames',
        bg: '#FFE1DC', primary: '#C01F35', accent: '#7A2E8C', ink: '#2A0A12', dbg: '#22080F',
        wheel: ['#C01F35', '#FFF3EE', '#7A2E8C', '#F2785C', '#5A0F1E', '#E9C7F0'],
      },
      {
        id: 'evergreenRose', name: 'Evergreen Rose', tagline: 'Forest green, pink roses, sparks',
        bg: '#DDF0DA', primary: '#1F6B46', accent: '#F07CA0', ink: '#0F2618', dbg: '#0B1F14',
        wheel: ['#1F6B46', '#F7A8C0', '#8FC98A', '#FFF4F6', '#B83E66', '#2F4F3A'],
      },
      {
        id: 'sweetheartGold', name: 'Sweetheart Gold', tagline: 'Marigold and a chain of hearts',
        bg: '#FFE9A8', primary: '#F28C00', accent: '#E8447A', ink: '#33200A', dbg: '#211504', dprimary: '#FFC93C',
        wheel: ['#F59B00', '#FFF6D0', '#E8447A', '#FFD23F', '#A85200', '#FFB3C7'],
      },
      {
        id: 'midnightGala', name: 'Midnight Gala', tagline: 'Black tie and one red rose',
        bg: '#EDE9EC', primary: '#16141C', accent: '#B3122E', ink: '#16141C', dbg: '#0C0B10', dprimary: '#E0334F',
        wheel: ['#16141C', '#FFFFFF', '#B3122E', '#5B5666', '#D9D3DC', '#6E0E1F'],
      },
    ],
  },
];
