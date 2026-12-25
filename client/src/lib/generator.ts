import { clamp, hexToHsl, hslToHex, normalizeHex } from './color';

export type GenMode = 'balanced' | 'vibrant' | 'pastel' | 'earthy' | 'cool' | 'moody';

export const GEN_MODES: { id: GenMode; label: string }[] = [
  { id: 'balanced', label: 'Balanced' },
  { id: 'vibrant', label: 'Vibrant' },
  { id: 'pastel', label: 'Pastel' },
  { id: 'earthy', label: 'Earthy' },
  { id: 'cool', label: 'Cool' },
  { id: 'moody', label: 'Moody' },
];

interface Scheme {
  hues: number[];
  mono?: boolean;
}

interface ModeConfig {
  schemes: Scheme[];
  hueRange: [number, number];
  sat: [number, number];
  light: [number, number];
}

const MODE_CONFIG: Record<GenMode, ModeConfig> = {
  balanced: {
    schemes: [
      { hues: [0, 22, 44, 168, 190, 212] },
      { hues: [0, 178, 196, 214, 28, 46] },
      { hues: [0, 118, 236, 20, 140, 258] },
      { hues: [0, 16, 32, 48, 64, 80] },
      { hues: [0, 0, 0, 0, 0, 0], mono: true },
    ],
    hueRange: [0, 360],
    sat: [42, 76],
    light: [22, 84],
  },
  vibrant: {
    schemes: [
      { hues: [0, 38, 76, 180, 300, 330] },
      { hues: [0, 46, 92, 180, 226, 272] },
      { hues: [0, 30, 330, 200, 120, 60] },
      { hues: [0, 0, 0, 0, 0, 0], mono: true },
    ],
    hueRange: [0, 360],
    sat: [78, 96],
    light: [44, 66],
  },
  pastel: {
    schemes: [
      { hues: [0, 24, 48, 72, 168, 200] },
      { hues: [0, 40, 180, 204, 228, 252] },
      { hues: [0, 0, 0, 0, 0, 0], mono: true },
    ],
    hueRange: [0, 360],
    sat: [56, 82],
    light: [72, 90],
  },
  earthy: {
    schemes: [
      { hues: [0, 14, 28, 152, 170, 190] },
      { hues: [0, 22, 42, 120, 150, 200] },
      { hues: [0, 0, 0, 0, 0, 0], mono: true },
    ],
    hueRange: [10, 110],
    sat: [24, 54],
    light: [24, 84],
  },
  cool: {
    schemes: [
      { hues: [-48, -24, 0, 24, 48, 72] },
      { hues: [-20, 0, 22, 90, 108, 126] },
      { hues: [0, 0, 0, 0, 0, 0], mono: true },
    ],
    hueRange: [185, 265],
    sat: [38, 72],
    light: [20, 88],
  },
  moody: {
    schemes: [
      { hues: [0, 25, 180, 205, 335, 355] },
      { hues: [0, 44, 196, 220, 300, 320] },
      { hues: [0, 0, 0, 0, 0, 0], mono: true },
    ],
    hueRange: [0, 360],
    sat: [34, 64],
    light: [16, 86],
  },
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function shuffled<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generatePalette(
  mode: GenMode,
  current: string[],
  locked: boolean[]
): string[] {
  const count = current.length;
  const anchorIndex = current.findIndex((_, index) => locked[index]);
  const anchorHue = anchorIndex >= 0 ? hexToHsl(current[anchorIndex])[0] : null;
  const config = MODE_CONFIG[mode];
  const scheme = pick(config.schemes);

  let baseHue: number;
  if (anchorHue !== null) {
    baseHue = anchorHue;
  } else if (mode === 'earthy' || mode === 'cool') {
    baseHue = rand(config.hueRange[0], config.hueRange[1]);
  } else {
    baseHue = rand(0, 360);
  }

  const lights: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    lights.push(config.light[0] + t * (config.light[1] - config.light[0]));
  }
  const orderedLights = shuffled(lights);

  const generated: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const offset = scheme.hues[i % scheme.hues.length];
    const hue = baseHue + offset + rand(-6, 6);
    let sat = rand(config.sat[0], config.sat[1]);
    let light = i === 0 && scheme.mono ? config.light[0] : orderedLights[i];
    if (scheme.mono) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      light = config.light[0] + t * (config.light[1] - config.light[0]);
      sat = clamp(sat + rand(-7, 7), 14, 96);
    } else {
      sat += rand(-4, 4);
      light += rand(-2, 2);
    }
    let hex = hslToHex(hue, sat, light);
    let attempts = 0;
    while (generated.includes(hex) && attempts < 6) {
      light = clamp(light + (attempts % 2 === 0 ? 6 : -6), 10, 92);
      hex = hslToHex(hue, sat, light);
      attempts += 1;
    }
    generated.push(hex);
  }

  return generated.map((hex, index) => (locked[index] ? current[index] : hex));
}

export function parsePaletteParam(param: string | null): string[] | null {
  if (!param) return null;
  const parts = param
    .split(/[-,\s]+/)
    .map((part) => normalizeHex(part))
    .filter((part): part is string => Boolean(part));
  const unique = [...new Set(parts)];
  if (unique.length < 3 || unique.length > 6 || unique.length !== parts.length) return null;
  return unique;
}

export function paletteParam(colors: string[]) {
  return colors.map((hex) => hex.replace('#', '')).join('-');
}
