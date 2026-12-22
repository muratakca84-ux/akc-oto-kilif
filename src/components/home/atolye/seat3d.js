// Atölye sahnesi: kodla modellenen 3D ön koltuk (three.js). Dışarıdan model veya görsel yüklenmez.
// Kaydırma ilerlemesi (0–1): ölçü → kesilen parçalar → oturan kılıf ve dikiş → bitmiş koltuk.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const easeOut = (t) => 1 - (1 - t) ** 3;
const mix = (a, b, t) => a + (b - a) * t;

/** Düğüm noktalarından ([konum, değer]) yumuşak eğri. */
function curve(knots) {
  return (t) => {
    let i = 0;
    while (i < knots.length - 2 && t > knots[i + 1][0]) i += 1;
    const [t0, a] = knots[i];
    const [t1, b] = knots[i + 1];
    return mix(a, b, smooth(t0, t1, t));
  };
}

/* ---------- Yastık yüzeyi ---------- */

/**
 * Yuvarlatılmış dikdörtgen kesitli yastık. Yüzey (s, p) ile tanımlı:
 * s çevrede (0 = ön orta), p alttan üste (kapaklar dahil) 0–1. Kılıf parçaları aynı yüzeyin dilimleridir,
 * bu yüzden dikiş hatları her zaman birbirine oturur.
 */
function createPad({ halfWidth, halfDepth, height, corner, round, front, bend = () => 0 }) {
  const wRef = halfWidth(0.5);
  const straightX = wRef - corner;
  const straightZ = halfDepth - corner;
  const arc = (Math.PI / 2) * corner;
  const quarter = straightX + arc + straightZ;
  const total = quarter * 4;

  // Çeyrek kesit: ön ortadan yan ortaya.
  function outline(s) {
    let d = (((s % 1) + 1) % 1) * total;
    let sx = 1;
    let sz = 1;
    if (d > total / 2) {
      d = total - d;
      sx = -1;
    }
    if (d > quarter * 2 - 1e-9) d = quarter * 2;
    const back = d > straightX + arc + straightZ;
    if (back) {
      d = quarter * 2 - d;
      sz = -1;
    }
    if (d <= straightX) return [sx * d, sz * halfDepth];
    if (d <= straightX + arc) {
      const angle = (d - straightX) / corner;
      return [sx * (straightX + Math.sin(angle) * corner), sz * (straightZ + Math.cos(angle) * corner)];
    }
    return [sx * wRef, sz * (straightZ - (d - straightX - arc))];
  }

  const capLength = halfDepth - round;
  const roundArc = (Math.PI / 2) * round;
  const side = height - round * 2;
  const length = (capLength + roundArc) * 2 + side;

  function profile(p) {
    let d = p * length;
    const top = d > length / 2;
    if (top) d = length - d;
    let y;
    let inset = 0;
    let shrink = 1;
    if (d < capLength) {
      y = 0;
      inset = round;
      shrink = d / capLength;
    } else if (d < capLength + roundArc) {
      const angle = (d - capLength) / round;
      y = round - Math.cos(angle) * round;
      inset = round - Math.sin(angle) * round;
    } else {
      y = round + (d - capLength - roundArc);
    }
    return [top ? height - y : y, inset, shrink];
  }

  function point(s, p, out = new THREE.Vector3()) {
    const [cx, cz] = outline(s);
    const [y, inset, shrink] = profile(p);
    const yn = y / height;
    const w = halfWidth(yn);
    const x = (cx / wRef) * (w - inset) * shrink;
    let z = (cz / halfDepth) * (halfDepth - inset) * shrink;
    if (cz > 0) {
      const weight = smooth(0.1, 0.95, cz / halfDepth) * smooth(0, 0.6, shrink);
      z += weight * front(cx / wRef, yn);
    }
    return out.set(x, y, z + bend(yn));
  }

  /** Ön yüzde x oranına (0–1) karşılık gelen s. */
  const sAt = (xn) => (xn * wRef) / total;
  /** y oranına karşılık gelen p (düz bölümde). */
  const pAt = (yn) => (capLength + roundArc + (yn * height - round)) / length;
  /** Alt kapağın bittiği p (ön etek parçası buraya kadar sarar). */
  const capEnd = (capLength + roundArc * 0.82) / length;
  return { point, sAt, pAt, capEnd, total, length };
}

const EPS = 0.0015;
const du = new THREE.Vector3();
const dv = new THREE.Vector3();
const base = new THREE.Vector3();
const probe = new THREE.Vector3();

function frameAt(pad, s, p, position, normal) {
  const cp = clamp(p, 0.004, 0.996);
  pad.point(s, p, position);
  pad.point(s + EPS, cp, du).sub(pad.point(s - EPS, cp, probe));
  pad.point(s, Math.min(1, cp + EPS), dv).sub(pad.point(s, Math.max(0, cp - EPS), base));
  normal.crossVectors(du, dv).normalize();
}

/** Yüzeyin bir dilimi. Kenarlara doğru incelir ve koyulaşır; böylece dikiş yerleri çukur görünür. */
function createPatch(pad, { s, p, thickness = 0.007, edge = 0.024, columns = 40, rows = 40, channels = null, closed = false, ring = false }) {
  const positions = [];
  const colors = [];
  const uvs = [];
  const index = [];
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const width = (s[1] - s[0]) * pad.total;
  const tall = (p[1] - p[0]) * pad.length;

  for (let j = 0; j <= rows; j += 1) {
    for (let i = 0; i <= columns; i += 1) {
      const u = i / columns;
      const v = j / rows;
      const ps = mix(s[0], s[1], u);
      const pp = mix(p[0], p[1], v);
      frameAt(pad, ps, pp, position, normal);
      const distance = closed
        ? 1
        : Math.min(ring ? 1 : u * width, ring ? 1 : (1 - u) * width, p[0] > 0.001 ? v * tall : 1, p[1] < 0.999 ? (1 - v) * tall : 1);
      const rise = Math.sqrt(smooth(0, edge, distance));
      let lift = thickness * (0.15 + 0.85 * rise);
      let shade = 0.42 + 0.58 * smooth(0, edge * 0.55, distance);
      if (channels) {
        const wave = Math.abs(Math.sin(Math.PI * channels.count * u));
        const inside = smooth(0, 0.05, Math.min(v, 1 - v));
        lift += channels.depth * (Math.sqrt(wave) - 0.55) * inside;
        shade *= mix(1, 0.5 + 0.5 * smooth(0, 0.42, wave), inside);
      }
      position.addScaledVector(normal, lift);
      positions.push(position.x, position.y, position.z);
      colors.push(shade, shade, shade);
      uvs.push(ps * pad.total * 7, pp * pad.length * 7);
    }
  }
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < columns; i += 1) {
      const a = j * (columns + 1) + i;
      const b = a + columns + 1;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Parça kenarı boyunca dikiş konumları (içeriden "inset" kadar). */
function stitchMatrices(pad, { s, p, inset, thickness = 0.007, gap = 0.021 }) {
  const ds = inset / pad.total;
  const dp = inset / pad.length;
  const corners = [
    [s[0] + ds, p[0] + dp],
    [s[1] - ds, p[0] + dp],
    [s[1] - ds, p[1] - dp],
    [s[0] + ds, p[1] - dp],
  ];
  const matrices = [];
  const at = new THREE.Vector3();
  const next = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  corners.forEach(([s0, p0], k) => {
    const [s1, p1] = corners[(k + 1) % 4];
    const reach = Math.hypot((s1 - s0) * pad.total, (p1 - p0) * pad.length);
    const count = Math.round(reach / gap);
    for (let i = 0; i < count; i += 1) {
      const t = (i + 0.5) / count;
      frameAt(pad, mix(s0, s1, t), mix(p0, p1, t), at, normal);
      pad.point(mix(s0, s1, t + 0.01), mix(p0, p1, t + 0.01), next);
      tangent.subVectors(next, at).normalize();
      side.crossVectors(normal, tangent).normalize();
      normal.crossVectors(tangent, side).normalize();
      at.addScaledVector(normal, thickness * 0.86 + 0.0012);
      basis.makeBasis(side, tangent, normal).setPosition(at);
      matrices.push(basis.clone());
    }
  });
  return matrices;
}

/* ---------- Dokular ---------- */

function noise(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

/** Yükseklik haritasından döşenebilir normal haritası. */
function normalTexture(size, heightAt, strength, repeat) {
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) heights[y * size + x] = heightAt(x, y);
  const data = new Uint8Array(size * size * 4);
  const h = (x, y) => heights[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (h(x - 1, y) - h(x + 1, y)) * strength;
      const ny = (h(x, y - 1) - h(x, y + 1)) * strength;
      const inv = 1 / Math.hypot(nx, ny, 1);
      const o = (y * size + x) * 4;
      data[o] = (nx * inv * 0.5 + 0.5) * 255;
      data[o + 1] = (ny * inv * 0.5 + 0.5) * 255;
      data[o + 2] = (inv * 0.5 + 0.5) * 255;
      data[o + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(repeat);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function leatherTexture() {
  const size = 256;
  const cells = 26;
  const random = noise(77);
  const points = Array.from({ length: cells * cells }, () => [random(), random()]);
  const step = size / cells;
  return normalTexture(
    size,
    (x, y) => {
      const cx = Math.floor(x / step);
      const cy = Math.floor(y / step);
      let near = 9;
      let second = 9;
      for (let j = -1; j <= 1; j += 1) {
        for (let i = -1; i <= 1; i += 1) {
          const [px, py] = points[((cy + j + cells) % cells) * cells + ((cx + i + cells) % cells)];
          const d = Math.hypot(cx + i + px - x / step, cy + j + py - y / step);
          if (d < near) {
            second = near;
            near = d;
          } else if (d < second) second = d;
        }
      }
      return smooth(0, 0.32, second - near);
    },
    0.55,
    2.1
  );
}

function fabricTexture() {
  const size = 128;
  return normalTexture(
    size,
    (x, y) => {
      const u = (x / size) * 16;
      const v = (y / size) * 16;
      const over = (Math.floor(u) + Math.floor(v)) % 2 === 0;
      const fu = Math.abs((u % 1) - 0.5) * 2;
      const fv = Math.abs((v % 1) - 0.5) * 2;
      return over ? 1 - fu * fu : (1 - fv * fv) * 0.85;
    },
    0.9,
    2.6
  );
}

function suedeTexture() {
  const size = 128;
  const random = noise(311);
  const grain = Array.from({ length: size * size }, () => random());
  return normalTexture(size, (x, y) => grain[y * size + x], 0.32, 3);
}

/* ---------- Koltuk ---------- */

function buildPads() {
  const bolster = (xn, rise, from = 0.5) =>
    rise * smooth(from, 0.84, Math.abs(xn)) * (1 - 0.35 * smooth(0.9, 1, Math.abs(xn)));

  const backrest = createPad({
    halfWidth: curve([[0, 0.222], [0.3, 0.256], [0.62, 0.252], [1, 0.165]]),
    halfDepth: 0.062,
    height: 0.66,
    corner: 0.052,
    round: 0.045,
    front: (xn, yn) =>
      bolster(xn, 0.062) * smooth(0.02, 0.28, yn) * (1 - 0.72 * smooth(0.62, 0.98, yn)) + 0.012 * Math.sin(Math.PI * clamp(yn * 1.5)),
    bend: (yn) => 0.03 * yn * yn,
  });

  const cushion = createPad({
    halfWidth: curve([[0, 0.246], [0.4, 0.262], [1, 0.236]]),
    halfDepth: 0.075,
    height: 0.53,
    corner: 0.058,
    round: 0.056,
    front: (xn, yn) => bolster(xn, 0.042) * smooth(0.02, 0.3, yn) + 0.016 * (1 - smooth(0, 0.35, yn)),
  });

  const headrest = createPad({
    halfWidth: curve([[0, 0.118], [0.5, 0.138], [1, 0.116]]),
    halfDepth: 0.05,
    height: 0.18,
    corner: 0.042,
    round: 0.044,
    front: (xn) => 0.012 * (1 - xn * xn),
  });

  return { backrest, cushion, headrest };
}

/** Kılıf parçaları: hangi yastık, hangi dilim, dağılma yönü, oturma sırası. */
function pieceList(pads) {
  const list = [];
  const add = (pad, name, options) => list.push({ pad, name, ...options });

  const split = (pad, key, xn, low, high, order, { away, skirt = false }) => {
    const s = pads[pad].sAt(xn);
    const p0 = pads[pad].pAt(low);
    const p1 = pads[pad].pAt(high);
    const start = skirt ? pads[pad].capEnd : 0;
    const back = 0.36;
    add(pad, `${key}-orta`, { insert: true, s: [-s, s], p: [p0, p1], away, turn: [0.12, 0, 0], order, columns: 108, rows: 46 });
    add(pad, `${key}-ust`, { s: [-s, s], p: [p1, 1], away: [0, 0.16, 0.1], turn: [-0.3, 0, 0], order: order + 0.12, columns: 40, rows: 30 });
    add(pad, `${key}-alt`, { s: [-s, s], p: [start, p0], away: [0, -0.1, 0.12], turn: [0.2, 0, 0], order: order + 0.06, columns: 40, rows: 30 });
    if (skirt) add(pad, `${key}-etek`, { s: [-0.5, 0.5], p: [0, start], ring: true, away: [0, -0.26, -0.04], turn: [0.1, 0, 0], order: order + 0.34, columns: 96, rows: 26 });
    add(pad, `${key}-sag`, { s: [s, back], p: [start, 1], away: [0.24, 0, 0.05], turn: [0, 0.3, 0.05], order: order + 0.2, columns: 50, rows: 64 });
    add(pad, `${key}-sol`, { s: [-back, -s], p: [start, 1], away: [-0.24, 0, 0.05], turn: [0, -0.3, -0.05], order: order + 0.26, columns: 50, rows: 64 });
    add(pad, `${key}-arka`, { s: [back, 1 - back], p: [start, 1], away: [0, 0, -0.2], turn: [0, 0, 0], order: order + 0.3, columns: 24, rows: 40 });
  };
  split("cushion", "oturak", 0.58, 0.14, 0.92, 0, { away: [0, -0.3, 0.13], skirt: true });
  split("backrest", "sirt", 0.58, 0.14, 0.77, 0.22, { away: [0, 0.02, 0.24] });

  const hs = pads.headrest.sAt(0.74);
  add("headrest", "baslik-orta", { insert: true, s: [-hs, hs], p: [pads.headrest.pAt(0.24), pads.headrest.pAt(0.8)], away: [0, 0.03, 0.2], turn: [0.2, 0, 0], order: 0.56, columns: 34, rows: 26, plain: true });
  add("headrest", "baslik", { s: [-0.5, 0.5], p: [0, 1], thickness: 0.004, closed: true, away: [0, 0.16, 0], turn: [0, 0.4, 0], order: 0.62, columns: 72, rows: 44 });
  return list;
}

const BODY_LOOK = {
  leather: { roughness: 0.46, sheen: 0, normal: 0.55, clearcoat: 0.12 },
  fabric: { roughness: 0.94, sheen: 0.2, normal: 0.9, clearcoat: 0 },
  suede: { roughness: 1, sheen: 0.45, normal: 0.5, clearcoat: 0 },
};

export function createSeat(canvas, { onLabels } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.03).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.5;

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 12);

  const key = new THREE.DirectionalLight(0xfff1df, 2.0);
  key.position.set(1.7, 2.6, 2.1);
  const rim = new THREE.DirectionalLight(0xcfe0ff, 2.2);
  rim.position.set(-2.2, 1.5, -1.6);
  const fill = new THREE.DirectionalLight(0xffffff, 0.5);
  fill.position.set(-1.6, 0.6, 2.2);
  const sweep = new THREE.PointLight(0xffe2bd, 0, 2.4, 1.6);
  scene.add(key, rim, fill, sweep);

  const seat = new THREE.Group();
  scene.add(seat);

  const textures = { leather: leatherTexture(), fabric: fabricTexture(), suede: suedeTexture() };
  const coverMaterial = () =>
    new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, normalMap: textures.leather, transparent: true, opacity: 0 });
  const bodyMaterial = coverMaterial();
  const insertMaterial = coverMaterial();
  const stitchMaterial = new THREE.MeshStandardMaterial({ roughness: 0.6, transparent: true });
  const originalMaterial = new THREE.MeshPhysicalMaterial({ color: "#77736d", roughness: 0.96, vertexColors: true, normalMap: textures.fabric, normalScale: new THREE.Vector2(0.8, 0.8), sheen: 0.3 });
  const plastic = new THREE.MeshStandardMaterial({ color: "#1d1d1f", roughness: 0.62 });
  const metal = new THREE.MeshStandardMaterial({ color: "#a9adb3", roughness: 0.28, metalness: 1 });

  const pads = buildPads();
  const mounts = { backrest: new THREE.Group(), cushion: new THREE.Group(), headrest: new THREE.Group() };
  // Oturak yastığı yatık: "ön" yüz yukarı bakar, p=0 öne gelir.
  mounts.cushion.rotation.x = -Math.PI / 2 + 0.1;
  mounts.cushion.position.set(0, 0.29, 0.33);
  mounts.backrest.rotation.x = -0.25;
  mounts.backrest.position.set(0, 0.3, -0.2);
  mounts.headrest.position.set(0, 0.735, 0.03);
  mounts.headrest.rotation.x = 0.12;
  mounts.backrest.add(mounts.headrest);
  seat.add(mounts.cushion, mounts.backrest);

  Object.entries(mounts).forEach(([name, mount]) => {
    const geometry = createPatch(pads[name], { s: [-0.5, 0.5], p: [0, 1], thickness: -0.004, closed: true, columns: 96, rows: 64 });
    mount.add(new THREE.Mesh(geometry, originalMaterial));
  });

  // Başlık çubukları, yan plastik, ray.
  const post = new THREE.CylinderGeometry(0.0065, 0.0065, 0.16, 16);
  [-0.055, 0.055].forEach((x) => {
    const mesh = new THREE.Mesh(post, metal);
    mesh.position.set(x, 0.7, 0.03);
    mounts.backrest.add(mesh);
  });
  const shell = (width, height, depth, radius) => {
    const shape = new THREE.Shape();
    const x = -width / 2;
    const y = -height / 2;
    shape.moveTo(x + radius, y);
    shape.lineTo(x + width - radius, y).quadraticCurveTo(x + width, y, x + width, y + radius);
    shape.lineTo(x + width, y + height - radius).quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    shape.lineTo(x + radius, y + height).quadraticCurveTo(x, y + height, x, y + height - radius);
    shape.lineTo(x, y + radius).quadraticCurveTo(x, y, x + radius, y);
    return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 10 });
  };
  [-1, 1].forEach((direction) => {
    const skirt = new THREE.Mesh(shell(0.5, 0.12, 0.022, 0.05), plastic);
    skirt.rotation.y = Math.PI / 2;
    skirt.position.set(direction * 0.258 - 0.011, 0.222, 0.06);
    const rail = new THREE.Mesh(shell(0.034, 0.024, 0.58, 0.006), metal);
    rail.position.set(direction * 0.2, 0.125, -0.24);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.09, 0.4), plastic);
    leg.position.set(direction * 0.2, 0.17, 0.05);
    seat.add(skirt, rail, leg);
  });
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 40), plastic);
  knob.rotation.z = Math.PI / 2;
  knob.position.set(0.288, 0.232, -0.1);
  seat.add(knob);

  // Zemin gölgesi.
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const context = shadowCanvas.getContext("2d");
  const gradient = context.createRadialGradient(128, 128, 8, 128, 128, 126);
  gradient.addColorStop(0, "rgba(0,0,0,0.5)");
  gradient.addColorStop(0.5, "rgba(0,0,0,0.2)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.06, 1.12),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.108, 0.05);
  seat.add(shadow);

  // Kılıf parçaları + dikişler.
  const stitchShape = new THREE.CapsuleGeometry(0.0021, 0.0115, 3, 6);
  const stitches = [];
  const pieces = pieceList(pads).map((item) => {
    const group = new THREE.Group();
    const pad = pads[item.pad];
    const center = pad.point((item.s[0] + item.s[1]) / 2, (Math.max(item.p[0], 0.2) + Math.min(item.p[1], 0.8)) / 2);
    const options = { ...item, channels: item.insert && !item.plain ? { count: 6, depth: 0.007 } : null };
    const mesh = new THREE.Mesh(createPatch(pad, options), item.insert ? insertMaterial : bodyMaterial);
    group.add(mesh);
    if (item.insert) {
      [0.0075, 0.0165].forEach((inset) => {
        const matrices = stitchMatrices(pad, { ...item, inset });
        const instanced = new THREE.InstancedMesh(stitchShape, stitchMaterial, matrices.length);
        matrices.forEach((matrix, index) => instanced.setMatrixAt(index, matrix));
        instanced.count = 0;
        instanced.frustumCulled = false;
        group.add(instanced);
        stitches.push({ mesh: instanced, total: matrices.length, order: item.order });
      });
    }
    mounts[item.pad].add(group);
    return { ...item, group, mesh, options, center };
  });

  // Ölçü çizgileri.
  const measureMaterial = new THREE.MeshBasicMaterial({ color: "#4a9be6", transparent: true, opacity: 0 });
  const measures = [];
  function addMeasure(parent, from, to, tick, label, at) {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const group = new THREE.Group();
    const direction = new THREE.Vector3().subVectors(b, a);
    const reach = direction.length();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, reach, 8), measureMaterial);
    line.quaternion.copy(turn);
    line.position.copy(a).addScaledVector(direction, 0.5);
    group.add(line);
    [a, b].forEach((end) => {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.0044, 0.0044, 0.0044), measureMaterial);
      mark.scale.set(...tick.map((value) => (value ? value / 0.0044 : 1)));
      mark.position.copy(end);
      group.add(mark);
    });
    parent.add(group);
    measures.push({ group, line, a, b, direction, label, middle: a.clone().addScaledVector(direction, at), parent });
  }
  addMeasure(mounts.backrest, [-0.33, 0.02, 0.06], [-0.33, 0.66, 0.09], [0.05, 0, 0], "Sırt yüksekliği", 1.04);
  addMeasure(mounts.backrest, [-0.255, 0.4, 0.17], [0.255, 0.4, 0.17], [0, 0.05, 0], "Omuz genişliği", 0.55);
  addMeasure(mounts.cushion, [0.33, 0.01, 0.1], [0.33, 0.52, 0.1], [0.05, 0, 0], "Oturak derinliği", 0.5);

  /* ---------- Durum ---------- */

  const state = { progress: 0, target: 0, spin: 0, spinTarget: 0, active: false, width: 1, height: 1, texture: "leather", dirty: true, moving: false };
  const look = {
    body: new THREE.Color("#171412"),
    insert: new THREE.Color("#a5602e"),
    stitch: new THREE.Color("#d39a62"),
  };
  bodyMaterial.color.copy(look.body);
  insertMaterial.color.copy(look.insert);
  stitchMaterial.color.copy(look.stitch);

  function dress(material, kind) {
    const values = BODY_LOOK[kind] || BODY_LOOK.leather;
    material.normalMap = textures[kind] || textures.leather;
    material.normalScale.setScalar(values.normal);
    material.roughness = values.roughness;
    material.sheen = values.sheen;
    material.sheenRoughness = 0.55;
    material.clearcoat = values.clearcoat;
    material.clearcoatRoughness = 0.45;
    material.needsUpdate = true;
  }
  dress(bodyMaterial, "leather");
  dress(insertMaterial, "leather");

  function setLook({ body, insert, stitch, texture, bodyTexture }) {
    // Koyu renk tam siyaha kaçmasın; form ışıkta okunabilsin.
    if (body) look.body.set(body).lerp(new THREE.Color("#4a4642"), 0.12);
    if (insert) look.insert.set(insert).multiplyScalar(0.72);
    if (stitch) look.stitch.set(stitch);
    if (texture && texture !== state.texture) {
      state.texture = texture;
      pieces.forEach((piece) => {
        if (!piece.insert || piece.plain) return;
        piece.mesh.geometry.dispose();
        piece.mesh.geometry = createPatch(pads[piece.pad], { ...piece.options, channels: texture === "leather" ? { count: 6, depth: 0.007 } : null });
      });
      dress(insertMaterial, texture);
    }
    if (bodyTexture) {
      dress(bodyMaterial, bodyTexture);
      bodyMaterial.sheenColor.set("#ffffff").lerp(look.body, 0.75);
    }
    insertMaterial.sheenColor.set("#ffffff").lerp(look.insert, 0.8);
    wake();
  }

  const world = new THREE.Vector3();

  function pose() {
    const t = state.progress;

    const appear = smooth(0.24, 0.4, t);
    const solid = appear > 0.995;
    [bodyMaterial, insertMaterial].forEach((material) => {
      material.opacity = appear;
      material.depthWrite = appear > 0.5;
      if (material.transparent === solid) {
        material.transparent = !solid;
        material.needsUpdate = true;
      }
    });
    pieces.forEach((piece) => {
      const start = 0.46 + piece.order * 0.2;
      const closed = easeOut(smooth(start, start + 0.17, t));
      const open = (1 - closed) * mix(1.35, 1, smooth(0.24, 0.46, t));
      const [ax, ay, az] = piece.away;
      const float = Math.sin(t * 22 + piece.order * 9) * 0.006 * (1 - closed);
      piece.group.visible = appear > 0.002;
      piece.group.rotation.set(piece.turn[0] * open, piece.turn[1] * open, piece.turn[2] * open);
      // Parça kendi merkezi etrafında dönsün.
      world.copy(piece.center).applyEuler(piece.group.rotation);
      piece.group.position.set(
        ax * open + piece.center.x - world.x,
        ay * open + piece.center.y - world.y + float,
        az * open + piece.center.z - world.z
      );
    });
    stitches.forEach((item) => {
      const start = 0.7 + item.order * 0.14;
      item.mesh.count = Math.round(item.total * smooth(start, start + 0.14, t));
    });

    const measured = smooth(0.02, 0.1, t) * (1 - smooth(0.2, 0.28, t));
    measureMaterial.opacity = measured;
    measures.forEach((item, index) => {
      const drawn = smooth(0.02 + index * 0.035, 0.1 + index * 0.035, t);
      item.group.visible = measured > 0.01;
      item.line.scale.y = Math.max(0.001, drawn);
      item.line.position.copy(item.a).addScaledVector(item.direction, drawn / 2);
    });

    seat.rotation.y = mix(-0.62, -0.5, smooth(0, 0.3, t)) + 0.95 * smooth(0.34, 0.86, t) + 0.08 * smooth(0.86, 1, t) + state.spin;
    const shine = smooth(0.86, 0.93, t) * (1 - smooth(0.95, 1, t));
    sweep.intensity = shine * 2.4;
    sweep.position.set(mix(-0.7, 0.8, smooth(0.86, 1, t)), 0.8, 0.8);

    const wide = smooth(0.24, 0.42, t) * (1 - smooth(0.66, 0.84, t));
    const narrow = state.width / state.height;
    const distance = mix(2.85, 3.45, wide) * (narrow < 0.86 ? 0.86 / narrow : 1);
    camera.position.set(0, 1.02 + 0.12 * wide, distance);
    camera.lookAt(0, 0.59 + 0.03 * wide, 0);
  }

  function render() {
    pose();
    renderer.render(scene, camera);
    if (onLabels) {
      seat.updateMatrixWorld();
      onLabels(
        measures.map((item) => {
          world.copy(item.middle).applyMatrix4(item.parent.matrixWorld).project(camera);
          return { text: item.label, x: (world.x * 0.5 + 0.5) * state.width, y: (0.5 - world.y * 0.5) * state.height, opacity: measureMaterial.opacity };
        })
      );
    }
  }

  let raf = 0;
  let last = 0;
  function frame(now) {
    raf = 0;
    if (!state.active) return;
    const delta = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const ease = 1 - Math.exp(-delta * 9);
    state.progress += (state.target - state.progress) * ease;
    state.spin += (state.spinTarget - state.spin) * ease;
    const tint = 1 - Math.exp(-delta * 7);
    bodyMaterial.color.lerp(look.body, tint);
    insertMaterial.color.lerp(look.insert, tint);
    stitchMaterial.color.lerp(look.stitch, tint);
    const settled =
      Math.abs(state.target - state.progress) < 0.0004 &&
      Math.abs(state.spinTarget - state.spin) < 0.0006 &&
      Math.abs(insertMaterial.color.r - look.insert.r) + Math.abs(insertMaterial.color.b - look.insert.b) + Math.abs(bodyMaterial.color.r - look.body.r) + Math.abs(stitchMaterial.color.r - look.stitch.r) < 0.003;
    render();
    if (!settled) raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (state.active && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  return {
    setProgress(value, instant = false) {
      state.target = clamp(value);
      if (instant) state.progress = state.target;
      wake();
    },
    setLook,
    spinBy(delta) {
      state.spinTarget += delta;
      wake();
    },
    resetSpin() {
      state.spinTarget = Math.round(state.spin / (Math.PI * 2)) * Math.PI * 2;
      wake();
    },
    setActive(value) {
      state.active = value;
      wake();
    },
    resize(width, height) {
      if (!width || !height) return;
      state.width = width;
      state.height = height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 700 ? 2 : 1.75));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (state.active) render();
    },
    dispose() {
      state.active = false;
      cancelAnimationFrame(raf);
      scene.traverse((node) => {
        node.geometry?.dispose();
        if (node.material) node.material.dispose();
      });
      Object.values(textures).forEach((texture) => texture.dispose());
      shadow.material.map?.dispose();
      environment.dispose();
      room.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
