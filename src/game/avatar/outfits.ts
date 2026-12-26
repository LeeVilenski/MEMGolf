import * as THREE from 'three';
import type { HatId, OutfitId, SpecsId } from '../players';
import { HEAD_Y } from './dimensions';
import { HEAD_W } from './face';
import { PAUL_SHIRTS, type Canvas2D, type Fabric } from './fabric';
import type { Look, Mat } from './looks';

/**
 * MEMGolf: outfits unlocked with stars (../challenges.ts), worn over a character or the
 * player's own look: a shirt, trousers and shoes, and for most of them something on the head.
 * Hats and glasses are unlocked on their own too, and go on over an outfit's.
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

const PLUSFOURS: Fabric = {
  id: 'outfit-plusfours',
  base: 0x7d3b3f,
  torso: (p) => {
    plain('#7d3b3f')(p);
    // Argyle: diamonds in two colours, with a fine line through them.
    const W = p.w / 12;
    const H = 74;
    for (let r = 0; r * H < p.h + H; r++)
      for (let i = 0; i < 12; i++) {
        const x = (i + 0.5) * W;
        const y = r * H;
        p.c.fillStyle = (i + r) % 2 ? '#e8d3a2' : '#47624f';
        p.c.beginPath();
        p.c.moveTo(x, y - H / 2);
        p.c.lineTo(x + W / 2, y);
        p.c.lineTo(x, y + H / 2);
        p.c.lineTo(x - W / 2, y);
        p.c.fill();
      }
    vee(p, '#f3efe6', '#5d282c', 1.3);
    // A knitted tie.
    p.c.fillStyle = '#2f4a3a';
    p.c.fillRect(p.w * 0.5 - 13, 0, 26, p.y(1.32));
  },
  sleeve: plain('#f3efe6'),
};

const VAMPIRE: Fabric = {
  id: 'outfit-vampire',
  base: 0x17151c,
  torso: (p) => {
    plain('#17151c')(p);
    // The cape's red lining turned back either side of a waistcoat.
    p.c.fillStyle = '#a3142a';
    p.c.fillRect(p.w * 0.36, 0, p.w * 0.28, p.h);
    p.c.fillStyle = '#2a2432';
    p.c.fillRect(p.w * 0.4, 0, p.w * 0.2, p.h);
    vee(p, '#f6f3ee', '#17151c', 1.22);
    buttons(p, '#d8b24a', 1.18);
    // A medal on a red ribbon.
    p.c.fillStyle = '#a3142a';
    p.c.fillRect(p.w * 0.5 - 7, 0, 14, p.y(1.34));
    p.c.fillStyle = '#ffcf3a';
    p.c.beginPath();
    p.c.arc(p.w * 0.5, p.y(1.33), 17, 0, Math.PI * 2);
    p.c.fill();
  },
  sleeve: plain('#17151c'),
};

const hoops = (a: string, b: string, size: number) => (p: Canvas2D) => {
  plain(a)(p);
  p.c.fillStyle = b;
  for (let y = 0; y < p.h; y += size * 2) p.c.fillRect(0, y, p.w, size);
};

const PIRATE: Fabric = {
  id: 'outfit-pirate',
  base: 0xf1ece0,
  torso: (p) => {
    hoops('#f1ece0', '#b3262b', 30)(p);
    // A long navy coat, open, with gold edges; and a sash and buckle at the waist.
    p.c.fillStyle = '#22315a';
    p.c.fillRect(0, 0, p.w * 0.39, p.h);
    p.c.fillRect(p.w * 0.61, 0, p.w * 0.39, p.h);
    p.c.fillStyle = '#e3b341';
    p.c.fillRect(p.w * 0.384, 0, 9, p.h);
    p.c.fillRect(p.w * 0.61, 0, 9, p.h);
    p.c.fillStyle = '#3a2416';
    p.c.fillRect(p.w * 0.39, p.y(1.02), p.w * 0.22, 36);
    p.c.fillStyle = '#e3b341';
    p.c.fillRect(p.w * 0.5 - 24, p.y(1.02) - 6, 48, 48);
    p.c.fillStyle = '#3a2416';
    p.c.fillRect(p.w * 0.5 - 13, p.y(1.02) + 5, 26, 26);
  },
  sleeve: plain('#22315a'),
};

const MAGICIAN: Fabric = {
  id: 'outfit-magician',
  base: 0x4b2a7b,
  torso: (p) => {
    plain('#4b2a7b')(p);
    for (let i = 0; i < 34; i++) fivePoint(p, (i * 151) % p.w, (i * 97 + 20) % p.h, 8 + (i % 3) * 4, '#ffd76a');
    vee(p, '#ffffff', '#17131f', 1.18);
    buttons(p, '#17131f', 1.3);
    // A red bow tie.
    p.c.fillStyle = '#d0243a';
    const y = p.y(1.42);
    for (const s of [-1, 1]) {
      p.c.beginPath();
      p.c.moveTo(p.w * 0.5, y);
      p.c.lineTo(p.w * 0.5 + s * 40, y - 20);
      p.c.lineTo(p.w * 0.5 + s * 40, y + 20);
      p.c.fill();
    }
  },
  sleeve: plain('#4b2a7b'),
};

const ASTRONAUT: Fabric = {
  id: 'outfit-astronaut',
  base: 0xeef1f5,
  torso: (p) => {
    plain('#eef1f5')(p);
    p.c.fillStyle = '#cfd6df';
    for (let y = p.y(1.0); y < p.h; y += 26) p.c.fillRect(0, y, p.w, 5);
    p.c.fillStyle = '#e8692c';
    p.c.fillRect(0, p.y(1.05), p.w, 14);
    // The control pack on the chest.
    p.c.fillStyle = '#aeb8c6';
    p.c.fillRect(p.w * 0.41, p.y(1.32), p.w * 0.18, p.y(1.14) - p.y(1.32));
    ['#e23b3b', '#ffd23f', '#38b26a'].forEach((col, i) => {
      p.c.fillStyle = col;
      p.c.beginPath();
      p.c.arc(p.w * (0.445 + i * 0.055), p.y(1.27), 11, 0, Math.PI * 2);
      p.c.fill();
    });
    p.c.fillStyle = '#1c2b46';
    p.c.fillRect(p.w * 0.43, p.y(1.22), p.w * 0.14, 24);
  },
  sleeve: plain('#eef1f5'),
};

const BELLHOP: Fabric = {
  id: 'outfit-bellhop',
  base: 0xb4342a,
  torso: (p) => {
    plain('#b4342a')(p);
    // Two rows of brass buttons, with braid across between them.
    for (let i = 0; i < 5; i++) {
      const y = p.y(1.36 - i * 0.075);
      p.c.fillStyle = '#e2b355';
      p.c.fillRect(p.w * 0.44, y - 3, p.w * 0.12, 6);
      for (const s of [-1, 1]) {
        p.c.beginPath();
        p.c.arc(p.w * (0.5 + s * 0.065), y, 9, 0, Math.PI * 2);
        p.c.fill();
      }
    }
    // A stand-up collar and a belt.
    p.c.fillRect(p.w * 0.38, p.y(1.44), p.w * 0.24, 8);
    p.c.fillStyle = '#2a2d48';
    p.c.fillRect(0, p.y(1.02), p.w, 24);
  },
  sleeve: plain('#b4342a'),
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

/** A pillbox, a little on one side, with gold braid and a chinstrap's worth of cheek. */
const pillbox = hat((add) => {
  const box = add(new THREE.CylinderGeometry(0.098, 0.1, 0.075, 30), 0xb4342a, 0.105);
  box.rotation.z = -0.1;
  const braid = add(new THREE.CylinderGeometry(0.103, 0.103, 0.018, 30), 0xe2b355, 0.078);
  braid.rotation.z = -0.1;
  add(new THREE.SphereGeometry(0.014, 12, 8), 0xe2b355, 0.147);
});

const NARROW = HEAD_W / 0.094;

/** The same shape facing the other way, for the inside of something. */
const insideOut = (geo: THREE.BufferGeometry) => {
  const g = geo.clone();
  const idx = g.getIndex()!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    idx.setX(i, idx.getX(i + 1));
    idx.setX(i + 1, a);
  }
  g.computeVertexNormals();
  return g;
};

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
    add(ring, felt, 0.058);
    add(insideOut(ring), felt, 0.054);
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

/** A flat-brimmed hat with straight sides: `tall` for a top hat, low for a boater. */
const straight = (felt: number, band: number, tall: number, flare = 1) =>
  hat((add) => {
    const brim = add(new THREE.CylinderGeometry(0.158, 0.158, 0.008, 36), felt, 0.056);
    brim.scale.set(0.95 * NARROW, 1, 1.04);
    const sides = add(new THREE.CylinderGeometry(0.104 * flare, 0.104, tall, 32), felt, 0.056 + tall / 2);
    sides.scale.set(0.95 * NARROW, 1, 1.06);
    const ribbon = add(new THREE.CylinderGeometry(0.1065, 0.1065, 0.028, 32, 1, true), band, 0.075);
    ribbon.scale.set(0.95 * NARROW, 1, 1.06);
  });

/** A close-fitting dome over the top of the head, as a cap or a helmet. */
const dome = (add: Add, color: number, y = 0.036, r = 0.112) => {
  const top = add(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), color, y);
  top.scale.set(0.98 * NARROW, 0.95, 1.04);
  return top;
};

/** A cocked hat: the brim turned up on three sides, a skull on the front. */
const tricorn = hat((add) => {
  dome(add, 0x1d1a20, 0.045);
  const wall = new THREE.CylinderGeometry(0.17, 0.112, 0.07, 48, 1, true);
  const q = wall.getAttribute('position');
  for (let i = 0; i < q.count; i++) {
    if (q.getY(i) < 0) continue;
    // Three points, one to the front.
    const a = Math.atan2(q.getX(i), -q.getZ(i));
    const k = 0.76 + 0.24 * Math.cos(3 * a);
    q.setX(i, q.getX(i) * k);
    q.setZ(i, q.getZ(i) * k);
  }
  wall.computeVertexNormals();
  add(wall, 0x1d1a20, 0.08).scale.set(NARROW, 1, 1);
  add(insideOut(wall), 0x2b2630, 0.08).scale.set(NARROW, 1, 1);
  const skull = add(new THREE.SphereGeometry(0.017, 14, 10), 0xf4efe2, 0.092);
  skull.position.z = -0.147;
  const jaw = add(new THREE.BoxGeometry(0.018, 0.012, 0.014), 0xf4efe2, 0.075);
  jaw.position.z = -0.146;
  for (const s of [-1, 1]) {
    const eye = add(new THREE.SphereGeometry(0.005, 8, 6), 0x1d1a20, 0.094);
    eye.position.set(s * 0.007, eye.position.y, -0.162);
  }
});

/** A white helmet, open at the front, with a gold rim. */
const spaceHelmet = hat((add) => {
  const R = 0.165;
  // (SphereGeometry's phi runs round from −x; the front, −z, is at 3π/2.)
  const open = 0.95;
  const shell = new THREE.SphereGeometry(R, 40, 20, Math.PI * 1.5 + open, Math.PI * 2 - open * 2, 0.55, Math.PI - 1.15);
  add(shell, 0xf3f5f8, 0.01);
  add(insideOut(shell), 0x9aa6b8, 0.01);
  const top = new THREE.SphereGeometry(R, 40, 6, 0, Math.PI * 2, 0, 0.56);
  add(top, 0xf3f5f8, 0.01);
  add(insideOut(top), 0x9aa6b8, 0.01);
  for (const s of [-1, 1]) {
    const pod = add(new THREE.CylinderGeometry(0.036, 0.036, 0.022, 20).rotateZ(Math.PI / 2), 0xe8692c, 0.01);
    pod.position.x = s * (R + 0.004);
  }
  const collar = add(new THREE.TorusGeometry(0.098, 0.014, 10, 32).rotateX(Math.PI / 2), 0xd8b24a, -0.14);
  collar.position.z = 0.01;
});

const HATS: Record<Exclude<HatId, 'bare'>, NonNullable<Look['hairPieces']>> = {
  visor: hat((add) => {
    const band = add(new THREE.CylinderGeometry(0.108, 0.108, 0.034, 32, 1, true), 0xffffff, 0.052);
    band.scale.set(0.97 * NARROW, 1, 1.05);
    const peak = add(new THREE.CylinderGeometry(0.108, 0.108, 0.008, 24, 1, false, Math.PI / 2, Math.PI), 0x2bb673, 0.045);
    peak.position.z = -0.062;
    peak.scale.set(0.95 * NARROW, 1, 1.1);
    peak.rotation.x = -0.16;
  }),
  party: hat((add) => {
    add(new THREE.ConeGeometry(0.075, 0.18, 28), 0xe8457a, 0.172);
    for (const [y, r, col] of [[0.115, 0.066, 0xffd23f], [0.155, 0.05, 0x39b7e8], [0.195, 0.034, 0xffd23f]] as const) add(new THREE.TorusGeometry(r, 0.006, 8, 28).rotateX(Math.PI / 2), col, y);
    add(new THREE.IcosahedronGeometry(0.024, 1), 0xffffff, 0.266);
  }),
  bobble: hat((add) => {
    dome(add, 0xc8323c, 0.03, 0.116);
    const cuff = add(new THREE.TorusGeometry(0.108, 0.019, 10, 32).rotateX(Math.PI / 2), 0xf6f1e6, 0.042);
    cuff.scale.set(0.97 * NARROW, 1, 1.05);
    add(new THREE.IcosahedronGeometry(0.038, 2), 0xf6f1e6, 0.158);
  }),
  topper: straight(0x1b1b22, 0xa3142a, 0.17, 1.06),
  propeller: hat((add) => {
    // A dome in four quarters.
    [0xe23b3b, 0xf2b81f, 0x2f7fd6, 0x2bb673].forEach((col, i) => {
      const q = add(new THREE.SphereGeometry(0.112, 10, 14, (i * Math.PI) / 2, Math.PI / 2, 0, Math.PI / 2), col, 0.036);
      q.scale.set(0.98 * NARROW, 0.95, 1.04);
    });
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8), 0x3f444b, 0.16);
    for (const s of [-1, 1]) {
      const blade = add(new THREE.SphereGeometry(0.04, 14, 8), 0xffd23f, 0.18);
      blade.position.x = s * 0.04;
      blade.scale.set(1, 0.1, 0.36);
      blade.rotation.x = s * 0.4;
    }
    add(new THREE.SphereGeometry(0.009, 10, 8), 0xe23b3b, 0.182);
  }),
  halo: hat((add) => {
    const ring = add(new THREE.TorusGeometry(0.085, 0.011, 12, 40).rotateX(Math.PI / 2), 0xffe27a, 0.185);
    ring.rotation.x = 0.16;
  }),
  stetson: brimmed(0xf6f1e4, 0x8a5a30),
  boater: straight(0xeed9a0, 0x22409a, 0.066),
  viking: hat((add) => {
    dome(add, 0x9aa3ae, 0.034, 0.115);
    const rim = add(new THREE.TorusGeometry(0.111, 0.011, 8, 32).rotateX(Math.PI / 2), 0xc79a3c, 0.04);
    rim.scale.set(0.97 * NARROW, 1, 1.05);
    const ridge = add(new THREE.TorusGeometry(0.113, 0.008, 8, 24, Math.PI).rotateY(Math.PI / 2), 0xc79a3c, 0.036);
    ridge.scale.set(1, 0.95, 1.04);
    for (const s of [-1, 1]) {
      // Each horn curves out and up, thinner as it goes.
      const at = (t: number) => new THREE.Vector3(s * (0.096 + 0.075 * Math.sin(t * 1.5)), 0.02 + 0.12 * t * t, 0);
      for (let i = 0; i < 9; i++) {
        const p = at(i / 8);
        const bit = add(new THREE.SphereGeometry(0.024 * (1 - i / 9.5), 12, 8), 0xf1e6cc, 0.058 + p.y);
        bit.position.x = p.x;
      }
    }
  }),
  cone: hat((add) => {
    const base = add(new THREE.BoxGeometry(0.24, 0.014, 0.24), 0xe85a1c, 0.066);
    base.rotation.y = 0.12;
    add(new THREE.CylinderGeometry(0.02, 0.09, 0.25, 28), 0xf26a21, 0.196);
    add(new THREE.CylinderGeometry(0.0515, 0.0685, 0.056, 28, 1, true), 0xffffff, 0.177);
    add(new THREE.CylinderGeometry(0.0265, 0.036, 0.03, 28, 1, true), 0xffffff, 0.27);
  }),
  laurel: hat((add) => {
    // Gold leaves round from the back, with a gap at the front.
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const a = s * (0.32 + i * 0.31);
        for (const up of [0, 1]) {
          const leaf = add(new THREE.SphereGeometry(0.024, 10, 6), up ? 0xf4c430 : 0xd9a520, 0.055 + up * 0.016);
          leaf.position.x = Math.sin(a) * 0.112 * NARROW;
          leaf.position.z -= Math.cos(a) * 0.116;
          leaf.scale.set(1, 0.42, 0.24);
          leaf.rotation.set(0, -a, s * (up ? 0.75 : 0.2), 'YXZ');
        }
      }
  }),
};

/** Ones that sit clear of the hair, so it needn't lie flat. */
const HAIR_FREE: readonly HatId[] = ['halo', 'laurel', 'visor'];

const SPECS: Record<SpecsId, Pick<Look, 'glasses' | 'lenses'> & { aviators?: boolean }> = {
  shades: { glasses: 0x15161a, lenses: 0x101318 },
  aviators: { glasses: 0xd8b24a, lenses: 0x5a4a22, aviators: true },
  rose: { glasses: 0xd94f7d, lenses: 0xff9dbd },
};

/** A stand-up collar, red inside: the top of a cape. */
const cape: Look['accessory'] = (g, mat) => {
  // Round the back of the neck and open at the front (−z; a cylinder's angle starts from +z).
  const collar = new THREE.CylinderGeometry(0.15, 0.085, 0.12, 32, 1, true, -1.9, 3.8);
  for (const [geo, color] of [[collar, 0x17151c], [insideOut(collar), 0xa3142a]] as const) {
    const m = new THREE.Mesh(geo, mat(color));
    m.position.set(0, 1.485, 0.01);
    g.add(m);
  }
};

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
  plusfours: {
    look: { fabric: PLUSFOURS, shirt: 0xf3efe6, legs: { kind: 'shorts', color: 0x8a6d47 }, shoes: 0x4a2a18 },
    hat: flatCap,
  },
  vampire: {
    look: { fabric: VAMPIRE, shirt: 0x17151c, longSleeves: true, legs: { kind: 'trousers', color: 0x17151c }, shoes: 0x0d0c10, accessory: cape },
  },
  pirate: {
    look: { fabric: PIRATE, shirt: 0x22315a, longSleeves: true, legs: { kind: 'trousers', color: 0x5b3a24 }, shoes: 0x1d1510 },
    hat: tricorn,
  },
  magician: {
    look: { fabric: MAGICIAN, shirt: 0x4b2a7b, longSleeves: true, legs: { kind: 'trousers', color: 0x17131f }, shoes: 0x0f0d14 },
    hat: HATS.topper,
  },
  astronaut: {
    look: { fabric: ASTRONAUT, shirt: 0xeef1f5, longSleeves: true, legs: { kind: 'trousers', color: 0xe4e8ee }, shoes: 0x8a94a3 },
    hat: spaceHelmet,
  },
  bellhop: {
    look: { fabric: BELLHOP, shirt: 0xb4342a, longSleeves: true, legs: { kind: 'trousers', color: 0x2a2d48 }, shoes: 0x15161a },
    hat: pillbox,
  },
};

/** A look with an outfit, a hat and glasses put on over it (face, hair, build and anything held stay as they are). */
export function dressUp(look: Look, id?: OutfitId, hatId?: HatId, specsId?: SpecsId): Look {
  const outfit = id && OUTFITS[id];
  const worn: Look = outfit ? { ...look, sleeves: undefined, accessory: undefined, ...outfit.look } : { ...look };
  // (Anything that isn't one is left out: it may have come from somebody else's phone.)
  const specs = specsId && SPECS[specsId];
  if (specs) {
    worn.glasses = specs.glasses;
    worn.lenses = specs.lenses;
    worn.face = { ...worn.face, aviators: specs.aviators };
  }
  const own = hatId && hatId !== 'bare' ? HATS[hatId] : undefined;
  const on = own ?? (hatId === 'bare' ? undefined : outfit?.hat);
  if (on || hatId === 'bare') worn.cap = undefined;
  if (on) {
    if (hatId && own && HAIR_FREE.includes(hatId)) {
      const hair = look.hairPieces;
      worn.hairPieces = (g, mat) => {
        hair?.(g, mat);
        on(g, mat);
      };
    } else {
      // Hair lies flat under a hat (a ponytail still hangs down behind).
      worn.hairStyle = { thickness: 0.004, top: 0, ponytail: look.hairStyle?.ponytail };
      worn.hairPieces = on;
    }
  }
  return worn;
}
