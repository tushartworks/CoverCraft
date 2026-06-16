// Auto Mode — prompt parsing, font selection, gradient background generation
import { AUTO_FONT_MAP, PROMPT_PALETTES, AGE_GROUPS } from './config.js';

/**
 * Auto-select font based on age group
 * @param {string} ageGroupId - e.g. 'prek-4'
 * @returns {string} font name
 */
export function autoSelectFont(ageGroupId) {
  return AUTO_FONT_MAP[ageGroupId] || 'Poppins';
}

/**
 * Parse prompt keywords to determine color palette
 * @param {string} prompt
 * @returns {string[]} array of hex colors
 */
export function parsePalette(prompt) {
  const lower = prompt.toLowerCase();
  const keywords = Object.keys(PROMPT_PALETTES);

  for (const kw of keywords) {
    if (lower.includes(kw)) {
      return PROMPT_PALETTES[kw];
    }
  }

  // Default: derive from age group color temperature
  return PROMPT_PALETTES.cool;
}

/**
 * Parse prompt to suggest a preferred layout
 * @param {string} prompt
 * @returns {number[]} indices in priority order [0,1,2]
 */
export function parseLayoutPreference(prompt) {
  const lower = prompt.toLowerCase();

  if (/diagonal|artistic|creative|bold|dynamic/.test(lower)) return [2, 0, 1];
  if (/banner|modern|minimal|clean|professional/.test(lower)) return [1, 0, 2];
  if (/classic|traditional|centered|simple|elegant/.test(lower)) return [0, 1, 2];

  // Default: show all three in standard order
  return [0, 1, 2];
}

/**
 * Simple hash from string — used to seed deterministic patterns
 * @param {string} str
 * @returns {number}
 */
function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Seeded pseudo-random number generator
 */
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Parse a hex color to { r, g, b } (0-255)
 */
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return {
    r: parseInt(h.substring(0, 2), 16),
    g: parseInt(h.substring(2, 4), 16),
    b: parseInt(h.substring(4, 6), 16),
  };
}

/**
 * Generate a gradient + geometric background on a canvas
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w - canvas width
 * @param {number} h - canvas height
 * @param {string[]} palette - array of hex colors
 * @param {string} title - used to seed the pattern
 * @param {number} variant - 0, 1, or 2 for variation
 */
export function generateBackground(ctx, w, h, palette, title, variant = 0) {
  const seed = hashString(title + variant);
  const rand = seededRandom(seed);

  // Background gradient
  const c1 = palette[variant % palette.length];
  const c2 = palette[(variant + 1) % palette.length];
  const angle = (variant * 45) + 135;
  const radians = (angle * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const length = Math.sqrt(w * w + h * h) / 2;
  const grad = ctx.createLinearGradient(
    cx - Math.cos(radians) * length,
    cy - Math.sin(radians) * length,
    cx + Math.cos(radians) * length,
    cy + Math.sin(radians) * length
  );
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Geometric shapes — circles and rounded rects
  const shapeCount = 6 + Math.floor(rand() * 6);
  for (let i = 0; i < shapeCount; i++) {
    const color = palette[Math.floor(rand() * palette.length)];
    const rgb = hexToRgb(color);
    const alpha = 0.08 + rand() * 0.15;
    ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;

    const x = rand() * w;
    const y = rand() * h;
    const size = (0.05 + rand() * 0.2) * Math.min(w, h);

    ctx.beginPath();
    if (rand() > 0.5) {
      // Circle
      ctx.arc(x, y, size / 2, 0, Math.PI * 2);
    } else {
      // Rounded rect
      const rx = size;
      const ry = size * (0.6 + rand() * 0.8);
      ctx.roundRect(x - rx / 2, y - ry / 2, rx, ry, size * 0.2);
    }
    ctx.fill();
  }

  // Soft radial highlight
  const radial = ctx.createRadialGradient(
    w * (0.3 + rand() * 0.4),
    h * (0.2 + rand() * 0.3),
    0,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.6
  );
  radial.addColorStop(0, `rgba(255,255,255,0.12)`);
  radial.addColorStop(1, `rgba(255,255,255,0)`);
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, w, h);
}
