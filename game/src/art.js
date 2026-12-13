// art.js — hand-drawn canvas art: every species drawn from its own parameters,
// the fisher, and harbour props. Bright flat shapes with dark outlines so the
// game reads at a glance, even shrunk to a thumbnail.

export const INK = '#173a4d';

export function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(255,252,244,0.96)', r = 18) {
  ctx.save();
  ctx.shadowColor = 'rgba(10,50,80,0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, x, y, w, h, r);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function outlinedText(ctx, str, x, y, size, fill, align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

const SHAPE_H = { slim:0.30, round:0.40, deep:0.48, long:0.26, eel:0.16, torpedo:0.34, ray:0.20, bill:0.30 };

// Draw one fish centred at (x,y), `len` px nose-to-tail, head pointing +x when
// dir=1. wiggle bends the tail; silhouette paints it harbour-navy for the log.
export function drawFish(ctx, sp, x, y, len, dir = 1, wiggle = 0, silhouette = false) {
  const body = silhouette ? '#274b63' : sp.body;
  const belly = silhouette ? '#274b63' : sp.belly;
  const fin = silhouette ? '#1c3a4f' : sp.fin;
  const h = len * (SHAPE_H[sp.shape] || 0.36);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(wiggle * 6) * 0.045);
  const tailSwing = Math.sin(wiggle * 6) * len * 0.05;

  if (sp.shape === 'ray') {
    // Wide diamond wings with a whip tail.
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.05, -h * 1.9, -len * 0.42, -h * 0.4 + tailSwing);
    ctx.quadraticCurveTo(-len * 0.2, 0, -len * 0.42, h * 0.4 + tailSwing);
    ctx.quadraticCurveTo(len * 0.05, h * 1.9, len * 0.5, 0);
    ctx.fillStyle = body; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, len * 0.018); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, tailSwing);
    ctx.quadraticCurveTo(-len * 0.75, tailSwing * 2, -len * 0.95, tailSwing * 3 - h * 0.4);
    ctx.strokeStyle = fin; ctx.lineWidth = Math.max(2, len * 0.02); ctx.stroke();
    if (!silhouette) drawPattern(ctx, sp, len, h);
    drawEye(ctx, len * 0.34, -h * 0.25, len);
    ctx.restore();
    return;
  }

  // Tail fin first, behind the body.
  ctx.beginPath();
  const tailX = -len * 0.38;
  if (sp.shape === 'eel') {
    ctx.moveTo(tailX, 0);
    ctx.quadraticCurveTo(-len * 0.62, -h * 0.9 + tailSwing, -len * 0.55, tailSwing);
    ctx.quadraticCurveTo(-len * 0.62, h * 0.9 + tailSwing, tailX, 0);
  } else {
    ctx.moveTo(tailX, 0);
    ctx.lineTo(-len * 0.56, -h * 0.66 + tailSwing);
    ctx.quadraticCurveTo(-len * 0.47, tailSwing, -len * 0.56, h * 0.66 + tailSwing);
    ctx.closePath();
  }
  ctx.fillStyle = fin; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, len * 0.016); ctx.stroke();

  // Body: pointed nose, deep middle, narrow tail joint.
  const noseX = sp.shape === 'bill' ? len * 0.42 : len * 0.5;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.05, -h * 0.58, tailX, -h * 0.14);
  ctx.lineTo(tailX, h * 0.14);
  ctx.bezierCurveTo(-len * 0.05, h * 0.58, len * 0.28, h * 0.62, noseX, 0);
  ctx.closePath();
  ctx.fillStyle = body; ctx.fill();
  ctx.save();
  ctx.clip();
  // Pale belly along the lower half.
  ctx.beginPath();
  ctx.ellipse(len * 0.05, h * 0.52, len * 0.42, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = belly; ctx.fill();
  if (!silhouette) drawPattern(ctx, sp, len, h);
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, len * 0.018); ctx.stroke();

  // Dorsal fin (or the Aurum Carp's crown).
  ctx.beginPath();
  if (sp.crown && !silhouette) {
    const cx = len * 0.02, cy = -h * 0.52, s = len * 0.11;
    ctx.moveTo(cx - s, cy);
    ctx.lineTo(cx - s, cy - s * 0.9); ctx.lineTo(cx - s * 0.4, cy - s * 0.35);
    ctx.lineTo(cx, cy - s * 1.15); ctx.lineTo(cx + s * 0.4, cy - s * 0.35);
    ctx.lineTo(cx + s, cy - s * 0.9); ctx.lineTo(cx + s, cy);
    ctx.closePath();
    ctx.fillStyle = '#ffd94d'; ctx.fill(); ctx.stroke();
  } else {
    ctx.moveTo(-len * 0.16, -h * 0.5);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.9, len * 0.2, -h * 0.46);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.34, -len * 0.16, -h * 0.5);
    ctx.fillStyle = fin; ctx.fill(); ctx.stroke();
  }

  // Pectoral fin, flapping with the wiggle.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, h * 0.12);
  ctx.quadraticCurveTo(len * 0.02, h * (0.55 + Math.sin(wiggle * 6) * 0.12), -len * 0.06, h * 0.3);
  ctx.quadraticCurveTo(len * 0.06, h * 0.08, len * 0.16, h * 0.12);
  ctx.fillStyle = fin; ctx.fill(); ctx.stroke();

  if (sp.shape === 'bill') {
    ctx.beginPath();
    ctx.moveTo(noseX - 2, -h * 0.05);
    ctx.lineTo(len * 0.72, -h * 0.16);
    ctx.lineTo(noseX - 2, h * 0.08);
    ctx.closePath();
    ctx.fillStyle = fin; ctx.fill(); ctx.stroke();
  }
  if (sp.whiskers && !silhouette) {
    ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(noseX - len * 0.03, s * h * 0.12);
      ctx.quadraticCurveTo(noseX + len * 0.1, s * h * 0.4, noseX + len * 0.16, s * h * 0.62);
      ctx.stroke();
    }
  }
  // Gill curve and mouth.
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
  ctx.strokeStyle = 'rgba(23,58,77,0.45)'; ctx.lineWidth = Math.max(1.6, len * 0.012); ctx.stroke();
  ctx.beginPath();
  ctx.arc(noseX - len * 0.02, h * 0.08, len * 0.035, 0.2, 2.4);
  ctx.strokeStyle = INK; ctx.stroke();
  drawEye(ctx, len * 0.36, -h * 0.2, len, silhouette);
  ctx.restore();
}

function drawEye(ctx, x, y, len, silhouette = false) {
  const r = Math.max(2.4, len * 0.032);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = silhouette ? '#9fc6d8' : '#ffffff'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x + r * 0.25, y, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(x + r * 0.45, y - r * 0.3, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#fff'; ctx.fill();
}

function drawPattern(ctx, sp, len, h) {
  ctx.save();
  if (sp.pattern === 'band') {
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha = 0.55;
    for (const bx of [-0.22, -0.02, 0.18]) {
      ctx.beginPath();
      ctx.ellipse(len * bx, 0, len * 0.055, h * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'stripe') {
    ctx.strokeStyle = sp.fin; ctx.globalAlpha = 0.7;
    ctx.lineWidth = Math.max(2, len * 0.03);
    ctx.beginPath();
    ctx.moveTo(-len * 0.36, -h * 0.05);
    ctx.quadraticCurveTo(0, -h * 0.28, len * 0.44, -h * 0.1);
    ctx.stroke();
  } else if (sp.pattern === 'spot') {
    ctx.fillStyle = sp.fin; ctx.globalAlpha = 0.65;
    const spots = [[-0.28,-0.2],[-0.12,0.08],[0.02,-0.3],[0.14,0.02],[-0.2,0.28],[0.24,-0.18]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.ellipse(len * sx, h * sy, len * 0.035, len * 0.028, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'patch') {
    ctx.fillStyle = sp.fin; ctx.globalAlpha = 0.85;
    const patches = [[-0.24,-0.18,0.13],[0.05,0.1,0.16],[0.26,-0.22,0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * px, h * py, len * pr, h * pr * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scale') {
    ctx.strokeStyle = sp.fin; ctx.globalAlpha = 0.4;
    ctx.lineWidth = Math.max(1.4, len * 0.012);
    for (let row = -1; row <= 1; row++) {
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(len * (-0.28 + i * 0.14), h * row * 0.3, len * 0.07, 0.3, Math.PI - 0.3);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// The fisher: straw hat, teal jacket, holding the rod. Rod bend 0..1 shows tension.
// Returns the rod tip position so the line can be drawn from it.
export function drawFisher(ctx, x, y, bend, reelSpin) {
  const hipY = y - 62, shoulderY = y - 118, headY = y - 148;
  ctx.save();
  ctx.lineCap = 'round';
  // Legs and boots.
  ctx.strokeStyle = '#33566b'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 14, y - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 24, y - 6); ctx.stroke();
  ctx.fillStyle = '#8a5a2b';
  roundedRect(ctx, x - 30, y - 12, 30, 12, 5); ctx.fill();
  roundedRect(ctx, x + 12, y - 12, 32, 12, 5); ctx.fill();
  // Jacket.
  ctx.beginPath();
  ctx.moveTo(x - 24, hipY + 8);
  ctx.quadraticCurveTo(x - 28, shoulderY, x - 6, shoulderY - 6);
  ctx.lineTo(x + 20, shoulderY - 2);
  ctx.quadraticCurveTo(x + 30, hipY, x + 22, hipY + 10);
  ctx.closePath();
  ctx.fillStyle = '#0e7c86'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  roundedRect(ctx, x - 25, hipY - 2, 50, 10, 4); ctx.fill(); ctx.stroke();
  // Head, smile, straw hat.
  ctx.beginPath(); ctx.arc(x + 4, headY, 24, 0, Math.PI * 2);
  ctx.fillStyle = '#f2b98a'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 14, headY - 2, 3.2, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(x + 12, headY + 8, 8, 0.15, Math.PI * 0.75);
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + 4, headY - 16, 40, 10, -0.06, 0, Math.PI * 2);
  ctx.fillStyle = '#f7c948'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x + 2, headY - 26, 22, 14, 0, Math.PI, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e64533';
  roundedRect(ctx, x - 20, headY - 24, 44, 8, 3); ctx.fill();

  // Arms reaching to the rod grip.
  const gripX = x + 58, gripY = shoulderY + 26;
  ctx.strokeStyle = '#0e7c86'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(x + 14, shoulderY + 8); ctx.lineTo(gripX - 16, gripY + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, shoulderY + 16); ctx.lineTo(gripX + 6, gripY - 2); ctx.stroke();
  ctx.fillStyle = '#f2b98a';
  ctx.beginPath(); ctx.arc(gripX - 14, gripY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gripX + 7, gripY - 2, 8, 0, Math.PI * 2); ctx.fill();

  // Rod: a tapered curve that bends harder as tension rises.
  const tipX = gripX + 215 - bend * 95;
  const tipY = gripY - 128 + bend * 92;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 22);
  ctx.quadraticCurveTo(gripX + 120, gripY - 118 + bend * 40, tipX, tipY);
  ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 7; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(gripX + 40, gripY - 52 + bend * 14);
  ctx.quadraticCurveTo(gripX + 150, gripY - 122 + bend * 52, tipX, tipY);
  ctx.strokeStyle = '#a86a33'; ctx.lineWidth = 4; ctx.stroke();
  // Reel with spinning handle.
  ctx.beginPath(); ctx.arc(gripX + 2, gripY + 20, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#c9d8e2'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  const ha = reelSpin;
  ctx.beginPath();
  ctx.moveTo(gripX + 2, gripY + 20);
  ctx.lineTo(gripX + 2 + Math.cos(ha) * 17, gripY + 20 + Math.sin(ha) * 17);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(gripX + 2 + Math.cos(ha) * 19, gripY + 20 + Math.sin(ha) * 19, 5, 0, Math.PI * 2);
  ctx.fillStyle = '#e64533'; ctx.fill();
  ctx.restore();
  return { x: tipX, y: tipY };
}

export function drawSplash(ctx, x, y, scale, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    const r = (14 + i * 16 + (t * 30 + i * 12) % 18) * scale;
    ctx.globalAlpha = 0.85 - i * 0.25;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI - Math.PI;
    const d = (26 + ((i * 37) % 30)) * scale;
    const px = x + Math.cos(a) * d * 1.5;
    const py = y + Math.sin(a) * d * 0.9 - ((t * 60 + i * 13) % 26) * scale;
    ctx.beginPath(); ctx.arc(px, py, 3.4 * scale, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawCoin(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d'; ctx.fill();
  ctx.strokeStyle = '#b7791f'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = '#e8a812'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'c', x, y + 1, r * 1.05, '#8a5a00', 'center', 900);
}

export function drawBaitIcon(ctx, baitId, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  if (baitId === 'worm') {
    ctx.strokeStyle = '#c95d7b'; ctx.lineWidth = s * 0.34;
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.2, -s * 0.55, s * 0.25, s * 0.1);
    ctx.quadraticCurveTo(s * 0.55, s * 0.5, s * 0.75, -s * 0.2);
    ctx.stroke();
  } else if (baitId === 'corn') {
    ctx.fillStyle = '#ffd94d'; ctx.strokeStyle = '#b7791f'; ctx.lineWidth = 2;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc((c - 1) * s * 0.42, (r - 1) * s * 0.42, s * 0.24, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  } else if (baitId === 'shrimp') {
    ctx.strokeStyle = '#ff8a5c'; ctx.lineWidth = s * 0.4;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, -0.4, Math.PI * 1.35); ctx.stroke();
    ctx.strokeStyle = '#d94f30'; ctx.lineWidth = s * 0.16;
    ctx.beginPath(); ctx.moveTo(s * 0.5, -s * 0.3); ctx.lineTo(s * 0.95, -s * 0.7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.55, -s * 0.15); ctx.lineTo(s * 1.0, -s * 0.25); ctx.stroke();
  } else { // glow lure
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.75, s * 0.34, -0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#7CFC9B'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(s * 0.42, -s * 0.18, s * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#5b7a8c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(-s * 0.1, s * 0.55, s * 0.28, Math.PI * 0.1, Math.PI * 1.5); ctx.stroke();
  }
  ctx.restore();
}
