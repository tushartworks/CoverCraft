// Canvas Renderer — core rendering pipeline
import { DIMENSIONS, PREVIEW_SCALE, AGE_GROUPS, LANGUAGES } from './config.js';
import { ensureFontLoaded, canvasFont } from './font-loader.js';
import { drawImageCover } from './image-handler.js';
import { renderLayoutA, renderLayoutB, renderLayoutC } from './layouts.js';
import { generateBackground, parsePalette } from './auto-mode.js';

const LAYOUTS = [renderLayoutA, renderLayoutB, renderLayoutC];

export function wrapText(ctx, text, maxWidth) {
  // Honour explicit \n line breaks first, then word-wrap each segment
  const paragraphs = text.split('\n');
  const allLines = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      // Preserve intentional blank lines (only if not the first line)
      if (allLines.length > 0) allLines.push('');
      continue;
    }
    let currentLine = '';
    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width > maxWidth && currentLine) {
        allLines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) allLines.push(currentLine);
  }

  return allLines.length ? allLines : [''];
}

export function getTextDir(langCode) {
  const lang = LANGUAGES.find(l => l.code === langCode);
  return lang ? lang.dir : 'ltr';
}

export function getDimension(dimId) {
  return DIMENSIONS.find(d => d.id === dimId) || DIMENSIONS[0];
}

export function getAgeGroup(ageId) {
  return AGE_GROUPS.find(a => a.id === ageId) || AGE_GROUPS[0];
}

export async function renderAllCovers(opts) {
  const dim = getDimension(opts.dimensionId);
  const age = getAgeGroup(opts.ageGroupId);
  const dir = getTextDir(opts.langCode);
  const fontWeight = age.fontWeight;

  await ensureFontLoaded(opts.font, fontWeight);
  await ensureFontLoaded(opts.font, 400);

  const canvases = [];

  for (let i = 0; i < 3; i++) {
    const canvas = document.createElement('canvas');
    canvas.width = dim.width;
    canvas.height = dim.height;
    const ctx = canvas.getContext('2d');

    // Draw background
    if (opts.bgImage) {
      drawImageCover(ctx, opts.bgImage, dim.width, dim.height);
    } else if (opts.solidBgColor) {
      // Solid background color mode
      ctx.fillStyle = opts.solidBgColor;
      ctx.fillRect(0, 0, dim.width, dim.height);
    } else {
      // Auto-mode: generate gradient background
      const palette = opts.palette || ['#3A86FF', '#8338EC', '#06D6A0', '#118AB2', '#073B4C'];
      generateBackground(ctx, dim.width, dim.height, palette, opts.title, i);
    }

    // Render layout
    LAYOUTS[i](ctx, {
      width: dim.width,
      height: dim.height,
      title: opts.title || 'Untitled',
      volume: opts.volume || '',
      author: opts.author || '',
      font: opts.font,
      fontWeight,
      fontScale: age.fontScale,
      dir,
      // Extended settings from manual mode
      fontSizeScale: opts.fontSizeScale || 1,
      lineHeight: (opts.lineHeightScale || 125) / 100,
      fontColor: opts.fontColor || '#FFFFFF',
      fontBold: opts.fontBold !== undefined ? opts.fontBold : true,
      gradientEnabled: opts.gradientEnabled !== false,
      gradientStartColor: opts.gradientStartColor || '#000000',
      gradientStartOpacity: (opts.gradientStartOpacity != null ? opts.gradientStartOpacity : 60) / 100,
      gradientEndColor: opts.gradientEndColor || '#362190',
      gradientEndOpacity: (opts.gradientEndOpacity != null ? opts.gradientEndOpacity : 80) / 100,
      titleAlign: opts.titleAlign || 'center',
      volumeAlign: opts.volumeAlign || 'center',
      authorAlign: opts.authorAlign || 'center',
      hasBgImage: !!opts.bgImage,
    });

    canvases.push(canvas);
  }

  return canvases;
}

export function createPreview(source, maxWidth = 360) {
  const ratio = source.height / source.width;
  const w = Math.min(maxWidth, source.width);
  const h = w * ratio;
  const preview = document.createElement('canvas');
  preview.width = w;
  preview.height = h;
  preview.getContext('2d').drawImage(source, 0, 0, w, h);
  return preview;
}
