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

// Singleton caches prevent duplicate canvas allocations across repeated landmarks & lanterns
const _stoneCache = new Map<string, ProceduralPBRSet>();
let _smokeTexCache: THREE.CanvasTexture | null = null;
const _glowCache = new Map<string, THREE.CanvasTexture>();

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

  cCtx.fillStyle = '#15171a';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#8c8c8c';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);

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

      const shade = 29 + Math.floor(rng() * 20);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 3})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 4);
      cCtx.fill();

      const stoneBump = 115 + Math.floor(rng() * 90);
      bCtx.fillStyle = `rgb(${stoneBump}, ${stoneBump}, ${stoneBump})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 4);
      bCtx.fill();

      const stoneRough = 82 + Math.floor(rng() * 92);
      rCtx.fillStyle = `rgb(${stoneRough}, ${stoneRough}, ${stoneRough})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, w, h, 4);
      rCtx.fill();
    }
  }

  for (let i = 0; i < 4200; i++) {
    const gx = rng() * size;
    const gy = rng() * size;
    cCtx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.11)';
    cCtx.fillRect(gx, gy, 2, 2);
  }

  for (let i = 0; i < 8; i++) {
    const px = 85 + rng() * (size - 170);
    const py = rng() * size;
    const rx = 52 + rng() * 98;
    const ry = 36 + rng() * 78;
    const grad = rCtx.createRadialGradient(px, py, 6, px, py, Math.max(rx, ry));
    grad.addColorStop(0, 'rgba(14, 14, 14, 0.94)');
    grad.addColorStop(0.62, 'rgba(28, 28, 28, 0.72)');
    grad.addColorStop(1, 'rgba(125, 125, 125, 0)');
    rCtx.fillStyle = grad;
    rCtx.beginPath();
    rCtx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    rCtx.fill();

    const cGrad = cCtx.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
    cGrad.addColorStop(0, 'rgba(8, 9, 12, 0.45)');
    cGrad.addColorStop(1, 'rgba(8, 9, 12, 0)');
    cCtx.fillStyle = cGrad;
    cCtx.beginPath();
    cCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    cCtx.fill();
  }

  const edgeGradL = cCtx.createLinearGradient(0, 0, size * 0.16, 0);
  edgeGradL.addColorStop(0, 'rgba(14, 16, 15, 0.94)');
  edgeGradL.addColorStop(1, 'rgba(14, 16, 15, 0)');
  cCtx.fillStyle = edgeGradL;
  cCtx.fillRect(0, 0, size * 0.18, size);

  const edgeGradR = cCtx.createLinearGradient(size, 0, size * 0.84, 0);
  edgeGradR.addColorStop(0, 'rgba(14, 16, 15, 0.94)');
  edgeGradR.addColorStop(1, 'rgba(14, 16, 15, 0)');
  cCtx.fillStyle = edgeGradR;
  cCtx.fillRect(size * 0.82, 0, size * 0.18, size);

  const map = configureTexture(colorCanvas, 1, 54, true, 8);
  const roughnessMap = configureTexture(roughCanvas, 1, 54, false, 4);
  const bumpMap = configureTexture(bumpCanvas, 1, 54, false, 4);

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

  cCtx.fillStyle = '#121315';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 12 + rng() * 44;
    const isAsh = rng() > 0.55;
    const grad = cCtx.createRadialGradient(x, y, 2, x, y, r);
    if (isAsh) {
      const v = 24 + Math.floor(rng() * 14);
      grad.addColorStop(0, `rgba(${v}, ${v + 1}, ${v + 2}, 0.44)`);
    } else {
      const v = 16 + Math.floor(rng() * 12);
      grad.addColorStop(0, `rgba(${v}, ${v + 4}, ${v}, 0.36)`);
    }
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bv = 80 + Math.floor(rng() * 115);
    const bGrad = bCtx.createRadialGradient(x, y, 2, x, y, r * 0.8);
    bGrad.addColorStop(0, `rgba(${bv},${bv},${bv},0.3)`);
    bGrad.addColorStop(1, 'rgba(112,112,112,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bCtx.fill();
  }

  for (let i = 0; i < 5400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const s = 1 + rng() * 2.2;
    cCtx.fillStyle = rng() > 0.45 ? 'rgba(84,88,92,0.14)' : 'rgba(4,5,6,0.38)';
    cCtx.fillRect(x, y, s, s);
    rCtx.fillStyle = rng() > 0.72 ? 'rgba(92,92,92,0.22)' : 'rgba(218,218,218,0.18)';
    rCtx.fillRect(x, y, s * 2, s * 2);
  }

  const map = configureTexture(colorCanvas, 34, 42, true, 4);
  const roughnessMap = configureTexture(roughCanvas, 34, 42, false, 4);
  const bumpMap = configureTexture(bumpCanvas, 34, 42, false, 4);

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
 * Shared singleton ashlar stone PBR textures — eliminates 5x duplicate canvas sets
 * across gate piers, bridge arches, monument dais, mausoleum, and Architect altar.
 */
export function createGothicStoneTextures(repeatX = 2, repeatY = 4): ProceduralPBRSet {
  const key = `${repeatX}x${repeatY}`;
  const cached = _stoneCache.get(key);
  if (cached) return cached;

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

  cCtx.fillStyle = '#181a1d';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#b4b4b4';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#1e1e1e';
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
      const tone = 42 + Math.floor(rng() * 24);
      cCtx.fillStyle = `rgb(${tone}, ${tone + 1}, ${tone + 3})`;
      cCtx.fillRect(x, y, w, h);

      const bVal = 135 + Math.floor(rng() * 80);
      bCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      bCtx.fillRect(x, y, w, h);

      const rVal = 138 + Math.floor(rng() * 72);
      rCtx.fillStyle = `rgb(${rVal}, ${rVal}, ${rVal})`;
      rCtx.fillRect(x, y, w, h);
    }
  }

  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    const y = rng() * size * 0.35;
    const h = 90 + rng() * 260;
    const grad = cCtx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, 'rgba(7, 8, 10, 0.4)');
    grad.addColorStop(1, 'rgba(7, 8, 10, 0)');
    cCtx.fillStyle = grad;
    cCtx.fillRect(x, y, 4 + rng() * 14, h);
  }

  const map = configureTexture(colorCanvas, repeatX, repeatY, true, 4);
  const roughnessMap = configureTexture(roughCanvas, repeatX, repeatY, false, 4);
  const bumpMap = configureTexture(bumpCanvas, repeatX, repeatY, false, 4);

  const set: ProceduralPBRSet = {
    map,
    roughnessMap,
    bumpMap,
    // Cached singleton — kept alive for scene lifetime to prevent re-uploads
    dispose: () => {},
  };
  _stoneCache.set(key, set);
  return set;
}

export function createSoftSmokeTexture(): THREE.CanvasTexture {
  if (_smokeTexCache) return _smokeTexCache;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = createSeededRandom(5521);

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 20; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = rng() * 44;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const r = 64 + rng() * 48;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    grad.addColorStop(0, 'rgba(206, 210, 216, 0.14)');
    grad.addColorStop(0.55, 'rgba(155, 160, 168, 0.06)');
    grad.addColorStop(1, 'rgba(115, 120, 128, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _smokeTexCache = tex;
  return tex;
}

export function createGlowDiscTexture(
  innerColor = '#ffffff',
  outerColor = 'rgba(255,255,255,0)'
): THREE.CanvasTexture {
  const key = `${innerColor}|${outerColor}`;
  const cached = _glowCache.get(key);
  if (cached) return cached;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.28, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _glowCache.set(key, tex);
  return tex;
}
