import * as THREE from "three";

// Chunky cartoon look: toon shading shared by every material. Five tones, and
// each runs softly into the next over a small part of the way round, so a barrel
// looks round without losing its bold light and dark sides.
let gradient: THREE.DataTexture | null = null;
const TONES = [84, 112, 172, 226, 255];
/** Where on the way round (0 = facing right away from the light, 1 = square on to it) each tone after the first starts. */
const STEPS = [0.34, 0.5, 0.68, 0.86];
const SOFT = 0.035;

export function toonGradient() {
  if (gradient) return gradient;
  const n = 128;
  const data = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n;
    let v = TONES[0];
    STEPS.forEach((at, k) => (v += (TONES[k + 1] - TONES[k]) * THREE.MathUtils.smoothstep(x, at - SOFT, at + SOFT)));
    data.fill(Math.round(v), i * 4, i * 4 + 3);
    data[i * 4 + 3] = 255;
  }
  gradient = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
  gradient.minFilter = THREE.LinearFilter;
  gradient.magFilter = THREE.LinearFilter;
  gradient.needsUpdate = true;
  return gradient;
}

// And a thin edge of sky light round everything that stands up, which lifts it
// off whatever's behind. It goes into the toon shader itself, so everything gets
// it. (Not level ground: seen from low down that's nearly all edge.)
const lit = THREE.ShaderLib.toon;
const END = "#include <opaque_fragment>";
if (!lit.fragmentShader.includes("rimLight"))
  lit.fragmentShader = lit.fragmentShader.replace(
    END,
    `float rimLight = 1.0 - clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 );
	float rimUp = dot( normalize( normal ), ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
	outgoingLight += ( diffuseColor.rgb * 0.75 + 0.05 ) * reflectedLight.indirectDiffuse.g * smoothstep( 0.55, 0.95, rimLight ) * smoothstep( -0.5, 0.4, rimUp ) * ( 1.0 - smoothstep( 0.75, 0.95, abs( rimUp ) ) ) * 0.8;
	${END}`,
  );

const cache = new Map<string, THREE.MeshToonMaterial>();

export function toon(color: string) {
  let m = cache.get(color);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient() });
    cache.set(color, m);
    plain.add(m);
  }
  return m;
}

const plain = new WeakSet<THREE.Material>();

/** Is this one of toon()'s own plain colours (so it can be painted into the vertices of a shared mesh instead)? */
export const isPlainToon = (m: THREE.Material) => plain.has(m);

let painted: THREE.MeshToonMaterial | null = null;

/** The toon material that takes its colour from the vertices. */
export function paintedToon() {
  return (painted ??= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
}

const mapCache = new Map<string, THREE.MeshToonMaterial>();

/** Toon material with a texture map (cached per texture). */
export function toonMap(map: THREE.Texture, color = "#ffffff") {
  const key = map.uuid + color;
  let m = mapCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, map, gradientMap: toonGradient() });
    mapCache.set(key, m);
  }
  return m;
}

export const SANDSTONE = ["#d98a4e", "#c8743c", "#e6a46a", "#bf6a33", "#dd9558"];

export const PALETTE = {
  felt: "#5cb83c",
  feltAlt: "#4fa833",
  feltDark: "#3f8f2a",
  wood: "#a8652f",
  woodDark: "#7a4520",
  plank: "#c98b4c",
  rail: "#6b6b73",
  desert: "#e2b77c",
  water: "#3b9fd6",
  mesa: "#c4643a",
  cactus: "#3f8a3a",
  barrel: "#8c4f24",
  metal: "#c8c8d0",
  cup: "#1b120a",
  flag: "#c0392b",
  ball: "#fffdf6",
};

const surfaceCache = new Map<string, THREE.MeshToonMaterial>();

/**
 * Shared, two-sided toon material for a playing surface whose UVs are in
 * world units (felt: u = x, v = -z, so the chequers line up across every
 * floor and ramp; planks: u across the walk, v along it).
 */
export function surfaceMaterial(key: string, map: () => THREE.Texture) {
  let m = surfaceCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ map: map(), gradientMap: toonGradient(), side: THREE.DoubleSide });
    surfaceCache.set(key, m);
  }
  return m;
}
