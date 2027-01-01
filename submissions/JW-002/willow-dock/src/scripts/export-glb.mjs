/**
 * Reproducible glTF 2.0 (.glb) exporter for all JW-002 Willow Dock original 3D models.
 * Run: `node src/scripts/export-glb.mjs` (from submissions/JW-002/willow-dock/)
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { buildBambooRod } from '../assets/rod-geometry.js';
import { buildWoodenBobber } from '../assets/bobber-geometry.js';
import { buildFishModel } from '../assets/fish-geometry.js';
import { buildFishCreel } from '../assets/creel-geometry.js';
import { FISH_CATALOG } from '../fish-catalog.js';

// Minimal FileReader polyfill for Node.js so Three.js GLTFExporter binary mode works headlessly
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class NodeFileReader {
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (this.onloadend) this.onloadend({ target: this });
        })
        .catch((err) => {
          if (this.onerror) this.onerror(err);
        });
    }
    readAsDataURL(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          const b64 = Buffer.from(buf).toString('base64');
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
          if (this.onloadend) this.onloadend({ target: this });
        })
        .catch((err) => {
          if (this.onerror) this.onerror(err);
        });
    }
  };
}

const here = dirname(fileURLToPath(import.meta.url));
const assetsDir = join(here, '../../assets');

function countTriangles(object3d) {
  let tris = 0;
  object3d.traverse((node) => {
    if (!node.isMesh || !node.geometry) return;
    const g = node.geometry;
    if (g.index) tris += g.index.count / 3;
    else if (g.attributes.position) tris += g.attributes.position.count / 3;
  });
  return Math.round(tris);
}

async function exportObjectToGlb(object3d, filename) {
  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(object3d, { binary: true });
  const outPath = join(assetsDir, filename);
  await writeFile(outPath, Buffer.from(glbBuffer));
  const tris = countTriangles(object3d);
  console.log(`Exported ${filename}: ${glbBuffer.byteLength} bytes, ${tris} triangles`);
}

await mkdir(assetsDir, { recursive: true });

await exportObjectToGlb(buildBambooRod(), 'bamboo-rod.glb');
await exportObjectToGlb(buildWoodenBobber(), 'wooden-bobber.glb');
await exportObjectToGlb(buildFishCreel(), 'fish-creel.glb');

for (const species of FISH_CATALOG) {
  await exportObjectToGlb(buildFishModel(species), species.glbFile);
}

console.log('All GLB assets exported cleanly to assets/.');
