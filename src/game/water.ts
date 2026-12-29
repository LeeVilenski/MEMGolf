// One lot of water for the whole game: the light playing on it, glints, a paler
// look towards the far side, and rings spreading from a ball that's on it. It's
// laid over whatever colour the water already is (or carries its own). All of it
// is worked out from where things are in the world, so neighbouring bits of water
// always match up, and one clock (`waterTime`) runs the lot.
import * as THREE from "three";
import { gameRefs } from "./refs";

const shared = {
  t: { value: 0 },
  /** The ball nearest being wet: where, and how hard it's going (0: no ball). */
  ball: { value: new THREE.Vector4(0, -99, 0, 0) },
};

/** Once a frame (Weather.tsx calls it). */
export function runWater(time: number) {
  shared.t.value = time;
  const b = gameRefs.ball;
  if (!b?.isEnabled()) return void (shared.ball.value.w = 0);
  const p = b.translation();
  const v = b.linvel();
  shared.ball.value.set(p.x, p.y, p.z, Math.min(1, Math.hypot(v.x, v.z) / 3));
}

const HEAD = /* glsl */ `
  uniform float t; uniform vec4 ball;
  varying vec3 vAt;
  vec2 cell(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  // Light through ripples: bright lines where drifting cells meet.
  float web(vec2 p, float s){
    vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y)); vec2 o = cell(i + g); o = 0.5 + 0.42 * sin(s + 6.2831 * o);
      float d = length(g + o - f); if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return 1.0 - smoothstep(0.0, 0.12, b - a);
  }`;

export interface WaterLook {
  /** The water's own colour, and how solid it is. (0: it's only laid over something that's there already.) */
  base?: string;
  body?: number;
  /** The light on it, and how strong. */
  light?: string;
  shine?: number;
  /** Ripples to a unit. */
  scale?: number;
  /** Which way it's running (units a second along x and z). */
  flow?: readonly [number, number];
}

export function waterMaterial({ base = "#3a9bd8", body = 0, light = "#ffffff", shine = 0.4, scale = 0.8, flow = [0, 0] }: WaterLook) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      t: shared.t,
      ball: shared.ball,
      base: { value: new THREE.Color(base) },
      light: { value: new THREE.Color(light) },
      body: { value: body },
      shine: { value: shine },
      scale: { value: scale },
      flow: { value: new THREE.Vector2(flow[0], flow[1]) },
    },
    vertexShader: `varying vec3 vAt; #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>
      }`.replace(/#include <(\w+)>/g, "\n#include <$1>\n"),
    fragmentShader: `${HEAD}
      uniform vec3 base, light; uniform float body, shine, scale; uniform vec2 flow;
      #include <fog_pars_fragment>
      void main(){
        vec3 eye = cameraPosition - vAt; float far = length(eye); eye /= far;
        vec2 p = (vAt.xz - flow * t) * scale;
        p += 0.18 * sin(p.yx * 1.7 + t * 0.6);
        // (A long way off it would only be a shimmer of dots.)
        float near = 1.0 - smoothstep(18.0, 60.0, far);
        float w = web(p, t * 0.9) * near;
        float w2 = web(p * 0.43 + 5.0, t * 0.6) * (1.0 - smoothstep(50.0, 150.0, far));
        float lines = w * 0.7 + w2 * 0.4;
        // Glints: where the small lines cross the big ones, now and then.
        vec2 c = floor(p * 3.0); float r = cell(c).x;
        float glint = step(0.93, r) * smoothstep(0.3, 0.05, length(fract(p * 3.0) - 0.5)) * pow(max(0.0, sin(t * 2.0 + r * 200.0)), 8.0) * near;
        // The far side catches the sky.
        float sky = pow(1.0 - max(eye.y, 0.0), 4.0) * 0.45;
        // Rings round a ball that's down at the water.
        float d = distance(vAt.xz, ball.xz);
        float ring = ball.w * step(abs(vAt.y - ball.y), 0.35) * smoothstep(1.3, 0.15, d) * smoothstep(0.55, 0.95, sin(d * 17.0 - t * 11.0));
        float a = clamp(lines * shine + sky * shine + glint + ring * 0.7, 0.0, 1.0);
        gl_FragColor = vec4(mix(base, light, body > 0.0 ? a / max(a + body * (1.0 - a), 0.001) : 1.0), a + body * (1.0 - a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

/** Foam along a shore: a strip whose corners say how near the shore they are (the alpha of their colour), that breathes in and out. */
export function foamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { t: shared.t, ball: shared.ball },
    vertexShader: `attribute vec4 color; varying float vA; varying vec3 vAt;
      void main(){ vA = color.a; vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `${HEAD}
      varying float vA;
      void main(){
        // A line of surf that runs in and fades, over and over, not all along at once; and lace at the water's edge.
        float when = fract(t * 0.13 + 0.5 * sin(vAt.x * 0.11) + 0.5 * sin(vAt.z * 0.09));
        float at = 0.1 + when * 0.95;
        float surf = smoothstep(0.17, 0.0, abs(vA - at + 0.05 * sin(vAt.x * 2.1 + vAt.z * 1.7 + t))) * sin(when * 3.14159);
        float lace = web(vAt.xz * 1.6, t * 0.8);
        float edge = smoothstep(0.62, 0.98, vA + 0.07 * sin(t * 0.8 + vAt.x + vAt.z));
        gl_FragColor = vec4(1.0, 1.0, 1.0, clamp(edge * 0.8 + surf * (0.45 + 0.4 * lace) + lace * vA * 0.28, 0.0, 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
