// Book Cover Generator — Configuration Constants
export const DIMENSIONS = [
  { id: 'portrait',  label: 'Portrait',   width: 490, height: 636, ratio: '490 × 636',  icon: '▯' },
  { id: 'square',    label: 'Square',     width: 490, height: 500, ratio: '490 × 500',  icon: '⬜' },
  { id: 'landscape', label: 'Landscape',  width: 765, height: 400, ratio: '765 × 400',  icon: '▭' },
];

export const AGE_GROUPS = [
  { id: 'prek-4', label: 'PreK - 4', fontScale: 1.25, fontWeight: 800, colorTemp: 'warm' },
  { id: '4-8',    label: '4 - 8',    fontScale: 1.2,  fontWeight: 700, colorTemp: 'warm' },
  { id: '8-10',   label: '8 - 10',   fontScale: 1.1,  fontWeight: 700, colorTemp: 'neutral' },
  { id: '10-16',  label: '10 - 16',  fontScale: 1.05, fontWeight: 600, colorTemp: 'neutral' },
  { id: '16-24',  label: '16 - 24',  fontScale: 1.0,  fontWeight: 500, colorTemp: 'cool' },
];

export const FONTS = [
  { name: 'Roboto',      category: 'sans-serif', weights: [400, 500, 700] },
  { name: 'Rubik',       category: 'sans-serif', weights: [400, 600, 700] },
  { name: 'Roboto Slab', category: 'serif',      weights: [400, 500, 700] },
  { name: 'Open Sans',   category: 'sans-serif', weights: [400, 600, 700] },
  { name: 'Noto Sans',   category: 'sans-serif', weights: [400, 600, 700] },
  { name: 'Poppins',     category: 'sans-serif', weights: [400, 600, 700] },
  { name: 'Inter',       category: 'sans-serif', weights: [400, 500, 700] },
];

// Auto-mode font selection matrix — maps age group to recommended font
export const AUTO_FONT_MAP = {
  'prek-4': 'Poppins',
  '4-8':    'Rubik',
  '8-10':   'Noto Sans',
  '10-16':  'Open Sans',
  '16-24':  'Roboto Slab',
};

export const LANGUAGES = [
  { code: 'en', name: 'English',    dir: 'ltr' },
  { code: 'es', name: 'Spanish',    dir: 'ltr' },
  { code: 'fr', name: 'French',     dir: 'ltr' },
  { code: 'de', name: 'German',     dir: 'ltr' },
  { code: 'hi', name: 'Hindi',      dir: 'ltr' },
  { code: 'ar', name: 'Arabic',     dir: 'rtl' },
  { code: 'ur', name: 'Urdu',       dir: 'rtl' },
  { code: 'zh', name: 'Chinese',    dir: 'ltr' },
  { code: 'ja', name: 'Japanese',   dir: 'ltr' },
  { code: 'pt', name: 'Portuguese', dir: 'ltr' },
];

// Prompt keyword → color palette mapping for Auto mode
export const PROMPT_PALETTES = {
  warm:    ['#FF6B35', '#F7931E', '#FFD23F', '#C1292E', '#8B1E3F'],
  cool:    ['#3A86FF', '#8338EC', '#06D6A0', '#118AB2', '#073B4C'],
  nature:  ['#2D6A4F', '#40916C', '#52B788', '#74C69D', '#B7E4C7'],
  dark:    ['#1A1A2E', '#16213E', '#0F3460', '#E94560', '#533483'],
  pastel:  ['#FFB5A7', '#FCD5CE', '#F8EDEB', '#F9DCC4', '#FEC89A'],
  playful: ['#FF595E', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93'],
  classic: ['#2B2D42', '#8D99AE', '#EDF2F4', '#EF233C', '#D90429'],
};

// Layout labels
export const LAYOUT_NAMES = ['Classic Centered', 'Top Banner', 'Bold Bottom'];

// Preview scale — renders previews at this fraction of full resolution
export const PREVIEW_SCALE = 0.2;
