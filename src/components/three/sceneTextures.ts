import * as THREE from 'three';

/**
 * Deterministic seeded PRNG so the spatial 3D composition is balanced
 * and artfully framed on every load.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Soft Gaussian optical lens halo sprite for photorealistic neural nodes,
 * photon packets, and depth-of-field dust motes.
 */
export function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.14, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.36)');
  grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-resolution procedural micro-etch silicon PCB trace texture + bump map.
 * Draws 45-degree bus routes, concentric pads, solder vias, and die silk lines.
 */
export function createPCBTextures(isDark: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 768;
  const rng = createRng(90210);

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base wafer substrate
  cCtx.fillStyle = isDark ? '#090e20' : '#ebe7fa';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  // Fine wafer crosshatch ground plane texture
  cCtx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.065)' : 'rgba(109, 40, 217, 0.07)';
  cCtx.lineWidth = 1;
  for (let i = 0; i <= size; i += 24) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, size);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(size, i);
    cCtx.stroke();
  }

  // Symmetrical differential-pair high-speed bus lanes radiating from center die
  const cx = size / 2;
  const cy = size / 2;
  const busAngles = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
  busAngles.forEach((angle) => {
    cCtx.save();
    bCtx.save();
    cCtx.translate(cx, cy);
    bCtx.translate(cx, cy);
    cCtx.rotate(angle);
    bCtx.rotate(angle);
    for (let lane = -5; lane <= 5; lane++) {
      const y = lane * 14;
      const isAccent = Math.abs(lane) % 3 === 0;
      cCtx.strokeStyle = isDark
        ? isAccent
          ? 'rgba(34, 211, 238, 0.58)'
          : 'rgba(129, 140, 248, 0.34)'
        : isAccent
          ? 'rgba(109, 40, 217, 0.44)'
          : 'rgba(79, 70, 229, 0.24)';
      cCtx.lineWidth = isAccent ? 2.6 : 1.5;
      cCtx.beginPath();
      cCtx.moveTo(155, y);
      cCtx.lineTo(255, y);
      cCtx.lineTo(285, y + Math.sign(lane || 1) * 16);
      cCtx.lineTo(352, y + Math.sign(lane || 1) * 16);
      cCtx.stroke();

      bCtx.strokeStyle = isAccent ? '#ececec' : '#969696';
      bCtx.lineWidth = isAccent ? 3.2 : 1.8;
      bCtx.beginPath();
      bCtx.moveTo(155, y);
      bCtx.lineTo(255, y);
      bCtx.lineTo(285, y + Math.sign(lane || 1) * 16);
      bCtx.lineTo(352, y + Math.sign(lane || 1) * 16);
      bCtx.stroke();

      // Termination pad dot
      cCtx.fillStyle = isDark ? 'rgba(103, 232, 249, 0.85)' : 'rgba(99, 102, 241, 0.65)';
      cCtx.beginPath();
      cCtx.arc(352, y + Math.sign(lane || 1) * 16, 3.2, 0, Math.PI * 2);
      cCtx.fill();
      bCtx.fillStyle = '#ffffff';
      bCtx.beginPath();
      bCtx.arc(352, y + Math.sign(lane || 1) * 16, 3.8, 0, Math.PI * 2);
      bCtx.fill();
    }
    cCtx.restore();
    bCtx.restore();
  });

  // Additional orthogonal + 45-degree micro-etch routing traces
  const traceCount = 48;
  for (let i = 0; i < traceCount; i++) {
    const startX = Math.floor(rng() * 24) * 32;
    const startY = Math.floor(rng() * 24) * 32;
    const seg1 = (2 + Math.floor(rng() * 4)) * 34;
    const diag = (1 + Math.floor(rng() * 3)) * 24;
    const dirX = rng() > 0.5 ? 1 : -1;
    const dirY = rng() > 0.5 ? 1 : -1;
    const isAccent = i % 5 === 0;

    const strokeColor = isDark
      ? isAccent
        ? 'rgba(34, 211, 238, 0.52)'
        : 'rgba(139, 92, 246, 0.28)'
      : isAccent
        ? 'rgba(109, 40, 217, 0.36)'
        : 'rgba(79, 70, 229, 0.19)';

    const midX = startX + dirX * seg1;
    const endX = midX + dirX * diag;
    const endY = startY + dirY * diag;
    const tailX = endX + dirX * 32;

    const drawPath = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(midX, startY);
      ctx.lineTo(endX, endY);
      ctx.lineTo(tailX, endY);
      ctx.stroke();
    };

    cCtx.strokeStyle = strokeColor;
    cCtx.lineWidth = isAccent ? 2.4 : 1.4;
    drawPath(cCtx);

    bCtx.strokeStyle = isAccent ? '#dadada' : '#7f7f7f';
    bCtx.lineWidth = isAccent ? 3 : 1.7;
    drawPath(bCtx);

    const drawVia = (x: number, y: number) => {
      cCtx.fillStyle = isDark ? 'rgba(217, 179, 108, 0.8)' : 'rgba(99, 102, 241, 0.55)';
      cCtx.beginPath();
      cCtx.arc(x, y, 4.2, 0, Math.PI * 2);
      cCtx.fill();
      cCtx.fillStyle = isDark ? '#050714' : '#f5f3ff';
      cCtx.beginPath();
      cCtx.arc(x, y, 1.9, 0, Math.PI * 2);
      cCtx.fill();

      bCtx.fillStyle = '#ffffff';
      bCtx.beginPath();
      bCtx.arc(x, y, 4.5, 0, Math.PI * 2);
      bCtx.fill();
    };
    drawVia(startX, startY);
    drawVia(tailX, endY);
  }

  // Outer dual perimeter silkscreen borders
  cCtx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(109, 40, 217, 0.36)';
  cCtx.lineWidth = 3.5;
  cCtx.strokeRect(22, 22, size - 44, size - 44);
  cCtx.strokeStyle = isDark ? 'rgba(192, 132, 252, 0.3)' : 'rgba(79, 70, 229, 0.24)';
  cCtx.lineWidth = 1.6;
  cCtx.strokeRect(36, 36, size - 72, size - 72);

  // Corner gold annular mounting rings & alignment crosshairs
  const fiducials = [
    [54, 54],
    [size - 54, 54],
    [54, size - 54],
    [size - 54, size - 54],
  ];
  fiducials.forEach(([fx, fy]) => {
    cCtx.strokeStyle = isDark ? 'rgba(217, 179, 108, 0.78)' : 'rgba(79, 70, 229, 0.55)';
    cCtx.lineWidth = 2.6;
    cCtx.beginPath();
    cCtx.arc(fx, fy, 15, 0, Math.PI * 2);
    cCtx.stroke();
    cCtx.strokeStyle = isDark ? 'rgba(34, 211, 238, 0.5)' : 'rgba(109, 40, 217, 0.45)';
    cCtx.lineWidth = 1.4;
    cCtx.beginPath();
    cCtx.moveTo(fx - 22, fy);
    cCtx.lineTo(fx + 22, fy);
    cCtx.moveTo(fx, fy - 22);
    cCtx.lineTo(fx, fy + 22);
    cCtx.stroke();
  });

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Brushed anodized metal IHS (Integrated Heat Spreader) die texture + bump map
 * with laser-etched tensor reticle, pin-1 chamfer triangle, and micro-branding.
 */
export function createHeatspreaderTextures(isDark: boolean): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rng = createRng(77412);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const cCtx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  // Base metallic gradient
  const grad = cCtx.createLinearGradient(0, 0, size, size);
  if (isDark) {
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#1e1b4b');
  } else {
    grad.addColorStop(0, '#f1edff');
    grad.addColorStop(0.5, '#ddd6fe');
    grad.addColorStop(1, '#e0f2fe');
  }
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine directional brushed-metal streaks
  for (let y = 0; y < size; y += 2) {
    const shade = 0.02 + rng() * 0.045;
    cCtx.fillStyle = isDark ? `rgba(226,232,240,${shade})` : `rgba(79,70,229,${shade * 0.7})`;
    cCtx.fillRect(0, y, size, 1);
    const bv = Math.floor(116 + rng() * 24);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 1);
  }

  // Precision milled frame + corner notches
  const accent = isDark ? 'rgba(56, 189, 248, 0.58)' : 'rgba(109, 40, 217, 0.45)';
  cCtx.strokeStyle = accent;
  cCtx.lineWidth = 3;
  cCtx.strokeRect(24, 24, size - 48, size - 48);
  bCtx.strokeStyle = '#ffffff';
  bCtx.lineWidth = 4;
  bCtx.strokeRect(24, 24, size - 48, size - 48);

  // Recessed central tensor chamber outline
  cCtx.strokeStyle = isDark ? 'rgba(192, 132, 252, 0.55)' : 'rgba(79, 70, 229, 0.42)';
  cCtx.lineWidth = 2;
  cCtx.strokeRect(72, 72, size - 144, size - 144);

  // Pin-1 alignment triangle in top-left corner
  cCtx.fillStyle = isDark ? 'rgba(217, 179, 108, 0.85)' : 'rgba(109, 40, 217, 0.7)';
  cCtx.beginPath();
  cCtx.moveTo(36, 36);
  cCtx.lineTo(62, 36);
  cCtx.lineTo(36, 62);
  cCtx.closePath();
  cCtx.fill();

  // Subtle laser-etched micro lettering along top & bottom edges
  cCtx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  cCtx.fillStyle = isDark ? 'rgba(148, 163, 184, 0.72)' : 'rgba(71, 85, 105, 0.65)';
  cCtx.textAlign = 'center';
  cCtx.textBaseline = 'middle';
  cCtx.fillText('MVX-NPU · TENSOR CORE', size / 2, 48);
  cCtx.font = '600 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  cCtx.fillStyle = isDark ? 'rgba(34, 211, 238, 0.65)' : 'rgba(109, 40, 217, 0.58)';
  cCtx.fillText('AI-SILICON · REV 4.2 · 04NM', size / 2, size - 46);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = 4;

  return { map, bumpMap };
}

/**
 * Calibrated gyroscopic telemetry ring texture (degree ticks, dashed arcs,
 * subtle sector indices) inspired by precision LiDAR / quantum instrumentation.
 */
export function createHUDRingTexture(isDark: boolean): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  const primary = isDark ? '56, 189, 248' : '109, 40, 217';
  const secondary = isDark ? '192, 132, 252' : '79, 70, 229';

  // Outer fine continuous circle
  ctx.strokeStyle = `rgba(${primary}, ${isDark ? 0.36 : 0.22})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 468, 0, Math.PI * 2);
  ctx.stroke();

  // Dashed mid telemetry arc segments
  ctx.lineWidth = 3.2;
  const arcs: Array<[number, number, string, number]> = [
    [-0.1, 0.65, primary, 0.58],
    [1.1, 1.9, secondary, 0.45],
    [2.35, 3.05, primary, 0.5],
    [3.55, 4.4, secondary, 0.48],
    [4.95, 5.75, primary, 0.42],
  ];
  arcs.forEach(([a0, a1, col, alpha]) => {
    ctx.strokeStyle = `rgba(${col}, ${isDark ? alpha : alpha * 0.65})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 444, a0, a1);
    ctx.stroke();
  });

  // Precision degree tick marks (72 ticks, every 5 deg; major every 30 deg)
  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = isMajor ? 404 : 420;
    const r1 = 434;
    ctx.strokeStyle = `rgba(${isMajor ? primary : secondary}, ${
      isDark ? (isMajor ? 0.72 : 0.3) : isMajor ? 0.44 : 0.18
    })`;
    ctx.lineWidth = isMajor ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Inner dashed hairline orbit + subtle Vernier tick scale
  ctx.save();
  ctx.setLineDash([8, 12]);
  ctx.strokeStyle = `rgba(${secondary}, ${isDark ? 0.34 : 0.22})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 378, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Inner fine calibration ring ticks (36 ticks)
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const maj = i % 3 === 0;
    const r0 = maj ? 344 : 356;
    ctx.strokeStyle = `rgba(${secondary}, ${isDark ? (maj ? 0.52 : 0.24) : maj ? 0.36 : 0.16})`;
    ctx.lineWidth = maj ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 366, cy + Math.sin(a) * 366);
    ctx.stroke();
  }

  // Diagonal 45-degree precision alignment hairlines
  ctx.strokeStyle = `rgba(${primary}, ${isDark ? 0.2 : 0.14})`;
  ctx.lineWidth = 1.1;
  [Math.PI / 4, (Math.PI * 3) / 4].forEach((a) => {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 310, cy + Math.sin(a) * 310);
    ctx.lineTo(cx + Math.cos(a) * 452, cy + Math.sin(a) * 452);
    ctx.moveTo(cx - Math.cos(a) * 310, cy - Math.sin(a) * 310);
    ctx.lineTo(cx - Math.cos(a) * 452, cy - Math.sin(a) * 452);
    ctx.stroke();
  });

  // Micro cardinal labels
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = `rgba(${primary}, ${isDark ? 0.62 : 0.42})`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [
    ['00°', 0],
    ['90°', Math.PI / 2],
    ['180°', Math.PI],
    ['270°', (Math.PI * 3) / 2],
  ].forEach(([label, rad]) => {
    const a = rad as number;
    ctx.fillText(label as string, cx + Math.cos(a) * 488, cy + Math.sin(a) * 488);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
