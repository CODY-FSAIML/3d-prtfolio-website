import * as THREE from 'three';
import { createSeededRandom } from './seededRandom';

export interface ProceduralPBRSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  anisotropy = 4
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates wet midnight gothic cobblestone/asphalt road PBR textures with puddles
 * and subtle tire sheen so headlight and taillight cast realistic specular reflections.
 */
export function createWetRoadTextures(): ProceduralPBRSet {
  const size = 512;
  const rng = createSeededRandom(104729);

  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Base dark damp slate-asphalt mortar
  cCtx.fillStyle = '#171b22';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#8b8b8b';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);

  // Subtle gothic cobblestone rows
  const rows = 14;
  const rowH = size / rows;
  for (let row = 0; row < rows; row++) {
    const cols = 8;
    const colW = size / cols;
    const offset = row % 2 === 0 ? 0 : colW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const jitterX = (rng() - 0.5) * 4;
      const jitterY = (rng() - 0.5) * 2.5;
      const pad = 2.6 + rng() * 1.4;
      const x = col * colW + offset + pad + jitterX;
      const y = row * rowH + pad + jitterY;
      const w = colW - pad * 2;
      const h = rowH - pad * 2;

      const shade = 26 + Math.floor(rng() * 20);
      const blueTint = 4 + Math.floor(rng() * 8);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + blueTint + 4})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 4);
      cCtx.fill();

      const stoneBump = 115 + Math.floor(rng() * 90);
      bCtx.fillStyle = `rgb(${stoneBump}, ${stoneBump}, ${stoneBump})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 4);
      bCtx.fill();

      const stoneRough = 78 + Math.floor(rng() * 92);
      rCtx.fillStyle = `rgb(${stoneRough}, ${stoneRough}, ${stoneRough})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, w, h, 4);
      rCtx.fill();
    }
  }

  // Fine mineral grain
  for (let i = 0; i < 4500; i++) {
    const gx = rng() * size;
    const gy = rng() * size;
    const v = rng() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.09)';
    cCtx.fillStyle = v;
    cCtx.fillRect(gx, gy, 2, 2);
  }

  // Glossy rain puddles (low roughness patches catching headlight & moon reflection!)
  for (let i = 0; i < 7; i++) {
    const px = 90 + rng() * (size - 180);
    const py = rng() * size;
    const rx = 50 + rng() * 95;
    const ry = 35 + rng() * 75;
    const grad = rCtx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(18, 18, 18, 0.92)');
    grad.addColorStop(0.65, 'rgba(32, 32, 32, 0.72)');
    grad.addColorStop(1, 'rgba(120, 120, 120, 0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    rCtx.fill();

    // Darken wet puddle stone slightly
    const cGrad = cCtx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    cGrad.addColorStop(0, 'rgba(8, 12, 18, 0.42)');
    cGrad.addColorStop(1, 'rgba(8, 12, 18, 0)');
    cCtx.fillStyle = cGrad;
    cCtx.beginPath();
    cCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    cCtx.fill();
  }

  // Damp moss & mud darkening along left & right edges (U = 0 and U = 1)
  const edgeGradL = cCtx.createLinearGradient(0, 0, size * 0.16, 0);
  edgeGradL.addColorStop(0, 'rgba(14, 20, 16, 0.92)');
  edgeGradL.addColorStop(1, 'rgba(14, 20, 16, 0)');
  cCtx.fillStyle = edgeGradL;
  cCtx.fillRect(0, 0, size * 0.18, size);

  const edgeGradR = cCtx.createLinearGradient(size, 0, size * 0.84, 0);
  edgeGradR.addColorStop(0, 'rgba(14, 20, 16, 0.92)');
  edgeGradR.addColorStop(1, 'rgba(14, 20, 16, 0)');
  cCtx.fillStyle = edgeGradR;
  cCtx.fillRect(size * 0.82, 0, size * 0.18, size);

  const map = configureTexture(colorCanvas, 1, 28, true, 8);
  const roughnessMap = configureTexture(roughCanvas, 1, 28, false, 4);
  const bumpMap = configureTexture(bumpCanvas, 1, 28, false, 4);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates dark mossy midnight cemetery soil & fallen ash ground textures.
 */
export function createCemeteryGroundTextures(): ProceduralPBRSet {
  const size = 512;
  const rng = createSeededRandom(31337);

  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#121719';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Mossy soil blotches
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 12 + rng() * 44;
    const isMoss = rng() > 0.56;
    const grad = cCtx.createRadialGradient(x, y, 2, x, y, r);
    if (isMoss) {
      grad.addColorStop(0, `rgba(${22 + Math.floor(rng() * 14)}, ${31 + Math.floor(rng() * 18)}, ${24 + Math.floor(rng() * 12)}, 0.42)`);
    } else {
      grad.addColorStop(0, `rgba(${18 + Math.floor(rng() * 14)}, ${20 + Math.floor(rng() * 14)}, ${25 + Math.floor(rng() * 16)}, 0.46)`);
    }
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = 80 + Math.floor(rng() * 110);
    const bGrad = bCtx.createRadialGradient(x, y, 2, x, y, r * 0.8);
    bGrad.addColorStop(0, `rgba(${bv},${bv},${bv},0.28)`);
    bGrad.addColorStop(1, 'rgba(112,112,112,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Scattered damp pebbles, dead grass blades & organic grit
  for (let i = 0; i < 6000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 2.2;
    cCtx.fillStyle = rng() > 0.45 ? 'rgba(62,74,82,0.16)' : 'rgba(6,8,10,0.34)';
    cCtx.fillRect(x, y, s, s);
    rCtx.fillStyle = rng() > 0.72 ? 'rgba(95,95,95,0.22)' : 'rgba(215,215,215,0.18)';
    rCtx.fillRect(x, y, s * 2, s * 2);
  }

  const map = configureTexture(colorCanvas, 26, 26, true, 4);
  const roughnessMap = configureTexture(roughCanvas, 26, 26, false, 4);
  const bumpMap = configureTexture(bumpCanvas, 26, 26, false, 4);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates weathered gothic ashlar stone texture for gate pillars, fence plinths, and mausoleum terrace.
 */
export function createGothicStoneTextures(repeatX = 2, repeatY = 4): ProceduralPBRSet {
  const size = 512;
  const rng = createSeededRandom(8191);

  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = bumpCanvas.width = size;
  colorCanvas.height = roughCanvas.height = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = '#1b2028';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#b6b6b6';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  for (let row = 0; row < rows; row++) {
    const cols = 4;
    const colW = size / cols;
    const offset = row % 2 === 0 ? 0 : colW * 0.5;
    for (let col = -1; col <= cols; col++) {
      const pad = 3.5;
      const x = col * colW + offset + pad;
      const y = row * rowH + pad;
      const w = colW - pad * 2;
      const h = rowH - pad * 2;
      const tone = 44 + Math.floor(rng() * 24);
      cCtx.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 10})`;
      cCtx.fillRect(x, y, w, h);

      const bVal = 135 + Math.floor(rng() * 75);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(x, y, w, h);

      const rVal = 148 + Math.floor(rng() * 68);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  // Vertical rain grime streaks
  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    const y = rng() * size * 0.4;
    const h = 80 + rng() * 240;
    const grad = cCtx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, 'rgba(8, 12, 16, 0.36)');
    grad.addColorStop(1, 'rgba(8, 12, 16, 0)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x, y, 4 + rng() * 14, h);
  }

  const map = configureTexture(colorCanvas, repeatX, repeatY, true, 4);
  const roughnessMap = configureTexture(roughCanvas, repeatX, repeatY, false, 4);
  const bumpMap = configureTexture(bumpCanvas, repeatX, repeatY, false, 4);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates soft radial alpha sprite texture for ground fog cards & embers.
 */
export function createSoftSmokeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = createSeededRandom(5521);

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 18; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = rng() * 44;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const r = 64 + rng() * 48;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, 'rgba(205, 222, 246, 0.14)');
    grad.addColorStop(0.55, 'rgba(155, 180, 214, 0.06)');
    grad.addColorStop(1, 'rgba(120, 145, 180, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp glowing radial texture for embers, dust motes, and moon halo.
 */
export function createGlowDiscTexture(innerColor = '#ffffff', outerColor = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.32, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
