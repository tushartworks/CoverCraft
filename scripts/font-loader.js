// Font Loader — ensures selected Google Font is ready before Canvas rendering
import { FONTS } from './config.js';

const loadedFonts = new Set();

/**
 * Wait for a specific font to be fully loaded and available for Canvas
 * @param {string} fontName - e.g. "Poppins"
 * @param {number} weight - e.g. 700
 * @returns {Promise<void>}
 */
export async function ensureFontLoaded(fontName, weight = 700) {
  const key = `${fontName}:${weight}`;
  if (loadedFonts.has(key)) return;

  // The fonts are preloaded in the HTML <link> tag, but we need to wait
  // for the specific weight to be ready for Canvas rendering
  try {
    await document.fonts.load(`${weight} 48px "${fontName}"`);
    loadedFonts.add(key);
  } catch (e) {
    console.warn(`Font load failed for ${fontName} ${weight}, using fallback`, e);
  }
}

/**
 * Preload all configured fonts at their primary weights
 * Called once on app init
 */
export async function preloadAllFonts() {
  const promises = FONTS.flatMap(f =>
    f.weights.map(w => ensureFontLoaded(f.name, w))
  );
  // Also preload Arabic font for RTL support
  promises.push(
    ensureFontLoaded('Noto Sans Arabic', 400),
    ensureFontLoaded('Noto Sans Arabic', 600),
    ensureFontLoaded('Noto Sans Arabic', 700),
  );
  await Promise.allSettled(promises);
}

/**
 * Get CSS font string for Canvas ctx.font
 * Includes "Noto Sans Arabic" as fallback for RTL script support
 * @param {string} fontName
 * @param {number} weight
 * @param {number} size - in pixels
 * @returns {string}
 */
export function canvasFont(fontName, weight, size) {
  return `${weight} ${size}px "${fontName}", "Noto Sans Arabic", sans-serif`;
}
