// Layouts — Three distinct cover layout algorithms
// Supports custom: fontSize, lineHeight, fontColor, gradient color/opacity, text alignment
import { wrapText } from './canvas-renderer.js';
import { canvasFont } from './font-loader.js';

// ─── Helpers ─────────────────────────────────────────

function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
  const n = parseInt(hex, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgba(r, g, b, a) {
  return `rgba(${r}, ${g}, ${b}, ${Math.min(1, Math.max(0, a))})`;
}

function calcTitleSize(w, h, fontScale, fontSizeScale = 1) {
  return Math.round(Math.min(w, h) * 0.075 * fontScale * fontSizeScale);
}

function calcAuthorSize(w, h, fontSizeScale = 1) {
  return Math.round(Math.min(w, h) * 0.036 * fontSizeScale);
}

function calcVolumeSize(w, h, fontSizeScale = 1) {
  return Math.round(Math.min(w, h) * 0.03 * fontSizeScale);
}

function drawTextShadow(ctx) {
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
}

function drawHeavyShadow(ctx) {
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
}

function clearShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}

function getAlignPos(align, w, padding) {
  if (align === 'left')  return { x: padding, textAlign: 'left' };
  if (align === 'right') return { x: w - padding, textAlign: 'right' };
  return { x: w / 2, textAlign: 'center' };
}

function getEffectiveWeight(baseWeight, bold) {
  if (bold) return Math.min(900, baseWeight + 100);
  return baseWeight;
}

// ═══════════════════════════════════════════════════════
//  LAYOUT A — Classic Centered
// ═══════════════════════════════════════════════════════

export function renderLayoutA(ctx, opts) {
  const {
    width: w, height: h, title, volume, author, font, fontWeight, fontScale,
    fontSizeScale = 1, lineHeight: lh = 1.25, fontColor = '#FFFFFF', fontBold = true,
    gradientEnabled = true,
    gradientStartColor = '#000000', gradientStartOpacity = 0.6,
    gradientEndColor = '#362190', gradientEndOpacity = 0.8,
    titleAlign = 'center', volumeAlign = 'center', authorAlign = 'center',
    hasBgImage, dir = 'ltr',
  } = opts;

  const weight = getEffectiveWeight(fontWeight, fontBold);

  // Full-canvas two-color gradient overlay
  if (gradientEnabled && (gradientStartOpacity > 0 || gradientEndOpacity > 0)) {
    const sc = hexToRgb(gradientStartColor);
    const ec = hexToRgb(gradientEndColor);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0,   rgba(sc.r, sc.g, sc.b, gradientStartOpacity));
    grad.addColorStop(0.5, rgba(sc.r, sc.g, sc.b, gradientStartOpacity * 0.4));
    grad.addColorStop(0.5, rgba(ec.r, ec.g, ec.b, gradientEndOpacity * 0.4));
    grad.addColorStop(1,   rgba(ec.r, ec.g, ec.b, gradientEndOpacity));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Vignette
    const vig = ctx.createRadialGradient(w/2, h*0.45, w*0.25, w/2, h*0.45, w*0.85);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.15)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Title
  const titleSize = calcTitleSize(w, h, fontScale, fontSizeScale);
  ctx.font = canvasFont(font, weight, titleSize);
  ctx.direction = dir;
  const tp = getAlignPos(titleAlign, w, w * 0.1);
  ctx.textAlign = tp.textAlign;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fontColor;
  drawHeavyShadow(ctx);

  const lines = wrapText(ctx, title, w * 0.8);
  const lineH = titleSize * lh;
  const titleY = h * 0.2;

  lines.forEach((line, i) => {
    ctx.fillText(line, tp.x, titleY + i * lineH + lineH / 2);
  });

  // Volume
  if (volume) {
    const volSize = calcVolumeSize(w, h, fontSizeScale);
    const vp = getAlignPos(volumeAlign, w, w * 0.1);
    ctx.font = canvasFont(font, 400, volSize);
    ctx.textAlign = vp.textAlign;
    ctx.fillStyle = fontColor.startsWith('#') ? fontColor + 'B3' : fontColor.replace(')', ', 0.7)').replace('rgb(', 'rgba(');
    ctx.fillText(volume, vp.x, titleY + lines.length * lineH + lineH * 0.4);
  }

  clearShadow(ctx);

  // Author
  if (author) {
    const authorSize = calcAuthorSize(w, h, fontSizeScale);
    const ap = getAlignPos(authorAlign, w, w * 0.1);
    // Decorative line (centered under author position)
    const lineW = w * 0.22;
    ctx.strokeStyle = fontColor + '59'; // 35% opacity
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ap.x - lineW/2, h * 0.88);
    ctx.lineTo(ap.x + lineW/2, h * 0.88);
    ctx.stroke();

    ctx.font = canvasFont(font, 600, authorSize);
    ctx.textAlign = ap.textAlign;
    ctx.fillStyle = fontColor;
    drawTextShadow(ctx);
    ctx.fillText(author, ap.x, h * 0.93);
    clearShadow(ctx);
  }
}

// ═══════════════════════════════════════════════════════
//  LAYOUT B — Top Banner
// ═══════════════════════════════════════════════════════

export function renderLayoutB(ctx, opts) {
  const {
    width: w, height: h, title, volume, author, font, fontWeight, fontScale,
    fontSizeScale = 1, lineHeight: lh = 1.25, fontColor = '#FFFFFF', fontBold = true,
    gradientEnabled = true,
    gradientStartColor = '#000000', gradientStartOpacity = 0.6,
    gradientEndColor = '#362190', gradientEndOpacity = 0.8,
    titleAlign = 'center', volumeAlign = 'center', authorAlign = 'center',
    dir = 'ltr',
  } = opts;

  const weight = getEffectiveWeight(fontWeight, fontBold);
  const bandH = h * 0.42;

  // Full-canvas two-color gradient overlay
  if (gradientEnabled && (gradientStartOpacity > 0 || gradientEndOpacity > 0)) {
    const sc = hexToRgb(gradientStartColor);
    const ec = hexToRgb(gradientEndColor);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0,   rgba(sc.r, sc.g, sc.b, gradientStartOpacity));
    grad.addColorStop(0.5, rgba(sc.r, sc.g, sc.b, gradientStartOpacity * 0.35));
    grad.addColorStop(0.5, rgba(ec.r, ec.g, ec.b, gradientEndOpacity * 0.35));
    grad.addColorStop(1,   rgba(ec.r, ec.g, ec.b, gradientEndOpacity));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Title — large bold in top band, centered with equal top/bottom margin
  const titleSize = calcTitleSize(w, h, fontScale, fontSizeScale) * 1.15;
  const padding = w * 0.08;
  ctx.font = canvasFont(font, weight, titleSize);
  ctx.direction = dir;
  const tp = getAlignPos(titleAlign, w, padding);
  ctx.textAlign = tp.textAlign;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fontColor;
  drawHeavyShadow(ctx);

  const lines = wrapText(ctx, title, w - padding * 2);
  const lineH = titleSize * lh;
  const titleBlockH = lines.length * lineH;
  // Equal top and bottom margin within the top band
  const titleStartY = (bandH - titleBlockH) / 2;

  lines.forEach((line, i) => {
    ctx.fillText(line, tp.x, titleStartY + i * lineH + lineH / 2);
  });

  // Volume
  if (volume) {
    const volSize = calcVolumeSize(w, h, fontSizeScale);
    const vp = getAlignPos(volumeAlign, w, padding);
    ctx.font = canvasFont(font, 400, volSize);
    ctx.textAlign = vp.textAlign;
    ctx.fillStyle = fontColor + 'A6';
    ctx.fillText(volume, vp.x, titleStartY + titleBlockH + volSize * 0.6);
  }

  clearShadow(ctx);

  // Author
  if (author) {
    const authorSize = calcAuthorSize(w, h, fontSizeScale);
    const ap = getAlignPos(authorAlign, w, padding);
    ctx.font = canvasFont(font, 600, authorSize);
    ctx.textAlign = ap.textAlign;
    ctx.fillStyle = fontColor;
    drawTextShadow(ctx);
    ctx.fillText(author, ap.x, h * 0.94);
    clearShadow(ctx);
  }
}

// ═══════════════════════════════════════════════════════
//  LAYOUT C — Bold Bottom
//  Large bold title anchored at bottom. Strong gradient
//  sweep from bottom up. Author small at bottom-right.
// ═══════════════════════════════════════════════════════

export function renderLayoutC(ctx, opts) {
  const {
    width: w, height: h, title, volume, author, font, fontWeight, fontScale,
    fontSizeScale = 1, lineHeight: lh = 1.15, fontColor = '#FFFFFF', fontBold = true,
    gradientEnabled = true,
    gradientStartColor = '#000000', gradientStartOpacity = 0.6,
    gradientEndColor = '#362190', gradientEndOpacity = 0.8,
    titleAlign = 'left', volumeAlign = 'left', authorAlign = 'right',
    dir = 'ltr',
  } = opts;

  const weight = getEffectiveWeight(fontWeight, fontBold);

  // Full-canvas two-color gradient overlay (bottom-heavy)
  if (gradientEnabled && (gradientStartOpacity > 0 || gradientEndOpacity > 0)) {
    const sc = hexToRgb(gradientStartColor);
    const ec = hexToRgb(gradientEndColor);
    const mainGrad = ctx.createLinearGradient(0, 0, 0, h);
    mainGrad.addColorStop(0,    rgba(sc.r, sc.g, sc.b, gradientStartOpacity * 0.15));
    mainGrad.addColorStop(0.35, rgba(sc.r, sc.g, sc.b, gradientStartOpacity * 0.4));
    mainGrad.addColorStop(0.6,  rgba(ec.r, ec.g, ec.b, gradientEndOpacity * 0.5));
    mainGrad.addColorStop(0.8,  rgba(ec.r, ec.g, ec.b, gradientEndOpacity * 0.8));
    mainGrad.addColorStop(1,    rgba(ec.r, ec.g, ec.b, gradientEndOpacity));
    ctx.fillStyle = mainGrad;
    ctx.fillRect(0, 0, w, h);
  }

  // Title — VERY LARGE, bottom-anchored
  const titleSize = calcTitleSize(w, h, fontScale, fontSizeScale) * 1.4;
  const padding = w * 0.07;
  ctx.font = canvasFont(font, weight, titleSize);
  ctx.direction = dir;

  const effectiveAlign = titleAlign || 'left';
  const tp = getAlignPos(effectiveAlign, w, padding);
  ctx.textAlign = tp.textAlign;
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = fontColor;
  drawHeavyShadow(ctx);

  const lines = wrapText(ctx, title, w - padding * 2);
  const lineH = titleSize * lh;

  const authorSpace = author ? h * 0.07 : h * 0.04;
  const volSpace = volume ? h * 0.04 : 0;
  const titleBottomY = h - authorSpace - volSpace - padding;

  lines.forEach((line, i) => {
    ctx.fillText(line, tp.x, titleBottomY - (lines.length - 1 - i) * lineH);
  });

  clearShadow(ctx);

  // Volume
  if (volume) {
    const volSize = calcVolumeSize(w, h, fontSizeScale) * 1.1;
    const vp = getAlignPos(volumeAlign, w, padding);
    ctx.font = canvasFont(font, 500, volSize);
    ctx.textAlign = vp.textAlign;
    ctx.fillStyle = fontColor + 'B3';
    ctx.textBaseline = 'top';
    drawTextShadow(ctx);
    ctx.fillText(volume, vp.x, titleBottomY + volSize * 0.3);
    clearShadow(ctx);
  }

  // Author — respects authorAlign (defaults to right for this layout)
  if (author) {
    const authorSize = calcAuthorSize(w, h, fontSizeScale);
    const ap = getAlignPos(authorAlign, w, padding);
    ctx.font = canvasFont(font, 500, authorSize);
    ctx.textAlign = ap.textAlign;
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = fontColor + 'E8';
    drawTextShadow(ctx);
    ctx.fillText(author, ap.x, h - padding * 0.6);
    clearShadow(ctx);
  }
}
