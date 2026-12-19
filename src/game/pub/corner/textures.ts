// The polished maple of the skittle alley (repeats every 2 units).
import * as THREE from "three";

const cache = new Map<string, THREE.CanvasTexture>();
function make(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
  let t = cache.get(key);
  if (t) return t;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!, size);
  t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
}

/** Long, pale, varnished maple boards running down the alley, with the aiming arrows. */
export function mapleTexture() {
  return make("maple", 256, (g, s) => {
    const tones = ["#e3b97a", "#d9ad6c", "#e8c287", "#dcb172", "#e1b676", "#d4a764", "#e6be80", "#dbb070"];
    const n = tones.length;
    for (let i = 0; i < n; i++) {
      g.fillStyle = tones[i];
      g.fillRect((i * s) / n, 0, s / n, s);
      // grain
      for (let k = 0; k < 14; k++) {
        g.fillStyle = `rgba(120,70,20,${0.05 + Math.random() * 0.06})`;
        g.fillRect((i * s) / n + Math.random() * (s / n), 0, 1, s);
      }
      g.fillStyle = "rgba(90,50,15,0.45)";
      g.fillRect((i * s) / n, 0, 1, s);
      // board ends, staggered
      g.fillRect((i * s) / n, ((i * 97) % s) | 0, s / n, 1);
    }
    // varnish sheen
    const grad = g.createLinearGradient(0, 0, s, s);
    grad.addColorStop(0, "rgba(255,255,255,0.08)");
    grad.addColorStop(0.5, "rgba(255,255,255,0)");
    grad.addColorStop(1, "rgba(255,255,255,0.06)");
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
}
