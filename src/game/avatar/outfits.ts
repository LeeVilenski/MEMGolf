import * as THREE from 'three';
import type { OutfitId } from '../players';
import { HEAD_Y } from './dimensions';
import { HEAD_W } from './face';
import { PAUL_SHIRTS, type Canvas2D, type Fabric } from './fabric';
import type { Look, Mat } from './looks';

/**
 * MEMGolf: outfits unlocked with stars (../challenges.ts), worn over a character or the
 * player's own look: a shirt, trousers and shoes, and for most of them something on the head.
 */

const plain = (color: string) => (p: Canvas2D) => {
  p.c.fillStyle = color;
  p.c.fillRect(0, 0, p.w, p.h);
};

/** Buttons down the middle of the front. */
const buttons = (p: Canvas2D, color: string, from: number, gap = 48) => {
  p.c.fillStyle = color;
  for (let y = p.y(from); y < p.h - 10; y += gap) {
    p.c.beginPath();
    p.c.arc(p.w * 0.5, y, 5, 0, Math.PI * 2);
    p.c.fill();
  }
};

/** An open V of shirt at the front, between a waistcoat's or jacket's lapels. */
const vee = (p: Canvas2D, shirt: string, lapel: string, bottom: number) => {
  const m = p.w * 0.5;
  for (const [half, col, y] of [[118, lapel, bottom - 0.03], [84, shirt, bottom]] as const) {
    p.c.fillStyle = col;
    p.c.beginPath();
    p.c.moveTo(m - half, 0);
    p.c.lineTo(m + half, 0);
    p.c.lineTo(m, p.y(y));
    p.c.fill();
  }
};

const fivePoint = (p: Canvas2D, x: number, y: number, r: number, color: string) => {
  p.c.fillStyle = color;
  p.c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const q = i % 2 ? r * 0.45 : r;
    p.c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  p.c.fill();
};

/** Red gingham. */
const gingham = (size: number) => (p: Canvas2D) => {
  plain('#f6ead9')(p);
  p.c.fillStyle = 'rgba(190,40,38,0.55)';
  for (let x = 0; x < p.w; x += size * 2) p.c.fillRect(x, 0, size, p.h);
  for (let y = 0; y < p.h; y += size * 2) p.c.fillRect(0, y, p.w, size);
};

const COWBOY: Fabric = {
  id: 'outfit-cowboy',
  base: 0xc9524a,
  torso: (p) => {
    gingham(16)(p);
    // A tan leather waistcoat, open down the front.
    p.c.fillStyle = '#8a5a30';
    p.c.fillRect(0, 0, p.w * 0.41, p.h);
    p.c.fillRect(p.w * 0.59, 0, p.w * 0.41, p.h);
    p.c.fillStyle = '#5f3b1c';
    p.c.fillRect(p.w * 0.405, 0, 7, p.h);
    p.c.fillRect(p.w * 0.59, 0, 7, p.h);
    buttons(p, '#f6ead9', 1.36);
  },
  sleeve: gingham(16),
};

const SHERIFF: Fabric = {
  id: 'outfit-sheriff',
  base: 0x23262e,
  torso: (p) => {
    plain('#23262e')(p);
    vee(p, '#f3efe6', '#3a3f4b', 1.2);
    buttons(p, '#d8b24a', 1.16);
    fivePoint(p, p.w * 0.62, p.y(1.28), 34, '#ffcf3a');
  },
  sleeve: plain('#f3efe6'),
};

const LANDLORD: Fabric = {
  id: 'outfit-landlord',
  base: 0xf5f3ee,
  torso: (p) => {
    plain('#f5f3ee')(p);
    buttons(p, '#cfcac0', 1.36);
    // A bottle-green apron: a bib in front, all the way round below the waist.
    p.c.fillStyle = '#1f4d38';
    p.c.fillRect(p.w * 0.38, p.y(1.3), p.w * 0.24, p.h);
    p.c.fillRect(p.w * 0.2, p.y(1.04), p.w * 0.6, p.h);
    for (const x of [0.385, 0.605]) p.c.fillRect(p.w * x, 0, 10, p.y(1.3));
    p.c.fillStyle = '#e9c46a';
    p.c.fillRect(p.w * 0.38, p.y(1.3), p.w * 0.24, 5);
  },
  sleeve: plain('#f5f3ee'),
};

const CHAMPION: Fabric = {
  id: 'outfit-champion',
  base: 0xe6b422,
  torso: (p) => {
    plain('#e6b422')(p);
    // Sequins.
    for (let i = 0; i < 1400; i++) {
      p.c.fillStyle = i % 3 ? 'rgba(255,240,170,0.55)' : 'rgba(150,100,10,0.35)';
      p.c.fillRect((i * 97.3) % p.w, (i * 53.9) % p.h, 5, 5);
    }
    vee(p, '#ffffff', '#1a1a22', 1.16);
    buttons(p, '#1a1a22', 1.1);
  },
  sleeve: plain('#e6b422'),
};

type Add = (geo: THREE.BufferGeometry, color: number, y: number) => THREE.Mesh;

/** Something worn on the head: placed at heights above the middle of the head. */
const hat = (build: (add: Add) => void) => (g: THREE.Object3D, mat: Mat) => {
  build((geo, color, y) => {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(0, HEAD_Y + y, 0.004);
    g.add(m);
    return m;
  });
};

const NARROW = HEAD_W / 0.094;

/** A wide-brimmed hat, the brim curled up at the sides and the crown pinched. */
const brimmed = (felt: number, band: number) =>
  hat((add) => {
    const ring = new THREE.RingGeometry(0.085, 0.2, 40, 6).rotateX(-Math.PI / 2);
    const q = ring.getAttribute('position');
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i);
      const z = q.getZ(i);
      q.setY(i, 1.9 * x * x - 0.5 * z * z);
      q.setX(i, x * 0.86);
      q.setZ(i, z * 1.08);
    }
    ring.computeVertexNormals();
    // Seen from above and below: a second copy, faces turned over.
    const under = ring.clone();
    const idx = under.getIndex()!;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i);
      idx.setX(i, idx.getX(i + 1));
      idx.setX(i + 1, a);
    }
    under.computeVertexNormals();
    add(ring, felt, 0.058);
    add(under, felt, 0.054);
    const crown = add(
      new THREE.LatheGeometry(
        ([[0.107, 0], [0.104, 0.05], [0.094, 0.1], [0.074, 0.122], [0.03, 0.112], [0, 0.106]] as const).map(([r, y]) => new THREE.Vector2(r, y)),
        28,
      ),
      felt,
      0.05,
    );
    crown.scale.set(0.95 * NARROW, 1, 1.06);
    const ribbon = add(new THREE.CylinderGeometry(0.1075, 0.109, 0.022, 28, 1, true), band, 0.068);
    ribbon.scale.set(0.95 * NARROW, 1, 1.06);
  });

/** A flat cap: a low crown leaning forward over a short peak. */
const flatCap = hat((add) => {
  const top = add(new THREE.SphereGeometry(0.112, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0x6b6a5e, 0.036);
  top.scale.set(1.02 * NARROW, 0.68, 1.12);
  top.rotation.x = -0.12;
  const peak = add(new THREE.CylinderGeometry(0.088, 0.088, 0.01, 20, 1, false, Math.PI / 2, Math.PI), 0x55544a, 0.036);
  peak.position.z = -0.07;
  peak.scale.set(1.05 * NARROW, 1, 0.8);
  peak.rotation.x = -0.2;
});

/** A gold crown with a jewel on every point. */
const crown = hat((add) => {
  const N = 8;
  const band = add(new THREE.CylinderGeometry(0.106, 0.103, 0.04, 32, 1), 0xf4c430, 0.078);
  band.scale.set(0.95 * NARROW, 1, 1.06);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = Math.sin(a) * 0.098 * NARROW;
    const z = Math.cos(a) * 0.104;
    const point = add(new THREE.ConeGeometry(0.03, 0.055, 4), 0xf4c430, 0.12);
    point.position.x += x;
    point.position.z += z;
    point.rotation.y = a + Math.PI / 4;
    const jewel = add(new THREE.SphereGeometry(0.011, 10, 8), i % 2 ? 0xd8263c : 0x2f7fd6, 0.153);
    jewel.position.x += x;
    jewel.position.z += z;
  }
});

const OUTFITS: Record<OutfitId, { look: Partial<Look>; hat?: Look['hairPieces'] }> = {
  hawaiian: {
    look: { fabric: PAUL_SHIRTS[2], shirt: 0x10c4d0, legs: { kind: 'shorts', color: 0xe9dcc0 }, shoes: 0xf4f1e8, glasses: 0x3f444b, lenses: 0x161b26 },
  },
  cowboy: {
    look: { fabric: COWBOY, shirt: 0xc9524a, legs: { kind: 'trousers', color: 0x3c5a86 }, shoes: 0x5a3418 },
    hat: brimmed(0xb07a42, 0x4a2a14),
  },
  landlord: {
    look: { fabric: LANDLORD, shirt: 0xf5f3ee, legs: { kind: 'trousers', color: 0x26272c }, shoes: 0x1b1b1e },
    hat: flatCap,
  },
  sheriff: {
    look: { fabric: SHERIFF, shirt: 0xf3efe6, legs: { kind: 'trousers', color: 0x2c2e36 }, shoes: 0x2a1a10 },
    hat: brimmed(0x24262c, 0xd8b24a),
  },
  champion: {
    look: { fabric: CHAMPION, shirt: 0xe6b422, legs: { kind: 'trousers', color: 0x1a1a22 }, shoes: 0xffffff },
    hat: crown,
  },
};

/** A look with an outfit put on over it (face, hair, build and anything held stay as they are). */
export function dressUp(look: Look, id?: OutfitId): Look {
  const outfit = id && OUTFITS[id];
  if (!outfit) return look;
  const worn: Look = { ...look, sleeves: undefined, accessory: undefined, ...outfit.look };
  if (outfit.hat) {
    worn.cap = undefined;
    // Hair lies flat under a hat (a ponytail still hangs down behind).
    worn.hairStyle = { thickness: 0.004, top: 0, ponytail: look.hairStyle?.ponytail };
    worn.hairPieces = outfit.hat;
  }
  return worn;
}
