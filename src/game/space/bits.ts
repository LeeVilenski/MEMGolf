// What the station's drawings share.
import * as THREE from "three";

export const GREEN = "#4dff9a";
export const RED = "#ff4a5e";
export const AMBER = "#ffc23d";
export const glow = (c = "#ffffff") => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
export const ease = (now: number, want: number, dt: number, k = 12) => now + (want - now) * (1 - Math.exp(-dt * k));
/** See-through, for glass, water and light. */
export const clear = (c: string, opacity: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
