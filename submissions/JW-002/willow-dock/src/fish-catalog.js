/**
 * Original fish species catalog for JW-002 Willow Dock Fishing.
 * All names, stats, and visual definitions are original fictional game data.
 */
export const FISH_CATALOG = Object.freeze([
  {
    id: 'golden-carp',
    name: '溪金鲤',
    englishName: 'Golden Carp',
    glbFile: 'fish-golden-carp.glb',
    rarity: 'common',
    rarityLabel: '常见',
    weight: 38,
    minCm: 24,
    maxCm: 38,
    biteWindowSec: 2.3,
    reelSpeed: 0.36,
    staminaCycles: { calmSec: 1.55, thrashSec: 0.95 },
    pullStrength: 0.56,
    flavor: '阳光照在水面时，金灿灿的尾鳍总先一步露出端倪。',
    palette: {
      top: 0xeb8c1c,
      mid: 0xf7b933,
      belly: 0xfff1c4,
      fin: 0xf39c2b,
      spotA: 0xd85c1b,
      spotB: null,
    },
    proportions: { length: 0.52, height: 0.19, width: 0.135, tailSpan: 0.24, finStyle: 'veil' },
  },
  {
    id: 'jade-perch',
    name: '翡翠塘鲈',
    englishName: 'Jade Perch',
    glbFile: 'fish-jade-perch.glb',
    rarity: 'common',
    rarityLabel: '常见',
    weight: 32,
    minCm: 20,
    maxCm: 34,
    biteWindowSec: 2.1,
    reelSpeed: 0.34,
    staminaCycles: { calmSec: 1.35, thrashSec: 1.05 },
    pullStrength: 0.64,
    flavor: '爱躲在睡莲叶影下，咬钩干脆，拉起来劲头十足。',
    palette: {
      top: 0x1e5c49,
      mid: 0x459277,
      belly: 0xe6f2e8,
      fin: 0xd69b3a,
      spotA: 0x133e32,
      spotB: null,
    },
    proportions: { length: 0.48, height: 0.165, width: 0.115, tailSpan: 0.18, finStyle: 'fork' },
  },
  {
    id: 'sunset-koi',
    name: '晚霞锦鲤',
    englishName: 'Sunset Koi',
    glbFile: 'fish-sunset-koi.glb',
    rarity: 'rare',
    rarityLabel: '稀有',
    weight: 18,
    minCm: 35,
    maxCm: 52,
    biteWindowSec: 1.9,
    reelSpeed: 0.29,
    staminaCycles: { calmSec: 1.25, thrashSec: 1.25 },
    pullStrength: 0.76,
    flavor: '云白底色晕开朱砂与墨纹，是柳岸池塘里最难得的访客。',
    palette: {
      top: 0xfbf6eb,
      mid: 0xf8efe0,
      belly: 0xfffaf0,
      fin: 0xe36233,
      spotA: 0xd64324,
      spotB: 0x26353d,
    },
    proportions: { length: 0.58, height: 0.195, width: 0.14, tailSpan: 0.26, finStyle: 'veil' },
  },
  {
    id: 'moon-loach',
    name: '月影清鲦',
    englishName: 'Moonlit Dace',
    glbFile: 'fish-moon-loach.glb',
    rarity: 'uncommon',
    rarityLabel: '少见',
    weight: 22,
    minCm: 18,
    maxCm: 29,
    biteWindowSec: 2.0,
    reelSpeed: 0.39,
    staminaCycles: { calmSec: 1.45, thrashSec: 0.9 },
    pullStrength: 0.52,
    flavor: '银蓝身姿轻巧敏捷，跃出水面时会抖落一串碎光。',
    palette: {
      top: 0x3b5f8f,
      mid: 0x7ba1cc,
      belly: 0xeaf2fb,
      fin: 0x9bb7df,
      spotA: 0x263f63,
      spotB: null,
    },
    proportions: { length: 0.45, height: 0.135, width: 0.095, tailSpan: 0.19, finStyle: 'fork' },
  },
]);

export function getFishSpeciesById(id) {
  return FISH_CATALOG.find((item) => item.id === id) || FISH_CATALOG[0];
}

export function pickFishSpecies(rng = Math.random) {
  const totalWeight = FISH_CATALOG.reduce((sum, item) => sum + item.weight, 0);
  let cursor = rng() * totalWeight;
  for (const species of FISH_CATALOG) {
    cursor -= species.weight;
    if (cursor <= 0) return species;
  }
  return FISH_CATALOG[0];
}

export function rollFishSizeCm(species, rng = Math.random) {
  const raw = species.minCm + (species.maxCm - species.minCm) * (0.2 + 0.8 * Math.pow(rng(), 0.85));
  return Math.round(raw * 10) / 10;
}
