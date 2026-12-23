// The family, in oils. Each portrait is painted the way a painter would: an
// underpainting with the light coming from the upper left, then that's gone over
// with thousands of brush strokes (broad ones for the dark, small ones for the
// face), and then it's had a hundred and fifty years of varnish and candle smoke.
type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];

export interface Sitter {
  coat: string;
  skin: string;
  hair: string;
  extra: "beard" | "bun" | "hat" | "ruff" | "bald" | "plain";
  back: string;
  /** What they're holding, if you can see that far down. */
  hold?: "cane" | "book" | "skull" | "lily" | "candle" | "cat";
}

const rgb = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const css = (c: RGB, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, Math.round(v)))).join(",")},${a})`;
const mix = (a: RGB, b: RGB, k: number) => a.map((v, i) => v + (b[i] - v) * k) as RGB;
const UMBER: RGB = [24, 14, 12];
const CREAM: RGB = [255, 236, 196];
const dark = (c: RGB, k: number) => mix(c, UMBER, k);
const lit = (c: RGB, k: number) => mix(c, CREAM, k);

/** Where the eyes are, as parts of the painting's width: down from its top, and out from its middle. */
export const EYES = { y: 0.53, x: 0.112 };

function rng(seed: number) {
  let s = seed * 7919 + 13;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** A soft-edged blot. */
function blot(ctx: Ctx, x: number, y: number, rx: number, ry: number, c: RGB, a: number, hard = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, hard, 0, 0, 1);
  g.addColorStop(0, css(c, a));
  g.addColorStop(1, css(c, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function shape(ctx: Ctx, fill: string | CanvasGradient, draw: () => void) {
  ctx.beginPath();
  draw();
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function line(ctx: Ctx, c: string, w: number, pts: number[]) {
  ctx.strokeStyle = c;
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  if (pts.length === 6) ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
}

/** The underpainting: everything in its place, and smooth. (u: the painting's width.) */
function underpaint(ctx: Ctx, u: number, H: number, s: Sitter, r: () => number, eyes: boolean) {
  const [coat, skin, hair, back] = [rgb(s.coat), rgb(s.skin), rgb(s.hair), rgb(s.back)];
  const lady = s.extra === "bun" || s.extra === "ruff";
  const cx = u / 2;
  const ey = EYES.y * u;
  const fw = 0.215 * u;
  const chin = ey + 0.262 * u;
  const crown = ey - 0.27 * u;
  // The dark behind, warmer where the light falls on it, and a curtain down one side.
  ctx.fillStyle = css(dark(back, 0.55));
  ctx.fillRect(0, 0, u, H);
  blot(ctx, u * 0.2, ey + 0.05 * u, u * 0.62, u * 0.7, lit(back, 0.22), 0.75);
  blot(ctx, u * 0.95, H * 0.5, u * 0.4, H * 0.6, UMBER, 0.6);
  for (let i = 0; i < 6; i++) {
    const x = u * (0.79 + i * 0.045);
    const g = ctx.createLinearGradient(x, 0, x + u * 0.05, 0);
    const c = mix(rgb("#5a1f24"), back, 0.25);
    g.addColorStop(0, css(lit(c, 0.12), 0.8));
    g.addColorStop(0.5, css(dark(c, 0.35), 0.8));
    g.addColorStop(1, css(dark(c, 0.75), 0.8));
    shape(ctx, g, () => {
      ctx.moveTo(x, 0);
      ctx.quadraticCurveTo(x - u * 0.05, H * 0.3, x + u * 0.05 * Math.sin(i), H);
      ctx.lineTo(x + u * 0.07, H);
      ctx.lineTo(x + u * 0.06, 0);
    });
  }
  // Long hair, behind.
  if (s.extra === "ruff" || s.extra === "plain") blot(ctx, cx, ey + 0.08 * u, fw * 1.55, 0.42 * u, dark(hair, 0.45), 1, 0.7);
  // The coat, lit from the left.
  const sh = chin + 0.17 * u;
  const g = ctx.createLinearGradient(0, sh, u, sh + 0.35 * u);
  g.addColorStop(0, css(lit(coat, 0.2)));
  g.addColorStop(0.35, css(coat));
  g.addColorStop(0.75, css(dark(coat, 0.55)));
  g.addColorStop(1, css(dark(coat, 0.8)));
  shape(ctx, g, () => {
    ctx.moveTo(cx - 0.1 * u, chin - 0.02 * u);
    ctx.quadraticCurveTo(cx - 0.17 * u, sh - 0.05 * u, cx - 0.36 * u, sh + 0.03 * u);
    ctx.quadraticCurveTo(cx - 0.47 * u, sh + 0.1 * u, cx - 0.47 * u, sh + 0.42 * u);
    ctx.lineTo(cx - (lady ? 0.4 : 0.44) * u, sh + 0.75 * u);
    ctx.lineTo(lady ? -0.1 * u : 0.06 * u, H);
    ctx.lineTo(lady ? 1.1 * u : 0.94 * u, H);
    ctx.lineTo(cx + (lady ? 0.4 : 0.44) * u, sh + 0.75 * u);
    ctx.lineTo(cx + 0.47 * u, sh + 0.42 * u);
    ctx.quadraticCurveTo(cx + 0.47 * u, sh + 0.1 * u, cx + 0.36 * u, sh + 0.03 * u);
    ctx.quadraticCurveTo(cx + 0.17 * u, sh - 0.05 * u, cx + 0.1 * u, chin - 0.02 * u);
  });
  // Where the sleeves crease and the skirts hang.
  for (const [x1, y1, x2, y2, x3, y3] of [
    [-0.33, 0.2, -0.27, 0.4, -0.31, 0.66],
    [0.32, 0.18, 0.25, 0.4, 0.3, 0.68],
    [-0.42, 0.34, -0.36, 0.42, -0.31, 0.44],
    [-0.43, 0.5, -0.38, 0.55, -0.32, 0.56],
    [0.42, 0.36, 0.37, 0.43, 0.31, 0.45],
  ])
    line(ctx, css(dark(coat, 0.75), 0.75), u * 0.018, [cx + x1 * u, sh + y1 * u, cx + x2 * u, sh + y2 * u, cx + x3 * u, sh + y3 * u]);
  for (let i = 0; i < 9; i++) {
    const x = cx + (i - 4) * 0.095 * u;
    line(ctx, i % 2 ? css(lit(coat, 0.16), 0.4) : css(dark(coat, 0.8), 0.6), u * 0.024, [x * 0.55 + cx * 0.45, sh + 0.85 * u, x, sh + 1.1 * u, x + (x - cx) * 0.4, H]);
  }
  line(ctx, css(lit(coat, 0.45), 0.55), u * 0.016, [cx - 0.37 * u, sh + 0.05 * u, cx - 0.46 * u, sh + 0.1 * u, cx - 0.455 * u, sh + 0.36 * u]);
  // The neck, in the shadow of the chin.
  shape(ctx, css(dark(skin, 0.42)), () => ctx.rect(cx - 0.085 * u, chin - 0.09 * u, 0.17 * u, 0.17 * u));
  const LINEN: RGB = [226, 215, 190];
  if (s.extra === "ruff") {
    // A ruff: pleats all the way round.
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * Math.PI * 2;
        const [ex, eyy] = [Math.cos(a) * (0.27 - ring * 0.07) * u, Math.sin(a) * (0.085 - ring * 0.025) * u];
        const shade = Math.cos(a - 2.6) * 0.5 + 0.5;
        blot(ctx, cx + ex, chin + 0.055 * u + eyy, 0.04 * u, 0.045 * u, mix(dark(LINEN, 0.55), LINEN, shade), 1, 0.55);
      }
  } else if (lady) {
    shape(ctx, css(dark(skin, 0.12)), () => {
      ctx.moveTo(cx - 0.1 * u, chin + 0.02 * u);
      ctx.quadraticCurveTo(cx - 0.18 * u, sh, cx - 0.24 * u, sh + 0.03 * u);
      ctx.quadraticCurveTo(cx, sh + 0.24 * u, cx + 0.24 * u, sh + 0.03 * u);
      ctx.quadraticCurveTo(cx + 0.18 * u, sh, cx + 0.1 * u, chin + 0.02 * u);
    });
    blot(ctx, cx + 0.13 * u, sh, 0.16 * u, 0.13 * u, dark(skin, 0.7), 0.7);
    for (let i = 0; i <= 14; i++) {
      const k = i / 14;
      blot(ctx, cx + (k - 0.5) * 0.52 * u, sh + 0.035 * u + Math.sin(k * Math.PI) * 0.105 * u, 0.032 * u, 0.035 * u, k > 0.55 ? dark(LINEN, 0.4) : LINEN, 1, 0.4);
    }
    // Pearls, and a brooch.
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      blot(ctx, cx + (k - 0.5) * 0.21 * u, chin + 0.075 * u + Math.sin(k * Math.PI) * 0.05 * u, 0.013 * u, 0.013 * u, k > 0.6 ? [150, 140, 130] : [240, 232, 214], 1, 0.6);
    }
    blot(ctx, cx, sh + 0.17 * u, 0.034 * u, 0.042 * u, [190, 140, 50], 1, 0.7);
    blot(ctx, cx, sh + 0.17 * u, 0.02 * u, 0.026 * u, [120, 20, 34], 1, 0.7);
  } else {
    // A waistcoat, lapels, and a cravat tied by somebody else.
    shape(ctx, css(dark(mix(coat, [150, 120, 60], 0.45), 0.35)), () => {
      ctx.moveTo(cx - 0.1 * u, chin + 0.05 * u);
      ctx.lineTo(cx - 0.12 * u, sh + 0.72 * u);
      ctx.lineTo(cx + 0.1 * u, sh + 0.72 * u);
      ctx.lineTo(cx + 0.1 * u, chin + 0.05 * u);
    });
    for (let i = 0; i < 5; i++) blot(ctx, cx - 0.004 * u, sh + (0.2 + i * 0.105) * u, 0.014 * u, 0.014 * u, [214, 168, 78], 1, 0.5);
    for (const q of [-1, 1])
      shape(ctx, css(q < 0 ? lit(coat, 0.17) : dark(coat, 0.6)), () => {
        ctx.moveTo(cx + q * 0.09 * u, chin + 0.03 * u);
        ctx.lineTo(cx + q * 0.23 * u, sh + 0.1 * u);
        ctx.lineTo(cx + q * 0.17 * u, sh + 0.17 * u);
        ctx.lineTo(cx + q * 0.21 * u, sh + 0.2 * u);
        ctx.lineTo(cx + q * 0.07 * u, sh + 0.6 * u);
      });
    shape(ctx, css(LINEN), () => {
      ctx.moveTo(cx - 0.1 * u, chin - 0.005 * u);
      ctx.lineTo(cx - 0.07 * u, sh + 0.05 * u);
      ctx.lineTo(cx + 0.01 * u, sh + 0.17 * u);
      ctx.lineTo(cx + 0.075 * u, sh + 0.04 * u);
      ctx.lineTo(cx + 0.1 * u, chin - 0.005 * u);
    });
    blot(ctx, cx + 0.07 * u, chin + 0.09 * u, 0.09 * u, 0.13 * u, dark(LINEN, 0.75), 0.75);
    for (const x of [-0.05, -0.02, 0.015]) line(ctx, css(dark(LINEN, 0.45), 0.7), u * 0.008, [cx + x * u, chin + 0.03 * u, cx + x * 0.8 * u, chin + 0.1 * u, cx + x * 0.3 * u, sh + 0.12 * u]);
  }
  // The hands, and what's in them.
  const hy = sh + 0.7 * u;
  if (H > hy + 0.15 * u) {
    const hand = (x: number, y: number, c: RGB, q: number) => {
      blot(ctx, x, y, 0.075 * u, 0.052 * u, c, 1, 0.8);
      blot(ctx, x + q * 0.01 * u, y + 0.04 * u, 0.07 * u, 0.02 * u, dark(c, 0.6), 0.7);
      for (let i = 3; i >= 0; i--) {
        const f = [x + q * 0.035 * u, y + (i - 1.5) * 0.021 * u, x + q * 0.08 * u, y + (i - 1.8) * 0.021 * u, x + q * (0.108 - Math.abs(i - 1.3) * 0.008) * u, y + (i * 0.021 + 0.004) * u];
        line(ctx, css(dark(c, 0.62)), u * 0.028, f);
        line(ctx, css(i < 2 ? lit(c, 0.18) : c), u * 0.02, f);
      }
      line(ctx, css(lit(c, 0.1)), u * 0.026, [x + q * 0.0 * u, y - 0.03 * u, x + q * 0.045 * u, y - 0.055 * u, x + q * 0.08 * u, y - 0.045 * u]);
      for (let i = 0; i < 7; i++) blot(ctx, x - q * (0.08 + (i % 2) * 0.012) * u, y + (i - 3) * 0.02 * u, 0.026 * u, 0.02 * u, i > 4 ? dark(LINEN, 0.4) : LINEN, 1, 0.5);
    };
    const [L, R] = [dark(skin, 0.06), dark(skin, 0.34)];
    // Forearms, in their sleeves.
    for (const q of [-1, 1]) {
      const c = q < 0 ? lit(coat, 0.1) : dark(coat, 0.45);
      const el = [cx + q * 0.4 * u, sh + 0.62 * u, cx + q * 0.36 * u, hy + 0.09 * u, cx + q * 0.23 * u, hy + 0.04 * u];
      line(ctx, css(dark(c, 0.6)), u * 0.165, el.map((v, i) => (i % 2 ? v + 0.02 * u : v)));
      line(ctx, css(c), u * 0.14, el);
      line(ctx, css(lit(c, 0.25), 0.7), u * 0.03, el.map((v, i) => (i % 2 ? v - 0.045 * u : v)));
      for (const k of [0.3, 0.34, 0.37]) line(ctx, css(dark(c, 0.7), 0.7), u * 0.01, [cx + q * k * u, hy - 0.02 * u, cx + q * (k - 0.02) * u, hy + 0.05 * u, cx + q * (k + 0.01) * u, hy + 0.1 * u]);
    }
    if (s.hold === "cane") line(ctx, css([44, 26, 18]), u * 0.03, [cx + 0.02 * u, hy, cx + 0.05 * u, H]);
    if (s.hold === "book") {
      shape(ctx, css([92, 30, 32]), () => ctx.rect(cx - 0.12 * u, hy - 0.13 * u, 0.25 * u, 0.2 * u));
      shape(ctx, css([214, 196, 150]), () => ctx.rect(cx - 0.12 * u, hy + 0.05 * u, 0.25 * u, 0.025 * u));
      line(ctx, css([200, 154, 70]), u * 0.008, [cx - 0.09 * u, hy - 0.1 * u, cx + 0.1 * u, hy - 0.1 * u, cx + 0.1 * u, hy + 0.03 * u, cx - 0.09 * u, hy + 0.03 * u, cx - 0.09 * u, hy - 0.1 * u]);
    }
    hand(cx - 0.13 * u, hy + 0.03 * u, L, 1);
    hand(cx + 0.14 * u, hy + 0.05 * u, R, -1);
    if (s.hold === "cane") {
      blot(ctx, cx + 0.015 * u, hy - 0.045 * u, 0.05 * u, 0.045 * u, [150, 104, 40], 1, 0.7);
      blot(ctx, cx, hy - 0.06 * u, 0.02 * u, 0.016 * u, [255, 226, 150], 1);
    }
    if (s.hold === "skull") {
      const B: RGB = [216, 202, 160];
      blot(ctx, cx, hy - 0.08 * u, 0.115 * u, 0.115 * u, dark(B, 0.35), 1, 0.85);
      blot(ctx, cx - 0.035 * u, hy - 0.11 * u, 0.08 * u, 0.075 * u, lit(B, 0.3), 0.9);
      shape(ctx, css(dark(B, 0.25)), () => ctx.rect(cx - 0.055 * u, hy - 0.01 * u, 0.1 * u, 0.05 * u));
      for (const q of [-1, 1]) blot(ctx, cx + q * 0.042 * u, hy - 0.06 * u, 0.031 * u, 0.034 * u, UMBER, 1, 0.7);
      blot(ctx, cx, hy - 0.022 * u, 0.012 * u, 0.02 * u, UMBER, 1, 0.5);
      for (let i = 0; i < 5; i++) line(ctx, css(UMBER, 0.7), u * 0.005, [cx + (i - 2) * 0.018 * u - 0.004 * u, hy + 0.008 * u, cx + (i - 2) * 0.018 * u - 0.004 * u, hy + 0.035 * u]);
    }
    if (s.hold === "lily") {
      line(ctx, css([58, 84, 48]), u * 0.014, [cx, hy + 0.1 * u, cx - 0.03 * u, hy - 0.1 * u, cx - 0.1 * u, hy - 0.24 * u]);
      for (let i = 0; i < 5; i++) {
        const a = -1.9 + (i - 2) * 0.55;
        line(ctx, css(i < 3 ? [238, 230, 210] : [176, 164, 148]), u * 0.034, [cx - 0.1 * u, hy - 0.23 * u, cx - 0.1 * u + Math.cos(a) * 0.09 * u, hy - 0.23 * u + Math.sin(a) * 0.09 * u]);
      }
      blot(ctx, cx - 0.105 * u, hy - 0.27 * u, 0.016 * u, 0.026 * u, [214, 150, 40], 1, 0.4);
    }
    if (s.hold === "candle") {
      shape(ctx, css([230, 214, 172]), () => ctx.rect(cx - 0.022 * u, hy - 0.2 * u, 0.044 * u, 0.2 * u));
      blot(ctx, cx, hy - 0.25 * u, 0.2 * u, 0.22 * u, [255, 170, 70], 0.55);
      blot(ctx, cx, hy - 0.245 * u, 0.022 * u, 0.05 * u, [255, 236, 170], 1, 0.5);
      blot(ctx, cx, hy + 0.01 * u, 0.075 * u, 0.02 * u, [186, 134, 56], 1, 0.6);
    }
    if (s.hold === "cat") {
      const K: RGB = [30, 26, 34];
      blot(ctx, cx + 0.02 * u, hy - 0.02 * u, 0.2 * u, 0.12 * u, K, 1, 0.85);
      blot(ctx, cx - 0.1 * u, hy - 0.11 * u, 0.085 * u, 0.078 * u, lit(K, 0.08), 1, 0.85);
      for (const q of [-1, 1]) {
        shape(ctx, css(K), () => {
          ctx.moveTo(cx - 0.1 * u + q * 0.02 * u, hy - 0.17 * u);
          ctx.lineTo(cx - 0.1 * u + q * 0.07 * u, hy - 0.225 * u);
          ctx.lineTo(cx - 0.1 * u + q * 0.08 * u, hy - 0.13 * u);
        });
        blot(ctx, cx - 0.1 * u + q * 0.034 * u, hy - 0.115 * u, 0.018 * u, 0.014 * u, [226, 200, 70], 1, 0.6);
        blot(ctx, cx - 0.1 * u + q * 0.034 * u, hy - 0.115 * u, 0.005 * u, 0.013 * u, UMBER, 1, 0.5);
      }
      hand(cx + 0.1 * u, hy + 0.03 * u, R, -1);
    }
  }
  // The head. Hair first, then the face over it.
  if (s.extra !== "bald") blot(ctx, cx + 0.005 * u, ey - 0.07 * u, fw * 1.24, 0.25 * u, dark(hair, 0.3), 1, 0.86);
  if (s.extra === "bun") blot(ctx, cx + 0.02 * u, crown - 0.02 * u, 0.115 * u, 0.1 * u, dark(hair, 0.25), 1, 0.8);
  for (const q of [-1, 1]) blot(ctx, cx + q * fw * 0.98, ey + 0.045 * u, 0.034 * u, 0.062 * u, dark(skin, q < 0 ? 0.18 : 0.6), 1, 0.7);
  const face = () => {
    ctx.moveTo(cx, crown + 0.04 * u);
    ctx.bezierCurveTo(cx + fw * 0.8, crown + 0.03 * u, cx + fw * 1.08, ey - 0.09 * u, cx + fw * 0.97, ey + 0.05 * u);
    ctx.bezierCurveTo(cx + fw * 0.93, ey + 0.17 * u, cx + fw * 0.5, chin, cx, chin);
    ctx.bezierCurveTo(cx - fw * 0.5, chin, cx - fw * 0.93, ey + 0.17 * u, cx - fw * 0.97, ey + 0.05 * u);
    ctx.bezierCurveTo(cx - fw * 1.08, ey - 0.09 * u, cx - fw * 0.8, crown + 0.03 * u, cx, crown + 0.04 * u);
  };
  shape(ctx, css(skin), face);
  ctx.save();
  ctx.beginPath();
  face();
  ctx.clip();
  // Light on the brow and the near cheek; the far side goes into the dark.
  blot(ctx, cx - fw * 0.42, ey - 0.12 * u, fw * 0.85, 0.16 * u, lit(skin, 0.55), 0.85);
  blot(ctx, cx - fw * 0.5, ey + 0.1 * u, fw * 0.5, 0.09 * u, lit(skin, 0.4), 0.7);
  blot(ctx, cx + fw * 1.12, ey + 0.02 * u, fw * 0.95, 0.36 * u, dark(skin, 0.82), 0.95);
  blot(ctx, cx + fw * 0.25, chin + 0.02 * u, fw * 1.1, 0.1 * u, dark(skin, 0.75), 0.75);
  for (const q of [-1, 1]) blot(ctx, cx + q * fw * 0.55, ey + 0.1 * u, fw * 0.36, 0.05 * u, [176, 74, 56], q < 0 ? 0.32 : 0.22);
  // Eye sockets, bags, and hollow cheeks.
  for (const q of [-1, 1]) {
    const x = cx + q * EYES.x * u;
    blot(ctx, x, ey - 0.01 * u, 0.082 * u, 0.056 * u, dark(skin, 0.72), 0.85);
    blot(ctx, x, ey + 0.052 * u, 0.058 * u, 0.02 * u, dark(skin, 0.55), 0.6);
    line(ctx, css(lit(skin, 0.2), q < 0 ? 0.55 : 0.2), u * 0.008, [x - 0.045 * u, ey + 0.066 * u, x, ey + 0.08 * u, x + 0.045 * u, ey + 0.066 * u]);
    line(ctx, css(dark(skin, 0.55), 0.55), u * 0.008, [cx + q * 0.055 * u, ey + 0.105 * u, cx + q * 0.1 * u, ey + 0.13 * u, cx + q * 0.105 * u, ey + 0.185 * u]);
  }
  // The nose: a lit ridge, a dark side, and nostrils.
  shape(ctx, css(dark(skin, 0.5), 0.6), () => {
    ctx.moveTo(cx + 0.012 * u, ey - 0.03 * u);
    ctx.quadraticCurveTo(cx + 0.028 * u, ey + 0.06 * u, cx + 0.054 * u, ey + 0.112 * u);
    ctx.quadraticCurveTo(cx + 0.03 * u, ey + 0.135 * u, cx, ey + 0.126 * u);
  });
  line(ctx, css(lit(skin, 0.6), 0.8), u * 0.02, [cx - 0.008 * u, ey - 0.03 * u, cx - 0.016 * u, ey + 0.04 * u, cx - 0.008 * u, ey + 0.09 * u]);
  blot(ctx, cx - 0.006 * u, ey + 0.1 * u, 0.026 * u, 0.02 * u, lit(skin, 0.75), 0.9);
  for (const q of [-1, 1]) blot(ctx, cx + q * 0.024 * u, ey + 0.124 * u, 0.014 * u, 0.009 * u, UMBER, 0.95, 0.3);
  // A mouth that's never once turned up.
  const my = ey + 0.178 * u;
  blot(ctx, cx, my + 0.014 * u, 0.062 * u, 0.018 * u, [150, 66, 58], 0.85, 0.3);
  blot(ctx, cx - 0.01 * u, my + 0.016 * u, 0.03 * u, 0.007 * u, [226, 150, 130], 0.7);
  line(ctx, css([66, 22, 22]), u * 0.009, [cx - 0.066 * u, my + 0.012 * u, cx, my - 0.012 * u, cx + 0.066 * u, my + 0.014 * u]);
  blot(ctx, cx, my + 0.04 * u, 0.05 * u, 0.012 * u, dark(skin, 0.6), 0.6);
  ctx.restore();
  if (s.extra === "bald") {
    blot(ctx, cx - 0.07 * u, crown + 0.1 * u, 0.07 * u, 0.035 * u, [255, 246, 220], 0.7);
    for (const q of [-1, 1]) for (let i = 0; i < 16; i++) line(ctx, css(i % 3 ? hair : dark(hair, 0.5)), u * 0.012, [cx + q * fw * (0.95 + r() * 0.12), ey - (0.08 - r() * 0.1) * u, cx + q * fw * (1.12 + r() * 0.12), ey + (r() * 0.07) * u, cx + q * fw * (1.06 + r() * 0.2), ey + (0.1 + r() * 0.05) * u]);
  } else {
    // Hair, combed back from a parting, a strand at a time.
    for (let i = 0; i < 90; i++) {
      const k = i / 89;
      const a = Math.PI * (1.02 + k * 0.96);
      const ex = Math.cos(a);
      const c = k < 0.45 ? lit(hair, 0.28 * r()) : dark(hair, 0.2 + 0.5 * r());
      const y0 = ey - 0.17 * u - Math.sin(k * Math.PI) * 0.045 * u;
      line(ctx, css(c, 0.9), u * 0.014, [cx - 0.05 * u + ex * fw * 0.72, y0 + r() * 0.012 * u, cx + ex * fw * 1.0, crown + 0.05 * u - Math.sin(k * Math.PI) * 0.045 * u, cx + ex * fw * 1.16, ey - 0.05 * u + r() * 0.12 * u - Math.sin(k * Math.PI) * 0.16 * u]);
    }
    if (s.extra === "bun") for (let i = 0; i < 26; i++) {
      const a = r() * 6.28;
      line(ctx, css(Math.cos(a - 2.4) > 0 ? lit(hair, 0.25) : dark(hair, 0.5), 0.9), u * 0.011, [cx + 0.02 * u + Math.cos(a) * 0.09 * u, crown - 0.02 * u + Math.sin(a) * 0.075 * u, cx + 0.02 * u + Math.cos(a + 0.6) * 0.1 * u, crown - 0.02 * u + Math.sin(a + 0.6) * 0.085 * u, cx + 0.02 * u + Math.cos(a + 1.3) * 0.05 * u, crown - 0.02 * u + Math.sin(a + 1.3) * 0.04 * u]);
    }
    if (s.extra === "ruff" || s.extra === "plain") for (let i = 0; i < 70; i++) {
      const q = i % 2 ? 1 : -1;
      const w = fw * (0.98 + r() * 0.42);
      line(ctx, css(q < 0 ? lit(hair, r() * 0.25) : dark(hair, 0.3 + r() * 0.45), 0.9), u * 0.013, [cx + q * fw * (0.85 + r() * 0.2), ey - (0.13 - r() * 0.1) * u, cx + q * w * 1.12, ey + 0.1 * u, cx + q * w * (0.95 + r() * 0.15), ey + (0.2 + r() * 0.13) * u]);
    }
  }
  if (s.extra === "beard") {
    for (let i = 0; i < 230; i++) {
      const k = r() * 2 - 1;
      const y = r();
      const x = cx + k * fw * (0.95 - y * 0.35);
      if (Math.abs(k) < 0.3 && y < 0.26) continue;
      const y0 = ey + (0.11 + y * 0.14) * u + (1 - Math.abs(k)) * 0.05 * u;
      line(ctx, css(k < 0.15 ? mix(hair, CREAM, r() * 0.35) : dark(hair, 0.15 + r() * 0.5), 0.92), u * 0.013, [x, y0, x * 0.94 + cx * 0.06, y0 + 0.06 * u, x * 0.8 + cx * 0.2 + r() * 0.02 * u, y0 + (0.1 + r() * 0.05) * u]);
    }
    for (const q of [-1, 1]) for (let i = 0; i < 16; i++) line(ctx, css(q < 0 ? lit(hair, 0.2 * r()) : dark(hair, 0.35)), u * 0.013, [cx + q * 0.008 * u, my - (0.032 - i * 0.0012) * u, cx + q * 0.05 * u, my - 0.02 * u, cx + q * (0.09 + r() * 0.02) * u, my + (0.01 + r() * 0.03) * u]);
  }
  if (s.extra === "hat") {
    const K: RGB = [30, 25, 34];
    const by = ey - 0.155 * u;
    const top = Math.max(0.03 * u, by - 0.36 * u);
    const hg = ctx.createLinearGradient(cx - 0.2 * u, 0, cx + 0.2 * u, 0);
    hg.addColorStop(0, css(dark(K, 0.3)));
    hg.addColorStop(0.25, css([88, 80, 96]));
    hg.addColorStop(0.45, css(K));
    hg.addColorStop(1, css(UMBER));
    shape(ctx, hg, () => {
      ctx.moveTo(cx - 0.185 * u, by);
      ctx.lineTo(cx - 0.205 * u, top);
      ctx.lineTo(cx + 0.205 * u, top);
      ctx.lineTo(cx + 0.185 * u, by);
    });
    shape(ctx, css([92, 34, 40]), () => ctx.rect(cx - 0.188 * u, by - 0.06 * u, 0.376 * u, 0.05 * u));
    line(ctx, css([52, 46, 58]), u * 0.036, [cx - 0.3 * u, by - 0.02 * u, cx, by + 0.03 * u, cx + 0.3 * u, by - 0.02 * u]);
    blot(ctx, cx, by + 0.045 * u, fw, 0.04 * u, UMBER, 0.7);
  }
  // Brows.
  const brow = s.extra === "bald" ? rgb("#6b6470") : hair;
  for (const q of [-1, 1])
    for (let i = 0; i < 14; i++) {
      const k = i / 13;
      line(ctx, css(q < 0 ? dark(brow, r() * 0.3) : dark(brow, 0.3 + r() * 0.3)), u * 0.011, [cx + q * (0.045 + k * 0.115) * u, ey - (0.052 + k * 0.03 - Math.max(0, k - 0.75) * 0.09) * u, cx + q * (0.07 + k * 0.115) * u, ey - (0.066 + k * 0.028 - Math.max(0, k - 0.7) * 0.1) * u]);
    }
  if (eyes) for (const q of [-1, 1]) paintEye(ctx, cx + q * EYES.x * u, ey, u, q < 0 ? 0 : 0.25);
}

function paintEye(ctx: Ctx, x: number, y: number, u: number, shade: number) {
  const W: RGB = dark([226, 214, 184], shade);
  shape(ctx, css(W), () => ctx.ellipse(x, y, 0.047 * u, 0.026 * u, 0, 0, Math.PI * 2));
  blot(ctx, x + 0.006 * u, y - 0.002 * u, 0.026 * u, 0.026 * u, [74, 52, 34], 1, 0.75);
  blot(ctx, x + 0.006 * u, y - 0.002 * u, 0.013 * u, 0.013 * u, [12, 8, 10], 1, 0.7);
  blot(ctx, x - 0.004 * u, y - 0.012 * u, 0.007 * u, 0.007 * u, [255, 250, 235], 1, 0.3);
}

/** The lids, over whatever the eyes are doing. */
function lids(ctx: Ctx, u: number, skin: RGB) {
  for (const q of [-1, 1]) {
    const [x, y] = [u / 2 + q * EYES.x * u, EYES.y * u];
    line(ctx, css(dark(skin, 0.35)), u * 0.014, [x - 0.054 * u, y - 0.006 * u, x, y - 0.052 * u, x + 0.054 * u, y - 0.006 * u]);
    line(ctx, css([40, 22, 18]), u * 0.008, [x - 0.052 * u, y + 0.002 * u, x, y - 0.044 * u, x + 0.052 * u, y + 0.002 * u]);
    line(ctx, css(dark(skin, 0.5)), u * 0.006, [x - 0.047 * u, y + 0.008 * u, x, y + 0.042 * u, x + 0.047 * u, y + 0.008 * u]);
  }
}

/**
 * Paint `s` over the whole of a canvas W by H (a good deal taller than it's
 * wide). With `eyes` false the eyes are left blank, to be put in on top.
 */
export function paintOil(ctx: Ctx, W: number, H: number, s: Sitter, seed: number, eyes = true) {
  const r = rng(seed + 1);
  underpaint(ctx, W, H, s, r, eyes);
  const src = ctx.getImageData(0, 0, W, H).data;
  const at = (x: number, y: number) => (Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))) * 4;
  const lum = (x: number, y: number) => {
    const i = at(x, y);
    return src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11;
  };
  const fx = W / 2;
  const fy = (EYES.y + 0.03) * W;
  ctx.lineCap = "round";
  /** Only where things change at least this much. */
  let edge = 0;
  /** n strokes this long and wide, within (rx, ry) of the face, or all over. */
  const strokes = (n: number, long: number, wide: number, a: number, jitter: number, rx = 0, ry = 0, cy = fy) => {
    for (let i = 0; i < n; i++) {
      const x = rx ? fx + (r() + r() - 1) * rx : r() * W;
      const y = rx ? cy + (r() + r() - 1) * ry : r() * H;
      // Along the edges of things, not across them; where there aren't any, however the arm was swinging.
      const d = wide * 0.8 + 1;
      const gx = lum(x + d, y) - lum(x - d, y);
      const gy = lum(x, y + d) - lum(x, y - d);
      const g = Math.hypot(gx, gy);
      if (g < edge) continue;
      const t = g > 5 ? Math.atan2(gx, -gy) + (r() - 0.5) * 0.35 : 0.9 + Math.sin(x * 0.012 + seed) * 0.8 + Math.sin(y * 0.009) * 0.7 + (r() - 0.5) * 0.7;
      const k = at(x, y);
      const j = (r() - 0.5) * jitter;
      const w = (r() - 0.5) * jitter * 0.45;
      const l = (long * (0.55 + r() * 0.8)) / (1 + g * 0.012);
      const [dx, dy] = [Math.cos(t) * l * 0.5, Math.sin(t) * l * 0.5];
      ctx.strokeStyle = `rgba(${Math.round(Math.max(0, Math.min(255, src[k] + j + w)))},${Math.round(Math.max(0, Math.min(255, src[k + 1] + j)))},${Math.round(Math.max(0, Math.min(255, src[k + 2] + j - w)))},${a})`;
      ctx.lineWidth = wide * (0.7 + r() * 0.6);
      ctx.beginPath();
      ctx.moveTo(x - dx, y - dy);
      ctx.quadraticCurveTo(x + dy * 0.18, y - dx * 0.18, x + dx, y + dy);
      ctx.stroke();
      // The ridge the bristles leave.
      if (r() < 0.22) {
        ctx.strokeStyle = r() < 0.6 ? "rgba(255,238,205,0.09)" : "rgba(10,4,6,0.12)";
        ctx.lineWidth = Math.max(0.6, wide * 0.16);
        ctx.beginPath();
        ctx.moveTo(x - dx + dy * 0.12, y - dy - dx * 0.12);
        ctx.lineTo(x + dx + dy * 0.12, y + dy - dx * 0.12);
        ctx.stroke();
      }
    }
  };
  const area = (W * H) / (320 * 670);
  const k = W / 320;
  strokes(Math.round(900 * area), 34 * k, 12 * k, 0.8, 26);
  strokes(Math.round(3000 * area), 17 * k, 5.5 * k, 0.75, 24);
  // Back along every edge with a smaller brush.
  edge = 14;
  strokes(Math.round(26000 * area), 13 * k, 3 * k, 0.85, 14);
  edge = 0;
  strokes(2200, 11 * k, 3.6 * k, 0.75, 18, W * 0.4, W * 0.45);
  strokes(2600, 6.5 * k, 2 * k, 0.8, 13, W * 0.27, W * 0.31);
  const hands = W * 1.62;
  if (H > hands) strokes(2600, 7 * k, 2.2 * k, 0.8, 13, W * 0.34, W * 0.26, hands);
  if (eyes) for (const q of [-1, 1]) paintEye(ctx, W / 2 + q * EYES.x * W, EYES.y * W, W, q < 0 ? 0 : 0.25);
  lids(ctx, W, rgb(s.skin));
  // Varnish gone brown, candle smoke in the corners, and the cracks.
  ctx.fillStyle = "rgba(150,88,20,0.13)";
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W * 0.42, W * 0.6, W * 0.35, W * 0.5, H * 0.5, H * 0.72);
  v.addColorStop(0, "rgba(14,6,4,0)");
  v.addColorStop(1, "rgba(14,6,4,0.45)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // (Cleaned, once, by somebody who was asked not to.)
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255,240,214,0.42)";
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 120 * area; i++) {
    let x = r() * W;
    let y = r() * H;
    let a = r() * 6.28;
    ctx.strokeStyle = r() < 0.75 ? "rgba(12,6,6,0.26)" : "rgba(255,232,190,0.1)";
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let j = 0; j < 7; j++) {
      a += (r() - 0.5) * 1.5;
      ctx.lineTo((x += Math.cos(a) * 7 * k), (y += Math.sin(a) * 7 * k));
    }
    ctx.stroke();
  }
}
