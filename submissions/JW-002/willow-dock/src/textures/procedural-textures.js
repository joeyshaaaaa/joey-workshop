import * as THREE from 'three';

/**
 * Pure-JS procedural PBR DataTextures (zero external image files, works offline in browser & Node).
 * Every texture is lightweight (128x128 or 256x256) and cleanly disposable by caller.
 */

function makeDataTexture(width, height, fillPixel, repeatX = 1, repeatY = 1, srgb = true) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = fillPixel(x, y, width, height);
      const i = (y * width + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(r)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[i + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Warm weathered cedar plank wood-grain texture for the lakeside bridge & railings.
 */
export function createWoodPlankTexture(baseHex = 0xb98552, repeatX = 1, repeatY = 1) {
  const base = new THREE.Color(baseHex);
  const br = base.r * 255;
  const bg = base.g * 255;
  const bb = base.b * 255;

  return makeDataTexture(
    128,
    128,
    (x, y, w, h) => {
      const u = x / w;
      const v = y / h;
      const warp = Math.sin(u * Math.PI * 4 + Math.sin(v * Math.PI * 2) * 1.4) * 0.5;
      const rings = Math.sin((v * 18 + warp) * Math.PI * 2) * 0.5 + 0.5;
      const fine = Math.sin(u * 40 + v * 95) * 0.5 + 0.5;
      // Subtle knot near (0.68, 0.42)
      const kd = Math.hypot((u - 0.68) * 2.2, (v - 0.42) * 4.5);
      const knot = kd < 0.4 ? Math.sin(kd * 28) * 0.14 * (1 - kd / 0.4) : 0;
      // Darkened plank edge bevels
      const edge = Math.min(v, 1 - v) < 0.045 ? -0.22 : 0;
      const shade = 0.84 + rings * 0.18 + fine * 0.05 + knot + edge;
      return [br * shade, bg * shade, bb * shade, 255];
    },
    repeatX,
    repeatY,
    true
  );
}

/**
 * Woven bamboo wicker herringbone texture for the 3D fish creel (`鱼篓`).
 */
export function createBambooWeaveTexture(repeatX = 3, repeatY = 2) {
  return makeDataTexture(
    128,
    128,
    (x, y, w, h) => {
      const u = (x / w) * 8;
      const v = (y / h) * 8;
      const cellX = Math.floor(u);
      const cellY = Math.floor(v);
      const fx = u - cellX;
      const fy = v - cellY;
      const over = (cellX + cellY) % 2 === 0;
      // Rounded woven strip shading + dark crevice gaps
      const strip = over
        ? Math.sin(fy * Math.PI) * (0.85 + 0.15 * Math.sin(fx * Math.PI))
        : Math.sin(fx * Math.PI) * (0.85 + 0.15 * Math.sin(fy * Math.PI));
      const crevice = Math.min(fx, 1 - fx, fy, 1 - fy) < 0.07 ? 0.58 : 1.0;
      const tone = (0.58 + strip * 0.44) * crevice;
      const warmShift = over ? 1.04 : 0.94;
      return [206 * tone * warmShift, 162 * tone * warmShift, 98 * tone, 255];
    },
    repeatX,
    repeatY,
    true
  );
}

/**
 * Soft circular radial glow texture for sunlit pollen motes (avoids WebGL square point quads).
 */
export function createSoftGlowTexture(size = 32) {
  return makeDataTexture(
    size,
    size,
    (x, y, w, h) => {
      const dx = (x + 0.5) / w - 0.5;
      const dy = (y + 0.5) / h - 0.5;
      const dist = Math.hypot(dx, dy) * 2;
      const alpha = Math.max(0, 1 - dist);
      const smooth = alpha * alpha * (3 - 2 * alpha);
      return [255, 249, 214, smooth * 255];
    },
    1,
    1,
    true
  );
}
