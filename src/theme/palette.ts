// Color palettes for the board. Free themes only (no paid/unlockable set).
// Colors are 0xRRGGBB numbers for three.js; number-label colors are CSS strings.
export interface Palette {
  id: string;
  name: string;
  /** CSS gradient endpoints for the page background. */
  bgTop: string;
  bgBottom: string;
  hidden: number;
  hiddenAlt: number;
  revealed: number;
  revealedAlt: number;
  flag: number;
  question: number;
  mine: number;
  detonated: number;
  grout: number;
  /** Text colors for adjacency counts 1..8 (index 0 unused). */
  numberColors: string[];
  flagIcon: string;
  questionIcon: string;
  mineIcon: string;
}

const CLASSIC_NUMBERS = [
  '',
  '#1976d2',
  '#2e7d32',
  '#c62828',
  '#1a237e',
  '#8d1c1c',
  '#00838f',
  '#3a2b20',
  '#616161',
];

export const PALETTES: Palette[] = [
  {
    id: 'classic',
    name: 'Classic',
    bgTop: '#efe3d3',
    bgBottom: '#c98a4e',
    hidden: 0x404045,
    hiddenAlt: 0x333338,
    revealed: 0xe9e9ea,
    revealedAlt: 0xd6d6d8,
    flag: 0xd98a3a,
    question: 0xc9a24e,
    mine: 0xb02a2a,
    detonated: 0xe03535,
    grout: 0x1c1c20,
    numberColors: CLASSIC_NUMBERS,
    flagIcon: '#d24b2a',
    questionIcon: '#2b2b30',
    mineIcon: '#1a1a1a',
  },
  {
    id: 'red',
    name: 'Classic Red',
    bgTop: '#efe3d3',
    bgBottom: '#a24e4e',
    hidden: 0x3a3438,
    hiddenAlt: 0x2c2830,
    revealed: 0xececec,
    revealedAlt: 0xdadada,
    flag: 0xc0392b,
    question: 0xc97e4e,
    mine: 0x7a1414,
    detonated: 0xd63030,
    grout: 0x1a1418,
    numberColors: CLASSIC_NUMBERS,
    flagIcon: '#a01818',
    questionIcon: '#2b2b30',
    mineIcon: '#1a1a1a',
  },
  {
    id: 'blue',
    name: 'Classic Blue',
    bgTop: '#dfe7ef',
    bgBottom: '#3a5a86',
    hidden: 0x2c3646,
    hiddenAlt: 0x212a38,
    revealed: 0xeaeef4,
    revealedAlt: 0xd6dde8,
    flag: 0x3a7bd5,
    question: 0x4ea0c9,
    mine: 0x14385a,
    detonated: 0x3a86d6,
    grout: 0x14202e,
    numberColors: CLASSIC_NUMBERS,
    flagIcon: '#1e5fae',
    questionIcon: '#22303e',
    mineIcon: '#12202e',
  },
  {
    id: 'green',
    name: 'Classic Green',
    bgTop: '#e3efdb',
    bgBottom: '#4e864e',
    hidden: 0x2e3a2e,
    hiddenAlt: 0x242e24,
    revealed: 0xebf1e8,
    revealedAlt: 0xd8e2d4,
    flag: 0x3aa54e,
    question: 0x7ec94e,
    mine: 0x1a4a1a,
    detonated: 0x35c04e,
    grout: 0x162016,
    numberColors: CLASSIC_NUMBERS,
    flagIcon: '#1f7a2e',
    questionIcon: '#243024',
    mineIcon: '#142014',
  },
  {
    id: 'moon',
    name: 'The Moon',
    bgTop: '#e9e9ee',
    bgBottom: '#5a5a66',
    hidden: 0x4a4a50,
    hiddenAlt: 0x3c3c42,
    revealed: 0xd8d8dc,
    revealedAlt: 0xc4c4ca,
    flag: 0x9a9aa2,
    question: 0xbcbcc4,
    mine: 0x2a2a30,
    detonated: 0x6a6a72,
    grout: 0x202024,
    numberColors: [
      '',
      '#4a4a55',
      '#3a3a45',
      '#5a3a3a',
      '#33334a',
      '#4a3333',
      '#335050',
      '#2a2a2a',
      '#555555',
    ],
    flagIcon: '#3a3a42',
    questionIcon: '#2b2b30',
    mineIcon: '#1a1a1a',
  },
];

export const DEFAULT_PALETTE = PALETTES[0];

export function paletteById(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? DEFAULT_PALETTE;
}
