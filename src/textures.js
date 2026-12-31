// High-resolution procedural CanvasTextures for Three.js 3D Cờ Tỷ Phú Vĩnh Phát Hugo
import * as THREE from 'three';
import { BOARD, GROUPS, BILLS } from './data.js';

function makeTexture(canvas, srgb = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// 1. Warm Wood Grain Table Texture
export function createWoodTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#5c3a21';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 220; i++) {
    const y = (i / 220) * 512;
    const h = 1.5 + Math.random() * 4.5;
    const shade = Math.random() > 0.5 ? 'rgba(34,18,7,0.22)' : 'rgba(138,88,46,0.18)';
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      ctx.lineTo(x, y + Math.sin(x * 0.015 + i * 0.25) * 4);
    }
    ctx.lineTo(512, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }
  // Subtle wood planks seam
  ctx.strokeStyle = 'rgba(20,10,3,0.35)';
  ctx.lineWidth = 2;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = makeTexture(c, true);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

// 2. Classic Vietnamese Dice Face Texture (1 and 4 are RED, 2,3,5,6 are dark navy/black!)
export function createDiceFaceTexture(value) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Ivory plastic background with subtle inset bevel
  ctx.fillStyle = '#faf8f2';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#d6d1c4';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  const isRed = (value === 1 || value === 4);
  ctx.fillStyle = isRed ? '#dc2626' : '#18181b';

  const pos = {
    tl: [68, 68], tc: [128, 68], tr: [188, 68],
    ml: [68, 128], mc: [128, 128], mr: [188, 128],
    bl: [68, 188], bc: [128, 188], br: [188, 188]
  };
  const layouts = {
    1: ['mc'],
    2: ['tl', 'br'],
    3: ['tl', 'mc', 'br'],
    4: ['tl', 'tr', 'bl', 'br'],
    5: ['tl', 'tr', 'mc', 'bl', 'br'],
    6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br']
  };
  const r = value === 1 ? 30 : 22;
  for (const key of layouts[value]) {
    const [x, y] = pos[key];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Tiny glossy highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isRed ? '#dc2626' : '#18181b';
  }
  return makeTexture(c, true);
}

// 3. Banknote Top Texture for 3D Cash Stacks on the Banker's Tray
export function createBillTexture(bill) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 152;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bill.outer;
  ctx.fillRect(0, 0, 320, 152);
  ctx.fillStyle = bill.inner;
  ctx.fillRect(12, 12, 296, 128);

  ctx.strokeStyle = bill.ink;
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 284, 116);

  ctx.fillStyle = bill.ink;
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('VP VĨNH PHÁT', 28, 38);
  ctx.textAlign = 'right';
  ctx.fillText('$' + bill.value, 292, 38);

  ctx.textAlign = 'center';
  ctx.font = '900 20px sans-serif';
  ctx.fillText('CỜ TỶ PHÚ!', 160, 68);

  ctx.font = '900 54px sans-serif';
  ctx.fillText(String(bill.value), 160, 120);

  return makeTexture(c, true);
}

// 4. Classic Blue Vĩnh Phát Hugo Box Lid Texture
export function createBoxLidTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 480;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 768, 480);
  grad.addColorStop(0, '#1d4ed8');
  grad.addColorStop(0.55, '#2563eb');
  grad.addColorStop(1, '#0284c7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 480);

  // Decorative sky arc
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.arc(440, 260, 260, 0, Math.PI * 2);
  ctx.fill();

  // VP VĨNH PHÁT Logo
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(28, 24, 58, 44);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 24, 58, 44);
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VP', 57, 55);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px sans-serif';
  ctx.fillText('VĨNH PHÁT', 98, 55);

  // Castle silhouette on right
  ctx.fillStyle = '#7c2d12';
  ctx.fillRect(490, 180, 210, 145);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(530, 130, 80, 195);
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(520, 130); ctx.lineTo(570, 62); ctx.lineTo(620, 130); ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(470, 92, 32, 0, Math.PI * 2);
  ctx.fill();

  // Hugo cartoon emblem on left
  drawHugoMascot(ctx, 180, 235, 0.72);

  // Slogan & Title
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fef08a';
  ctx.font = '900 26px sans-serif';
  ctx.fillText('AI MÀ TÀI THẾ', 384, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 24px sans-serif';
  ctx.fillText('AI MAY MẮN THẾ', 384, 336);

  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffffff';
  ctx.font = '900 78px sans-serif';
  ctx.strokeText('Tỷ Phú?', 384, 422);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('Tỷ Phú?', 384, 422);

  return makeTexture(c, true);
}

// 5. Card Deck Top Texture (CƠ HỘI Red / KHÍ VẬN Yellow)
export function createDeckTopTexture(isChance) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 230;
  const ctx = c.getContext('2d');

  ctx.fillStyle = isChance ? '#dc2626' : '#facc15';
  ctx.fillRect(0, 0, 360, 230);
  ctx.strokeStyle = isChance ? '#fef2f2' : '#713f12';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 14, 332, 202);

  ctx.fillStyle = isChance ? '#ffffff' : '#713f12';
  ctx.textAlign = 'center';
  ctx.font = '900 42px sans-serif';
  ctx.fillText(isChance ? 'CƠ HỘI' : 'KHÍ VẬN', 180, 108);
  ctx.font = '900 64px sans-serif';
  ctx.fillText(isChance ? '?' : '$', 180, 182);

  return makeTexture(c, true);
}

// Helper: Draw classic yellow Hugo mascot holding $ money bag on any Canvas2D
function drawHugoMascot(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Flying bills
  const bills = [
    { x: -135, y: -95, r: -0.35 },
    { x: 95, y: -115, r: 0.4 },
    { x: -145, y: -25, r: 0.2 }
  ];
  for (const b of bills) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.r);
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.fillRect(-30, -16, 60, 32);
    ctx.strokeRect(-30, -16, 60, 32);
    ctx.fillStyle = '#451a03';
    ctx.font = '900 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', 0, 7);
    ctx.restore();
  }

  // Fan of cash in right hand
  ctx.save();
  ctx.translate(82, -88);
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(-0.2 + i * 0.25);
    ctx.fillStyle = i === 1 ? '#f59e0b' : '#d97706';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-10, -45, 22, 52);
    ctx.strokeRect(-10, -45, 22, 52);
    ctx.restore();
  }
  ctx.restore();

  // Legs
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(-78, 92, 46, 18, -0.25, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(84, 65, 42, 18, -0.42, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Green overalls torso
  ctx.fillStyle = '#15803d';
  ctx.strokeStyle = '#14532d';
  ctx.beginPath();
  ctx.ellipse(6, 48, 56, 48, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Raised arm
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(46, 20);
  ctx.quadraticCurveTo(80, -10, 82, -52);
  ctx.stroke();

  // Ears
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(-66, -42, 30, 13, 0.45, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(66, -46, 30, 13, -0.45, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Spiky black hair
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.moveTo(-20, -78);
  ctx.lineTo(-32, -118);
  ctx.lineTo(-4, -96);
  ctx.lineTo(8, -128);
  ctx.lineTo(24, -94);
  ctx.lineTo(42, -112);
  ctx.lineTo(30, -76);
  ctx.closePath();
  ctx.fill();

  // Head
  ctx.fillStyle = '#fde047';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -24, 52, 50, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Eyes
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(-16, -34, 13, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(16, -34, 13, 17, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#18181b';
  ctx.beginPath(); ctx.arc(-13, -32, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(14, -32, 5.5, 0, Math.PI * 2); ctx.fill();

  // Nose & big smile
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.ellipse(0, -14, 17, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-28, -2);
  ctx.quadraticCurveTo(0, 26, 28, -2);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Money bag with big $
  ctx.save();
  ctx.translate(-34, 58);
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -38); ctx.lineTo(16, -38); ctx.lineTo(8, -22); ctx.lineTo(-8, -22); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ea8c2e';
  ctx.beginPath();
  ctx.ellipse(0, 12, 42, 46, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#18181b';
  ctx.font = '900 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', 0, 28);
  ctx.restore();

  ctx.restore();
}

// Helper: wrap uppercase street names nicely inside a tile
function drawWrappedText(ctx, text, cx, startY, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? current + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  lines.forEach((line, i) => {
    ctx.fillText(line, cx, startY + i * lineHeight);
  });
}

// 6. Ultra-crisp 2048x2048 Board Surface Texture (matches Vĩnh Phát Hugo 1:1!)
// Geometry layout constants (shared with scene3d.js!)
// Board size in world units = 12.1 x 12.1: corner = 1.55, side tile = 1.00 => 1.55 + 9*1.00 + 1.55 = 12.10
export const BOARD_UNITS = 12.1;
export const CORNER_U = 1.55;
export const TILE_U = 1.0;

// Returns { x, z, w, d, rotY, side } in world coordinates centered at (0,0)
// Orientation matches Vĩnh Phát photo:
//   Square 0 (BẮT ĐẦU) = bottom-left (-x, +z)
//   Squares 1..9 = left edge going UP (-x, +z -> -z)
//   Square 10 (Ở TÙ) = top-left (-x, -z)
//   Squares 11..19 = top edge going RIGHT (-x -> +x, -z)
//   Square 20 (BÃI ĐẬU XE) = top-right (+x, -z)
//   Squares 21..29 = right edge going DOWN (+x, -z -> +z)
//   Square 30 (VÀO TÙ) = bottom-right (+x, +z)
//   Squares 31..39 = bottom edge going LEFT (+x -> -x, +z)
export function getSquareWorldRect(id) {
  const half = BOARD_UNITS / 2; // 6.05
  if (id === 0) {
    return { x: -half + CORNER_U / 2, z: half - CORNER_U / 2, w: CORNER_U, d: CORNER_U, side: 'corner' };
  }
  if (id > 0 && id < 10) {
    const idx = id - 1; // 0..8 bottom to top
    return {
      x: -half + CORNER_U / 2,
      z: (half - CORNER_U) - (idx + 0.5) * TILE_U,
      w: CORNER_U,
      d: TILE_U,
      side: 'left'
    };
  }
  if (id === 10) {
    return { x: -half + CORNER_U / 2, z: -half + CORNER_U / 2, w: CORNER_U, d: CORNER_U, side: 'corner' };
  }
  if (id > 10 && id < 20) {
    const idx = id - 11; // 0..8 left to right
    return {
      x: (-half + CORNER_U) + (idx + 0.5) * TILE_U,
      z: -half + CORNER_U / 2,
      w: TILE_U,
      d: CORNER_U,
      side: 'top'
    };
  }
  if (id === 20) {
    return { x: half - CORNER_U / 2, z: -half + CORNER_U / 2, w: CORNER_U, d: CORNER_U, side: 'corner' };
  }
  if (id > 20 && id < 30) {
    const idx = id - 21; // 0..8 top to bottom
    return {
      x: half - CORNER_U / 2,
      z: (-half + CORNER_U) + (idx + 0.5) * TILE_U,
      w: CORNER_U,
      d: TILE_U,
      side: 'right'
    };
  }
  if (id === 30) {
    return { x: half - CORNER_U / 2, z: half - CORNER_U / 2, w: CORNER_U, d: CORNER_U, side: 'corner' };
  }
  // 31..39 bottom edge right to left
  const idx = id - 31;
  return {
    x: (half - CORNER_U) - (idx + 0.5) * TILE_U,
    z: half - CORNER_U / 2,
    w: TILE_U,
    d: CORNER_U,
    side: 'bottom'
  };
}

export function createBoardTexture() {
  const S = 2048;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const pxPerU = S / BOARD_UNITS;
  const half = BOARD_UNITS / 2;

  const toPxX = (wx) => (wx + half) * pxPerU;
  const toPxY = (wz) => (wz + half) * pxPerU;

  // Paper cream base
  ctx.fillStyle = '#faf7ef';
  ctx.fillRect(0, 0, S, S);

  // Subtle inner center panel
  const cPx = CORNER_U * pxPerU;
  const innerSize = S - 2 * cPx;
  const centerGrad = ctx.createRadialGradient(S / 2, S / 2, 40, S / 2, S / 2, innerSize * 0.65);
  centerGrad.addColorStop(0, '#ffffff');
  centerGrad.addColorStop(1, '#f4efe2');
  ctx.fillStyle = centerGrad;
  ctx.fillRect(cPx, cPx, innerSize, innerSize);

  // Center Hugo mascot + title + deck outlines
  drawHugoMascot(ctx, S * 0.51, S * 0.49, 2.2);

  // Red CƠ HỘI printed outline (bottom-left diagonal)
  ctx.save();
  ctx.translate(S * 0.34, S * 0.67);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-150, -95, 300, 190);
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 6;
  ctx.strokeRect(-150, -95, 300, 190);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CƠ HỘI', 0, 145);
  ctx.restore();

  // Yellow KHÍ VẬN printed outline (top-right diagonal)
  ctx.save();
  ctx.translate(S * 0.66, S * 0.34);
  ctx.rotate(-Math.PI / 4);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-150, -95, 300, 190);
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 6;
  ctx.strokeRect(-150, -95, 300, 190);
  ctx.fillStyle = '#a16207';
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KHÍ VẬN', 0, -118);
  ctx.restore();

  // Iconic tilted "CỜ TỶ PHÚ!" lettering
  ctx.save();
  ctx.translate(S * 0.63, S * 0.68);
  ctx.rotate(-0.42);
  ctx.font = '900 94px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('CỜ TỶ PHÚ!', 0, 0);
  ctx.fillStyle = '#dc2626';
  ctx.fillText('CỜ TỶ PHÚ', -22, 0);
  ctx.fillStyle = '#eab308';
  ctx.fillText('!', 256, 0);
  ctx.restore();

  // Draw all 40 tiles
  for (const sq of BOARD) {
    const r = getSquareWorldRect(sq.id);
    const x = toPxX(r.x - r.w / 2);
    const y = toPxY(r.z - r.d / 2);
    const w = r.w * pxPerU;
    const h = r.d * pxPerU;

    ctx.save();
    // Base tile background
    ctx.fillStyle = sq.type === 'chest' ? '#fde047' : '#ffffff';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#2b2620';
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);

    // Rotate tile local coordinate system so "top" of tile always points toward center of board!
    ctx.translate(x + w / 2, y + h / 2);
    let tileW = w;
    let tileH = h;
    if (r.side === 'left') {
      ctx.rotate(Math.PI / 2);
      tileW = h; tileH = w;
    } else if (r.side === 'top') {
      ctx.rotate(Math.PI);
    } else if (r.side === 'right') {
      ctx.rotate(-Math.PI / 2);
      tileW = h; tileH = w;
    }

    if (r.side === 'corner') {
      drawCornerTile(ctx, sq, tileW, tileH);
    } else {
      drawEdgeTile(ctx, sq, tileW, tileH);
    }

    ctx.restore();
  }

  // Outer double border
  ctx.strokeStyle = '#1f1b16';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, S - 10, S - 10);

  return makeTexture(c, true);
}

function drawCornerTile(ctx, sq, w, h) {
  ctx.textAlign = 'center';
  if (sq.type === 'go') {
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#b91c1c';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Lãnh lương $200', 0, -48);
    ctx.font = '900 42px sans-serif';
    ctx.fillText('BẮT ĐẦU', 0, 8);
    ctx.restore();
    // Red upward arrow on left side
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, -h * 0.32);
    ctx.lineTo(-w * 0.24, -h * 0.14);
    ctx.lineTo(-w * 0.30, -h * 0.14);
    ctx.lineTo(-w * 0.30, h * 0.30);
    ctx.lineTo(-w * 0.38, h * 0.30);
    ctx.lineTo(-w * 0.38, -h * 0.14);
    ctx.lineTo(-w * 0.44, -h * 0.14);
    ctx.closePath();
    ctx.fill();
  } else if (sq.type === 'jail') {
    // Inner orange-grey jail box
    ctx.fillStyle = '#e5e7eb';
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 4;
    ctx.fillRect(-w * 0.18, -h * 0.18, w * 0.62, h * 0.62);
    ctx.strokeRect(-w * 0.18, -h * 0.18, w * 0.62, h * 0.62);
    // Bars
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const bx = -w * 0.08 + i * 38;
      ctx.beginPath();
      ctx.moveTo(bx, -h * 0.18);
      ctx.lineTo(bx, h * 0.44);
      ctx.stroke();
    }
    ctx.fillStyle = '#18181b';
    ctx.font = '900 32px sans-serif';
    ctx.fillText('Ở TÙ', w * 0.13, h * 0.18);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 26px sans-serif';
    ctx.fillText('THĂM TÙ', -w * 0.02, -h * 0.28);
  } else if (sq.type === 'park') {
    ctx.save();
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 28px sans-serif';
    ctx.fillText('BÃI ĐẬU XE', 0, -56);
    // Red car icon
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-44, -22, 88, 36);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(-28, -38, 56, 20);
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(-26, 18, 12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(26, 18, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 28px sans-serif';
    ctx.fillText('MIỄN PHÍ', 0, 68);
    ctx.restore();
  } else if (sq.type === 'gojail') {
    ctx.save();
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(0, -18, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 44px sans-serif';
    ctx.fillText('!', 0, -2);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '900 36px sans-serif';
    ctx.fillText('VÀO TÙ', 0, 66);
    ctx.restore();
  }
}

function drawEdgeTile(ctx, sq, w, h) {
  ctx.textAlign = 'center';
  if (sq.type === 'prop') {
    const grp = GROUPS[sq.group];
    const barH = h * 0.23;
    ctx.fillStyle = grp.color;
    ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w - 4, barH);
    ctx.strokeStyle = '#2b2620';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + barH);
    ctx.lineTo(w / 2, -h / 2 + barH);
    ctx.stroke();

    ctx.fillStyle = '#18181b';
    ctx.font = '800 21px sans-serif';
    drawWrappedText(ctx, sq.name, 0, -h / 2 + barH + 34, w - 16, 25);

    ctx.fillStyle = '#374151';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('$' + sq.price, 0, h / 2 - 22);
  } else if (sq.type === 'chance') {
    ctx.fillStyle = '#18181b';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('CƠ HỘI', 0, -h / 2 + 44);
    ctx.fillStyle = '#dc2626';
    ctx.font = '900 112px sans-serif';
    ctx.fillText('?', 0, 56);
  } else if (sq.type === 'chest') {
    ctx.fillStyle = '#713f12';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('KHÍ VẬN', 0, -h / 2 + 44);
    // Money bag icon
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 26, 36, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.font = '900 42px sans-serif';
    ctx.fillText('$', 0, 42);
  } else if (sq.type === 'bus') {
    ctx.fillStyle = '#18181b';
    ctx.font = '800 20px sans-serif';
    drawWrappedText(ctx, sq.name, 0, -h / 2 + 32, w - 14, 24);
    // Green Saigon bus icon
    ctx.fillStyle = '#15803d';
    ctx.fillRect(-38, -2, 76, 44);
    ctx.fillStyle = '#bbf7d0';
    ctx.fillRect(-30, 6, 60, 18);
    ctx.fillStyle = '#18181b';
    ctx.beginPath(); ctx.arc(-22, 46, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, 46, 9, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 24px sans-serif';
    ctx.fillText('$' + sq.price, 0, h / 2 - 20);
  } else if (sq.type === 'util') {
    ctx.fillStyle = '#18181b';
    ctx.font = '800 20px sans-serif';
    drawWrappedText(ctx, sq.name, 0, -h / 2 + 32, w - 14, 24);
    ctx.fillStyle = sq.icon === 'bulb' ? '#eab308' : '#0284c7';
    ctx.beginPath();
    ctx.arc(0, 20, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px sans-serif';
    ctx.fillText(sq.icon === 'bulb' ? '⚡' : '💧', 0, 32);
    ctx.fillStyle = '#18181b';
    ctx.font = '900 24px sans-serif';
    ctx.fillText('$' + sq.printedPrice, 0, h / 2 - 20);
  } else if (sq.type === 'tax') {
    ctx.fillStyle = '#991b1b';
    ctx.font = '900 21px sans-serif';
    drawWrappedText(ctx, sq.name, 0, -h / 2 + 44, w - 16, 25);
    ctx.fillStyle = '#374151';
    ctx.font = '800 22px sans-serif';
    drawWrappedText(ctx, sq.sub, 0, 34, w - 16, 26);
  }
}

export { BILLS };
