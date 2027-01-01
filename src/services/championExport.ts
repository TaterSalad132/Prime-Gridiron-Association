import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { isDarkBackdropAvatarUrl } from '../data/managers';
import { PRESIDENTS_CUP_IMAGE } from '../data/mockLeague';

export interface ChampionExportPayload {
  season: number;
  firstName: string;
  lastName: string;
  teamName: string;
  avatarUrl: string | null;
  recordText: string;
  avgPointsText: string;
  titleLabel: string;
  finalScoreLine?: string;
}

interface ExportConfettiParticle {
  x: number;
  baseY: number;
  w: number;
  h: number;
  speedCycles: number;
  swayAmp: number;
  swayPhase: number;
  swayFreq: number;
  rotBase: number;
  rotCycles: number;
  tiltPhase: number;
  tiltFreq: number;
  color: string;
  opacity: number;
}

const CONFETTI_COLORS = [
  '#F4D67E',
  '#E8C15A',
  '#D4A843',
  '#FAF8F2',
  '#34D399',
  '#10B981',
  '#FDE68A',
];

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function loadImage(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(img.naturalHeight, 1);
  const boxRatio = w / Math.max(h, 1);
  let drawW = w;
  let drawH = h;
  if (imgRatio > boxRatio) {
    drawH = w / imgRatio;
  } else {
    drawW = h * imgRatio;
  }
  const dx = x + (w - drawW) / 2;
  const dy = y + (h - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawImageCoverTop(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgRatio = img.naturalWidth / Math.max(img.naturalHeight, 1);
  const boxRatio = w / Math.max(h, 1);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = 0; // top-aligned so portrait faces & hats never clip
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function buildSeamlessConfetti(width: number, height: number, count: number): ExportConfettiParticle[] {
  const rand = seededRandom(20260117);
  const list: ExportConfettiParticle[] = [];
  for (let i = 0; i < count; i++) {
    const isRibbon = rand() > 0.44;
    const scale = width / 1200;
    list.push({
      x: rand() * width,
      baseY: rand() * (height + 80),
      w: (isRibbon ? 7 + rand() * 6 : 8 + rand() * 8) * scale,
      h: (isRibbon ? 16 + rand() * 14 : 6 + rand() * 7) * scale,
      speedCycles: rand() > 0.6 ? 2 : 1,
      swayAmp: (12 + rand() * 24) * scale,
      swayPhase: rand() * Math.PI * 2,
      swayFreq: rand() > 0.5 ? 2 : 1,
      rotBase: rand() * Math.PI * 2,
      rotCycles: (rand() > 0.5 ? 1 : -1) * (1 + Math.floor(rand() * 2)),
      tiltPhase: rand() * Math.PI * 2,
      tiltFreq: 2 + Math.floor(rand() * 2),
      color: CONFETTI_COLORS[Math.floor(rand() * CONFETTI_COLORS.length)],
      opacity: 0.75 + rand() * 0.25,
    });
  }
  return list;
}

function drawConfettiFrame(
  ctx: CanvasRenderingContext2D,
  particles: ExportConfettiParticle[],
  width: number,
  height: number,
  progress: number
) {
  const span = height + 80;
  for (const p of particles) {
    const y = ((p.baseY + progress * p.speedCycles * span) % span) - 40;
    const x =
      p.x + Math.sin(p.swayPhase + progress * Math.PI * 2 * p.swayFreq) * p.swayAmp;
    const rot = p.rotBase + progress * Math.PI * 2 * p.rotCycles;
    const tilt = p.tiltPhase + progress * Math.PI * 2 * p.tiltFreq;
    const scaleY = Math.cos(tilt);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, Math.abs(scaleY) < 0.22 ? 0.22 : scaleY);
    ctx.globalAlpha = p.opacity;
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
}

function drawBaseChampionCard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  payload: ChampionExportPayload,
  cupImg: HTMLImageElement | null,
  avatarImg: HTMLImageElement | null
) {
  const s = width / 1200; // canonical 1200x900 coordinate system scaled cleanly

  ctx.save();
  ctx.scale(s, s);

  const W = 1200;
  const H = 900;

  // 1. Deep Masters Emerald Stadium Backdrop
  ctx.fillStyle = '#06150E';
  ctx.fillRect(0, 0, W, H);

  const spotlight = ctx.createRadialGradient(W / 2, 0, 40, W / 2, 120, 820);
  spotlight.addColorStop(0, 'rgba(232, 193, 90, 0.28)');
  spotlight.addColorStop(0.45, 'rgba(0, 103, 71, 0.36)');
  spotlight.addColorStop(1, 'rgba(6, 21, 14, 0.98)');
  ctx.fillStyle = spotlight;
  ctx.fillRect(0, 0, W, H);

  // Outer frame border + gold top bar
  drawRoundedRect(ctx, 20, 20, W - 40, H - 40, 28);
  ctx.strokeStyle = 'rgba(232, 193, 90, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const topRule = ctx.createLinearGradient(160, 0, W - 160, 0);
  topRule.addColorStop(0, 'rgba(244, 214, 126, 0)');
  topRule.addColorStop(0.5, '#F4D67E');
  topRule.addColorStop(1, 'rgba(244, 214, 126, 0)');
  ctx.fillStyle = topRule;
  ctx.fillRect(160, 21, W - 320, 5);

  // 2. Centered Header: Year + Giant CHAMPION + Subtitle
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  ctx.font = '700 40px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillStyle = '#F3D37A';
  ctx.fillText(String(payload.season), W / 2, 54);

  ctx.save();
  ctx.font = '700 116px "Barlow Condensed", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FAF8F2';
  ctx.fillText('CHAMPION', W / 2, 92);
  ctx.restore();

  ctx.font = '600 18px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#C8DBD0';
  ctx.fillText(payload.titleLabel, W / 2, 218);

  // 3. Three-Column Showcase Stage (Left Trophy | Center Portrait | Right Stacked Stats)
  const stageTop = 268;
  const stageH = 524;
  const colGap = 28;
  const sidePad = 60;
  const colW = (W - sidePad * 2 - colGap * 2) / 3; // 341.33px

  const col1X = sidePad;
  const col2X = sidePad + colW + colGap;
  const col3X = sidePad + (colW + colGap) * 2;

  // --- Left Bay: The Presidents Cup ---
  drawRoundedRect(ctx, col1X, stageTop, colW, stageH, 22);
  ctx.fillStyle = 'rgba(7, 27, 18, 0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(212, 168, 67, 0.34)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cupGlow = ctx.createRadialGradient(
    col1X + colW / 2,
    stageTop + 215,
    18,
    col1X + colW / 2,
    stageTop + 215,
    165
  );
  cupGlow.addColorStop(0, 'rgba(232, 193, 90, 0.22)');
  cupGlow.addColorStop(1, 'rgba(232, 193, 90, 0)');
  ctx.fillStyle = cupGlow;
  ctx.fillRect(col1X + 10, stageTop + 20, colW - 20, 390);

  if (cupImg) {
    drawImageContain(ctx, cupImg, col1X + 34, stageTop + 34, colW - 68, 360);
  }

  ctx.beginPath();
  ctx.moveTo(col1X + 30, stageTop + 426);
  ctx.lineTo(col1X + colW - 30, stageTop + 426);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '700 26px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillStyle = '#F3D37A';
  ctx.fillText('THE PRESIDENTS CUP', col1X + colW / 2, stageTop + 442);

  ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#9CB8A8';
  ctx.fillText('Professional Gridiron Association', col1X + colW / 2, stageTop + 478);

  // --- Center Hero Bay: Champion Portrait & Name ---
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, col2X, stageTop, colW, stageH, 22);
  ctx.fillStyle = 'rgba(7, 27, 18, 0.96)';
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, col2X, stageTop, colW, stageH, 22);
  ctx.strokeStyle = 'rgba(232, 193, 90, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const imgBoxPad = 26;
  const imgBoxSize = colW - imgBoxPad * 2; // ~289px
  const imgBoxX = col2X + imgBoxPad;
  const imgBoxY = stageTop + 26;
  const isJacket = isDarkBackdropAvatarUrl(payload.avatarUrl);

  ctx.save();
  drawRoundedRect(ctx, imgBoxX, imgBoxY, imgBoxSize, imgBoxSize, 16);
  ctx.clip();
  ctx.fillStyle = isJacket ? '#05091E' : '#ECE2C8';
  ctx.fillRect(imgBoxX, imgBoxY, imgBoxSize, imgBoxSize);

  if (avatarImg) {
    if (isJacket) {
      drawImageCoverTop(ctx, avatarImg, imgBoxX, imgBoxY, imgBoxSize, imgBoxSize);
    } else {
      drawImageContain(
        ctx,
        avatarImg,
        imgBoxX + 10,
        imgBoxY + 10,
        imgBoxSize - 20,
        imgBoxSize - 20
      );
    }
  } else {
    ctx.fillStyle = '#0C2B1E';
    ctx.fillRect(imgBoxX, imgBoxY, imgBoxSize, imgBoxSize);
    ctx.font = '700 84px "Barlow Condensed", system-ui, sans-serif';
    ctx.fillStyle = '#F3D37A';
    ctx.textBaseline = 'middle';
    const initials = (
      (payload.firstName[0] || '') + (payload.lastName[0] || '')
    ).toUpperCase() || 'PG';
    ctx.fillText(initials, imgBoxX + imgBoxSize / 2, imgBoxY + imgBoxSize / 2);
    ctx.textBaseline = 'top';
  }
  ctx.restore();

  drawRoundedRect(ctx, imgBoxX, imgBoxY, imgBoxSize, imgBoxSize, 16);
  ctx.strokeStyle = 'rgba(232, 193, 90, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const nameTop = imgBoxY + imgBoxSize + 24;
  if (payload.firstName) {
    ctx.font = '700 20px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F3D37A';
    ctx.fillText(payload.firstName.toUpperCase(), col2X + colW / 2, nameTop);
  }

  // Auto-fit Last Name if long
  let lastFontSize = 62;
  ctx.font = `700 ${lastFontSize}px "Barlow Condensed", system-ui, sans-serif`;
  while (
    ctx.measureText(payload.lastName.toUpperCase()).width > colW - 36 &&
    lastFontSize > 34
  ) {
    lastFontSize -= 4;
    ctx.font = `700 ${lastFontSize}px "Barlow Condensed", system-ui, sans-serif`;
  }
  ctx.fillStyle = '#FAF8F2';
  ctx.fillText(
    payload.lastName.toUpperCase(),
    col2X + colW / 2,
    payload.firstName ? nameTop + 26 : nameTop + 10
  );

  ctx.font = '500 18px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#9CB8A8';
  ctx.fillText(payload.teamName, col2X + colW / 2, stageTop + stageH - 42);

  // --- Right Bay: Stacked RECORD & AVG POINTS Cards ---
  const statGap = 24;
  const statH = (stageH - statGap) / 2; // 250px each

  const drawStatTile = (
    y: number,
    label: string,
    value: string,
    sub: string,
    valueColor: string
  ) => {
    drawRoundedRect(ctx, col3X, y, colW, statH, 22);
    ctx.fillStyle = 'rgba(7, 27, 18, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 168, 67, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 19px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#F3D37A';
    ctx.fillText(label, col3X + colW / 2, y + 40);

    ctx.beginPath();
    ctx.moveTo(col3X + colW / 2 - 78, y + 72);
    ctx.lineTo(col3X + colW / 2 + 78, y + 72);
    ctx.strokeStyle = 'rgba(212, 168, 67, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 66px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = valueColor;
    ctx.fillText(value, col3X + colW / 2, y + 102);

    ctx.font = '500 15px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = '#9CB8A8';
    ctx.fillText(sub, col3X + colW / 2, y + 188);
  };

  drawStatTile(
    stageTop,
    'RECORD',
    payload.recordText,
    `${payload.season} Regular Season`,
    '#FAF8F2'
  );
  drawStatTile(
    stageTop + statH + statGap,
    'AVG POINTS',
    payload.avgPointsText,
    'Regular Season PPG',
    '#4ADE80'
  );

  // 4. Clean Bottom Footer Bar
  const footerY = stageTop + stageH + 34;
  ctx.beginPath();
  ctx.moveTo(sidePad, footerY - 12);
  ctx.lineTo(W - sidePad, footerY - 12);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '500 16px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#C8DBD0';
  const leftFooter =
    payload.finalScoreLine && !payload.finalScoreLine.startsWith('Preview')
      ? payload.finalScoreLine
      : `Reigning ${payload.season} Presidents Cup Champion`;
  ctx.fillText(leftFooter, sidePad, footerY + 6);

  ctx.textAlign = 'right';
  ctx.font = '600 15px "DM Sans", system-ui, sans-serif';
  ctx.fillStyle = '#E8C15A';
  ctx.fillText('PROFESSIONAL GRIDIRON ASSOCIATION · EST. 2012', W - sidePad, footerY + 6);

  ctx.restore();
}

function buildFilename(payload: ChampionExportPayload, ext: 'png' | 'gif'): string {
  const slug = `${payload.firstName} ${payload.lastName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${payload.season}-pga-champion-${slug || 'winner'}.${ext}`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function exportChampionGraphicPng(payload: ChampionExportPayload): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const [cupImg, avatarImg] = await Promise.all([
    loadImage(PRESIDENTS_CUP_IMAGE),
    loadImage(payload.avatarUrl),
  ]);

  const width = 1200;
  const height = 900;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to initialize canvas for PNG export.');

  drawBaseChampionCard(ctx, width, height, payload, cupImg, avatarImg);
  const confetti = buildSeamlessConfetti(width, height, 92);
  drawConfettiFrame(ctx, confetti, width, height, 0.22);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1)
  );
  if (!blob) throw new Error('Could not generate PNG image.');

  triggerDownload(blob, buildFilename(payload, 'png'));
}

export async function exportChampionGraphicGif(
  payload: ChampionExportPayload,
  onProgress?: (pct: number) => void
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const [cupImg, avatarImg] = await Promise.all([
    loadImage(PRESIDENTS_CUP_IMAGE),
    loadImage(payload.avatarUrl),
  ]);

  const width = 800;
  const height = 600;
  const totalFrames = 26;
  const frameDelayMs = 70;

  // Render static base graphic once for fast encoding
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = width;
  baseCanvas.height = height;
  const baseCtx = baseCanvas.getContext('2d');
  if (!baseCtx) throw new Error('Unable to initialize base canvas for GIF export.');
  drawBaseChampionCard(baseCtx, width, height, payload, cupImg, avatarImg);

  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = width;
  frameCanvas.height = height;
  const frameCtx = frameCanvas.getContext('2d', { willReadFrequently: true });
  if (!frameCtx) throw new Error('Unable to initialize frame canvas for GIF export.');

  const confetti = buildSeamlessConfetti(width, height, 84);

  // Build one consistent 256-color palette from the first frame (includes full card + confetti colors)
  frameCtx.drawImage(baseCanvas, 0, 0);
  drawConfettiFrame(frameCtx, confetti, width, height, 0);
  const firstRgba = frameCtx.getImageData(0, 0, width, height).data;
  const palette = quantize(firstRgba, 256, { format: 'rgb565' });

  const gif = GIFEncoder();

  for (let frame = 0; frame < totalFrames; frame++) {
    const t = frame / totalFrames;
    frameCtx.clearRect(0, 0, width, height);
    frameCtx.drawImage(baseCanvas, 0, 0);
    drawConfettiFrame(frameCtx, confetti, width, height, t);

    const { data } = frameCtx.getImageData(0, 0, width, height);
    const index = applyPalette(data, palette, 'rgb565');
    gif.writeFrame(index, width, height, {
      palette: frame === 0 ? palette : undefined,
      delay: frameDelayMs,
      repeat: 0,
    });

    if (onProgress) {
      onProgress(Math.round(((frame + 1) / totalFrames) * 100));
    }

    // Yield periodically so the UI remains responsive while encoding
    if (frame % 4 === 3) {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  const arrayBuffer = new Uint8Array(bytes).buffer;
  const blob = new Blob([arrayBuffer], { type: 'image/gif' });
  triggerDownload(blob, buildFilename(payload, 'gif'));
}
