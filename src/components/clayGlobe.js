// Clay / toy look for the globe (style test).
//
// Instead of drawing every country as its own 3D polygon, the whole world is
// painted once into a few textures at startup:
//   - colour map: soft blue ocean (lighter near coasts), grassy land, snowy north
//   - height map: land is "puffy" (rounded edges, higher in the middle)
//   - normal map: soft clay shading made from the height map
// The globe sphere is displaced by the height map, so even the outline bulges.
// Only the 11 Southeast Asian countries stay as real 3D tiles, so they can be
// tapped and popped up. Taps on any other country are found from the lat/lng.
import * as THREE from 'three';

const HW = 1024; // height / normal map size
const HH = 512;
const CW = 2048; // colour map size
const CH = 1024;

export const CLAY_DISPLACEMENT = 2.4; // globe radius is 100

export const CLAY_COLORS = {
  sea: '#ffcf5a',
  done: '#2fd1a8',
  learned: '#8cc8ff',
  later: '#f3e2b3',
  focus: '#ff7fb6',
  quiz: '#ffd77a',
  wrong: '#ef5a5a',
  right: '#2fd1a8',
};

// ---------- geometry helpers ----------

function ringsOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return [geometry.coordinates];
  if (geometry.type === 'MultiPolygon') return geometry.coordinates;
  return [];
}

// Draws a feature onto an equirectangular canvas, handling rings that cross
// the date line (unwrap the longitudes, then draw at -w, 0 and +w).
function tracePolygons(ctx, geometry, w, h) {
  for (const poly of ringsOf(geometry)) {
    for (const offset of [-w, 0, w]) {
      ctx.beginPath();
      for (const ring of poly) {
        let prev = null;
        let shift = 0;
        ring.forEach(([lng, lat], i) => {
          if (prev !== null) {
            const d = lng + shift - prev;
            if (d > 180) shift -= 360;
            else if (d < -180) shift += 360;
          }
          const x = ((lng + shift + 180) / 360) * w + offset;
          const y = ((90 - lat) / 180) * h;
          prev = lng + shift;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.closePath();
      }
      ctx.fill('evenodd');
    }
  }
}

function inRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Makes a ring's longitudes continuous where it crosses the date line.
function unwrap(ring) {
  let shift = 0;
  let prev = null;
  return ring.map(([lng, lat]) => {
    if (prev !== null) {
      const d = lng + shift - prev;
      if (d > 180) shift -= 360;
      else if (d < -180) shift += 360;
    }
    prev = lng + shift;
    return [prev, lat];
  });
}

/** Which feature contains this point? Returns the feature id or null. */
export function makeCountryFinder(features) {
  const polys = [];
  features.forEach((f) =>
    ringsOf(f.geometry).forEach((p) => {
      const rings = p.map(unwrap);
      let minX = Infinity, maxX = -Infinity, minY = 90, maxY = -90;
      rings[0].forEach(([x, y]) => {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      });
      polys.push({ id: f.id, rings, minX, maxX, minY, maxY });
    }),
  );
  return (lat, lng) => {
    for (const p of polys) {
      if (lat < p.minY || lat > p.maxY) continue;
      for (const x of [lng, lng - 360, lng + 360]) {
        if (x < p.minX || x > p.maxX) continue;
        if (inRing(x, lat, p.rings[0]) && !p.rings.slice(1).some((hole) => inRing(x, lat, hole))) return p.id;
      }
    }
    return null;
  };
}

// ---------- raster helpers ----------

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function maskOf(features, w, h, filter = () => true) {
  const c = canvas(w, h);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  features.filter(filter).forEach((f) => tracePolygons(ctx, f.geometry, w, h));
  const px = ctx.getImageData(0, 0, w, h).data;
  const out = new Float32Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4] / 255;
  return out;
}

// Separable box blur, 3 passes ≈ gaussian. Wraps horizontally (it's a globe).
function blur(src, w, h, r, passes = 3) {
  let a = Float32Array.from(src);
  let b = new Float32Array(w * h);
  const n = 2 * r + 1;
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += a[row + ((k + w) % w)];
      for (let x = 0; x < w; x++) {
        b[row + x] = sum / n;
        sum += a[row + ((x + r + 1) % w)] - a[row + ((x - r + w) % w)];
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += b[Math.min(h - 1, Math.max(0, k)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum / n;
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

// Half-size copy (2×2 average), and a bilinear upsample back to full size.
function half(src, w, h) {
  const w2 = w / 2, h2 = h / 2;
  const out = new Float32Array(w2 * h2);
  for (let y = 0; y < h2; y++)
    for (let x = 0; x < w2; x++) {
      const i = 2 * y * w + 2 * x;
      out[y * w2 + x] = (src[i] + src[i + 1] + src[i + w] + src[i + w + 1]) / 4;
    }
  return out;
}
function double(src, w2, h2) {
  const w = w2 * 2, h = h2 * 2;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = Math.min(h2 - 1, Math.max(0, (y - 0.5) / 2));
    const y0 = Math.floor(fy), y1 = Math.min(h2 - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < w; x++) {
      const fx = (x - 0.5) / 2;
      const x0 = (Math.floor(fx) + w2) % w2, x1 = (x0 + 1) % w2, tx = fx - Math.floor(fx);
      const a = src[y0 * w2 + x0] * (1 - tx) + src[y0 * w2 + x1] * tx;
      const b = src[y1 * w2 + x0] * (1 - tx) + src[y1 * w2 + x1] * tx;
      out[y * w + x] = a * (1 - ty) + b * ty;
    }
  }
  return out;
}

// Cheap wobbly noise, so the snow line isn't a ruler-straight edge.
const wobble = (lng, k = 1) =>
  Math.sin(lng * 0.11 * k) * 0.5 + Math.sin(lng * 0.27 * k + 1.3) * 0.3 + Math.sin(lng * 0.61 * k + 4.1) * 0.2;

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// ---------- the textures ----------

// world.json has no Antarctica, so add a wobbly ice sheet for the south pole.
function antarctica() {
  const ring = [[-180, -90]];
  for (let lng = -180; lng <= 180; lng += 4) ring.push([lng, -71 + wobble(lng, 2.3) * 2.5]);
  ring.push([180, -90]);
  return { id: 'ant', properties: { name: 'Antarctica' }, geometry: { type: 'Polygon', coordinates: [ring] } };
}

export function buildClayTextures(worldFeatures, iceIds = new Set(['304'])) {
  const t0 = performance.now();
  const features = [...worldFeatures, antarctica()];
  iceIds = new Set([...iceIds, 'ant']);
  const land = maskOf(features, HW, HH);
  const ice = maskOf(features, HW, HH, (f) => iceIds.has(f.id));

  const edge = blur(land, HW, HH, 2, 2); // rounded coastline
  // Wide blurs are done at half size: same look, about 4× faster on phones.
  const small = half(land, HW, HH);
  const body = double(blur(small, HW / 2, HH / 2, 5), HW / 2, HH / 2); // how "deep inland" a pixel is
  const shore = double(blur(small, HW / 2, HH / 2, 8, 2), HW / 2, HH / 2); // shallow water glow

  const height = new Float32Array(HW * HH);
  const snow = new Float32Array(HW * HH);
  // The snow lines only depend on longitude, so work them out once per column.
  const capLines = new Float32Array(HW);
  const snowLines = new Float32Array(HW);
  for (let x = 0; x < HW; x++) {
    const lng = ((x + 0.5) / HW) * 360 - 180;
    capLines[x] = 77 + wobble(lng, 0.6) * 2.5;
    snowLines[x] = 64 + wobble(lng, 0.5) * 4;
  }
  for (let y = 0; y < HH; y++) {
    const lat = 90 - ((y + 0.5) / HH) * 180;
    for (let x = 0; x < HW; x++) {
      const i = y * HW + x;
      // Puffy land: soft edge × a dome that rises inland.
      let hgt = edge[i] * (0.35 + 0.65 * Math.pow(body[i], 0.6));
      // Snow: polar sea-ice cap in the north, plus land in the far north/south.
      const capLine = capLines[x];
      const cap = smooth(capLine - 1.5, capLine + 1.5, lat);
      const snowLine = snowLines[x];
      const landSnow = Math.max(ice[i], smooth(snowLine - 1.5, snowLine + 1.5, lat), smooth(-62, -66, lat)) * edge[i];
      const s = Math.max(cap, landSnow);
      snow[i] = s;
      hgt = Math.max(hgt, cap * 0.55) + landSnow * 0.25;
      height[i] = Math.min(1, hgt);
    }
  }
  const softHeight = blur(height, HW, HH, 1, 1);

  // Height (displacement) and normal maps.
  const hc = canvas(HW, HH);
  const nc = canvas(HW, HH);
  const hImg = hc.getContext('2d').createImageData(HW, HH);
  const nImg = nc.getContext('2d').createImageData(HW, HH);
  const strength = 16;
  for (let y = 0; y < HH; y++) {
    for (let x = 0; x < HW; x++) {
      const i = y * HW + x;
      const hx = softHeight[y * HW + ((x + 1) % HW)] - softHeight[y * HW + ((x - 1 + HW) % HW)];
      const hy = softHeight[Math.min(HH - 1, y + 1) * HW + x] - softHeight[Math.max(0, y - 1) * HW + x];
      let nx = -hx * strength;
      let ny = hy * strength; // canvas y runs down, texture v runs up
      let nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const o = i * 4;
      nImg.data[o] = (nx * 0.5 + 0.5) * 255;
      nImg.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      nImg.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      nImg.data[o + 3] = 255;
      const g = softHeight[i] * 255;
      hImg.data[o] = hImg.data[o + 1] = hImg.data[o + 2] = g;
      hImg.data[o + 3] = 255;
    }
  }
  hc.getContext('2d').putImageData(hImg, 0, 0);
  nc.getContext('2d').putImageData(nImg, 0, 0);

  // Colour at low res (smooth gradients), then crisp coastlines at high res.
  const deep = hex('#2f7fd8');
  const shallow = hex('#6fc3f2');
  const grassLow = hex('#4aa63c');
  const grassHigh = hex('#86d05a');
  const snowCol = hex('#f7fbff');
  const lc = canvas(HW, HH);
  const oc = canvas(HW, HH);
  const lImg = lc.getContext('2d').createImageData(HW, HH);
  const oImg = oc.getContext('2d').createImageData(HW, HH);
  const rough = canvas(HW, HH);
  const rImg = rough.getContext('2d').createImageData(HW, HH);
  const L = lImg.data, O = oImg.data, R = rImg.data;
  for (let i = 0; i < HW * HH; i++) {
    const o = i * 4;
    const tg = smooth(0.15, 0.9, body[i]);
    const ts = snow[i];
    const to = smooth(0.06, 0.5, shore[i]);
    const tos = ts * (1 - land[i]);
    for (let k = 0; k < 3; k++) {
      const g = grassLow[k] + (grassHigh[k] - grassLow[k]) * tg;
      L[o + k] = g + (snowCol[k] - g) * ts;
      const w = deep[k] + (shallow[k] - deep[k]) * to;
      O[o + k] = w + (snowCol[k] - w) * tos;
    }
    L[o + 3] = O[o + 3] = 255;
    // roughness (green channel): glossy water, matte clay land and snow
    const r = 255 * (0.45 + 0.5 * Math.max(edge[i], ts));
    R[o] = R[o + 1] = R[o + 2] = r;
    R[o + 3] = 255;
  }
  lc.getContext('2d').putImageData(lImg, 0, 0);
  oc.getContext('2d').putImageData(oImg, 0, 0);
  rough.getContext('2d').putImageData(rImg, 0, 0);

  const cc = canvas(CW, CH);
  const ctx = cc.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(oc, 0, 0, CW, CH);
  // land layer = land colour clipped by a crisp high-res land shape
  const landLayer = canvas(CW, CH);
  const lctx = landLayer.getContext('2d');
  lctx.fillStyle = '#fff';
  features.forEach((f) => tracePolygons(lctx, f.geometry, CW, CH));
  lctx.globalCompositeOperation = 'source-in';
  lctx.drawImage(lc, 0, 0, CW, CH);
  ctx.drawImage(landLayer, 0, 0);

  const tex = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const out = {
    map: tex(cc, true),
    displacementMap: tex(hc, false),
    normalMap: tex(nc, false),
    roughnessMap: tex(rough, false),
    ms: Math.round(performance.now() - t0),
  };
  return out;
}

export function makeClayMaterial(textures) {
  return new THREE.MeshStandardMaterial({
    map: textures.map,
    normalMap: textures.normalMap,
    normalScale: new THREE.Vector2(1.6, 1.6),
    displacementMap: textures.displacementMap,
    displacementScale: CLAY_DISPLACEMENT,
    roughnessMap: textures.roughnessMap,
    roughness: 1,
    metalness: 0,
  });
}

/** Soft studio lighting that follows the camera, so the lit side always faces you. */
export function applyClayLights(globe) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6f86a8, 1.3);
  const key = new THREE.DirectionalLight(0xfff6e8, 2.8);
  key.position.set(-0.7, 0.9, 1);
  const camera = globe.camera();
  camera.add(key);
  globe.scene().add(camera);
  globe.lights([hemi]);
  return () => {
    camera.remove(key);
  };
}

/** A slightly darker shade, for tile sides. */
export function shade(color, k = 0.72) {
  const c = new THREE.Color(color);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}
