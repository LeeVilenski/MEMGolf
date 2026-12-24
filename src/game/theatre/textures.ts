// The theatre's surfaces, painted on canvases like the rest of the game's (nothing to download).
import { canvasTexture } from "../textures";
import { faceOf } from "../faces";

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Big pale paving slabs. */
export const pavingTexture = () =>
  canvasTexture("theatre:paving", 256, 256, (c) => {
    const rnd = seeded(7);
    c.fillStyle = "#6f7288";
    c.fillRect(0, 0, 256, 256);
    const tones = ["#9a9cb0", "#8f92a8", "#a3a4b6", "#94979f"];
    for (let row = 0; row < 4; row++)
      for (let k = -1; k < 3; k++) {
        c.fillStyle = tones[(row * 3 + k + 5) % 4];
        c.fillRect(k * 112 + (row % 2) * 56 + 2, row * 64 + 2, 108, 60);
      }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(40,40,70,0.12)";
      c.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2);
    }
  });

/** The terrace: honey stone with a darker border line. */
export const terraceTexture = () =>
  canvasTexture("theatre:terrace", 256, 256, (c) => {
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 ? "#dcc7a4" : "#cfb78f";
        c.fillRect(x * 128, y * 128, 128, 128);
        c.strokeStyle = "#a88f68";
        c.lineWidth = 4;
        c.strokeRect(x * 128 + 2, y * 128 + 2, 124, 124);
      }
  });

/** Setts, for the road. */
export const cobblesTexture = () =>
  canvasTexture("theatre:cobbles", 256, 256, (c) => {
    const rnd = seeded(31);
    c.fillStyle = "#26283a";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 9; x++) {
        const k = 62 + rnd() * 22;
        c.fillStyle = `rgb(${k},${k + 3},${k + 24})`;
        c.beginPath();
        c.roundRect(x * 32 - (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 9);
        c.fill();
      }
  });

/** Theatre carpet: crimson, with gold lyres in a lattice. */
export const plushTexture = () =>
  canvasTexture("theatre:plush", 256, 256, (c) => {
    c.fillStyle = "#a81f38";
    c.fillRect(0, 0, 256, 256);
    c.strokeStyle = "#861329";
    c.lineWidth = 16;
    for (const o of [-256, 0, 256]) {
      c.beginPath();
      c.moveTo(o, 0);
      c.lineTo(o + 256, 256);
      c.moveTo(o + 256, 0);
      c.lineTo(o, 256);
      c.stroke();
    }
    const lyre = (x: number, y: number) => {
      c.strokeStyle = "#e2ab4a";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(x - 20, y - 26);
      c.bezierCurveTo(x - 34, y + 6, x - 10, y + 26, x, y + 26);
      c.bezierCurveTo(x + 10, y + 26, x + 34, y + 6, x + 20, y - 26);
      c.stroke();
      c.lineWidth = 3;
      for (const k of [-7, 0, 7]) {
        c.beginPath();
        c.moveTo(x + k, y - 16);
        c.lineTo(x + k, y + 20);
        c.stroke();
      }
      c.fillStyle = "#e2ab4a";
      c.fillRect(x - 22, y - 19, 44, 5);
      c.fillRect(x - 13, y + 27, 26, 6);
    };
    for (const [x, y] of [[128, 0], [128, 256], [0, 128], [256, 128]]) lyre(x, y);
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) {
      c.fillStyle = "#f0c565";
      c.beginPath();
      c.arc(x, y, 9, 0, 7);
      c.fill();
    }
  });

/** Black and cream marble, with veins. */
export const marbleTexture = () =>
  canvasTexture("theatre:marble", 256, 256, (c) => {
    const rnd = seeded(12);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        const pale = (x + y) % 2 === 0;
        c.save();
        c.beginPath();
        c.rect(x * 128, y * 128, 128, 128);
        c.clip();
        c.fillStyle = pale ? "#efe4d2" : "#8d5660";
        c.fillRect(x * 128, y * 128, 128, 128);
        c.strokeStyle = pale ? "rgba(150,120,110,0.35)" : "rgba(255,225,215,0.28)";
        for (let i = 0; i < 6; i++) {
          c.lineWidth = 1 + rnd() * 2;
          c.beginPath();
          let [px, py] = [x * 128 + rnd() * 128, y * 128];
          c.moveTo(px, py);
          for (let k = 0; k < 6; k++) c.lineTo((px += rnd() * 50 - 25), (py += 26));
          c.stroke();
        }
        c.restore();
      }
  });

export const counterTexture = () =>
  canvasTexture("theatre:counter", 256, 128, (c) => {
    const rnd = seeded(5);
    c.fillStyle = "#8a3f22";
    c.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 46; i++) {
      c.strokeStyle = rnd() > 0.5 ? "rgba(60,20,10,0.35)" : "rgba(235,150,90,0.25)";
      c.lineWidth = 1 + rnd() * 2;
      const y = rnd() * 128;
      c.beginPath();
      c.moveTo(0, y);
      c.bezierCurveTo(80, y + rnd() * 14 - 7, 170, y + rnd() * 14 - 7, 256, y);
      c.stroke();
    }
  });

/** Kerbs and skirtings: dark red wood under a gold bead. (One repeat's as high as a wall.) */
export const giltTexture = () =>
  canvasTexture("theatre:gilt", 128, 64, (c) => {
    c.fillStyle = "#6e2321";
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = "#8a332b";
    c.fillRect(8, 24, 112, 30);
    c.fillStyle = "#e6b450";
    c.fillRect(0, 0, 128, 12);
    c.fillStyle = "#fbe08c";
    c.fillRect(0, 2, 128, 4);
    c.fillStyle = "#c48f36";
    c.fillRect(0, 56, 128, 5);
  });

/** Panelling, for the sides of anything raised. */
export const panelTexture = () =>
  canvasTexture("theatre:panel", 128, 128, (c) => {
    c.fillStyle = "#5d1d22";
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "#d9a441";
    c.lineWidth = 4;
    c.strokeRect(16, 16, 96, 96);
    c.fillStyle = "#74272b";
    c.fillRect(22, 22, 84, 84);
  });

/** Damask wallpaper. */
export const damaskTexture = (a = "#7d1c35", b = "#93293f") =>
  canvasTexture(`theatre:damask:${a}`, 128, 192, (c) => {
    c.fillStyle = a;
    c.fillRect(0, 0, 128, 192);
    c.fillStyle = b;
    const leaf = (x: number, y: number) => {
      c.beginPath();
      c.moveTo(x, y - 54);
      c.bezierCurveTo(x + 46, y - 22, x + 30, y + 26, x, y + 50);
      c.bezierCurveTo(x - 30, y + 26, x - 46, y - 22, x, y - 54);
      c.fill();
    };
    for (const [x, y] of [[64, 96], [0, 0], [128, 0], [0, 192], [128, 192]]) leaf(x, y);
    c.fillStyle = a;
    for (const [x, y] of [[64, 96], [0, 0], [128, 0], [0, 192], [128, 192]]) {
      c.beginPath();
      // (Three slim petals: one oval in there looks like an eye.)
      for (const a of [-0.5, 0, 0.5]) {
        c.moveTo(x, y + 34);
        c.ellipse(x + Math.sin(a) * 18, y + 32 - Math.cos(a) * 34, 3.5, 26, a, 0, 7);
      }
      c.fill();
    }
  });

/** The outside: cream stone blocks. */
export const facadeTexture = () =>
  canvasTexture("theatre:facade", 256, 128, (c) => {
    c.fillStyle = "#a88b74";
    c.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 2; y++)
      for (let x = -1; x < 2; x++) {
        c.fillStyle = (x + y) % 2 ? "#e2c9a8" : "#d8bd9b";
        c.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60);
      }
  });

/** The red carpet, with its gold edges (one repeat along it). */
export const redCarpetTexture = () =>
  canvasTexture("theatre:redcarpet", 128, 64, (c) => {
    c.fillStyle = "#d11f36";
    c.fillRect(0, 0, 128, 64);
    c.fillStyle = "#e0384b";
    for (let i = 0; i < 4; i++) c.fillRect(0, i * 16, 128, 6);
    c.fillStyle = "#f2c34e";
    c.fillRect(3, 0, 8, 64);
    c.fillRect(117, 0, 8, 64);
  });

/** Lettering on a board. */
export function boardTexture(lines: string[], ground = "#7d1229", ink = "#ffe39a", w = 512, h = 256) {
  return canvasTexture(`theatre:board:${lines.join("|")}:${ground}:${w}x${h}`, w, h, (c) => {
    c.fillStyle = ground;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#e2ab4a";
    c.lineWidth = 10;
    c.strokeRect(9, 9, w - 18, h - 18);
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const row = (h - 40) / lines.length;
    lines.forEach((s, i) => {
      let size = row * 0.8;
      do c.font = `${size}px ${faceOf("theatre")}`;
      while (c.measureText(s).width > w - 60 && (size -= 3) > 10);
      c.fillText(s, w / 2, 20 + row * (i + 0.55));
    });
  });
}

/** Long boards, end to end: `tones` for the planks, `gap` between them. */
const planks = (name: string, tones: string[], gap: string, rows: number, extra?: (c: CanvasRenderingContext2D, rnd: () => number) => void) =>
  canvasTexture(`theatre:${name}`, 256, 256, (c) => {
    const rnd = seeded(name.length * 17 + 5);
    c.fillStyle = gap;
    c.fillRect(0, 0, 256, 256);
    const h = 256 / rows;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < 2; k++) {
        c.fillStyle = tones[(r * 5 + k * 3) % tones.length];
        const x = ((r * 91 + k * 128) % 256) + 2;
        for (const o of [0, -256]) c.fillRect(x + o, r * h + 1.5, 125, h - 3);
        c.fillStyle = "rgba(40,20,20,0.10)";
        for (let i = 0; i < 3; i++) c.fillRect(rnd() * 200, r * h + 4 + rnd() * (h - 9), 30 + rnd() * 26, 1.5);
      }
    extra?.(c, rnd);
  });
/** The stage: scrubbed boards. */
export const stageTexture = () => planks("stage", ["#c98f55", "#bf8549", "#d29a60", "#c48a50"], "#8a5a30", 8);
/** The floor of the pit. */
export const pitTexture = () => planks("pit", ["#a87a62", "#9c7058", "#b3846a"], "#6a463a", 8);
/** The quay: grey old timbers, wet in places. */
export const quayTexture = () =>
  planks("quay", ["#8d9aa8", "#82909f", "#98a5b2", "#879584"], "#4a5868", 6, (c, rnd) => {
    c.fillStyle = "rgba(60,110,140,0.16)";
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.ellipse(40 + rnd() * 176, 30 + rnd() * 196, 26, 9, 0, 0, Math.PI * 2);
      c.fill();
    }
  });

/** The dress circle's carpet: midnight blue, with gold fans. */
export const circleTexture = () =>
  canvasTexture("theatre:circle", 256, 256, (c) => {
    c.fillStyle = "#233a78";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 5; y++)
      for (let x = -1; x < 5; x++) {
        const [cx, cy] = [x * 64 + (y % 2) * 32 + 32, y * 64];
        c.strokeStyle = "#1a2c60";
        c.lineWidth = 5;
        for (const r of [30, 21]) {
          c.beginPath();
          c.arc(cx, cy, r, Math.PI, 0);
          c.stroke();
        }
        c.strokeStyle = "#c99a3f";
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(cx, cy, 11, Math.PI, 0);
        c.stroke();
      }
  });

/** A stagecloth painted to look like a forest floor. */
export const forestTexture = () =>
  canvasTexture("theatre:forest", 256, 256, (c) => {
    const rnd = seeded(77);
    c.fillStyle = "#4f8f56";
    c.fillRect(0, 0, 256, 256);
    const tones = ["#5c9f60", "#458350", "#69ab68", "#3d784a"];
    for (let i = 0; i < 90; i++) {
      c.fillStyle = tones[i % 4];
      c.beginPath();
      c.ellipse(20 + rnd() * 216, 20 + rnd() * 216, 5 + rnd() * 13, 4 + rnd() * 7, rnd() * 3, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 12; i++) {
      c.fillStyle = i % 3 ? "#fff0cf" : "#ff9db0";
      c.beginPath();
      c.arc(16 + rnd() * 224, 16 + rnd() * 224, 3, 0, Math.PI * 2);
      c.fill();
    }
  });

/** The magician's: midnight, and gold stars. */
export const starsTexture = () =>
  canvasTexture("theatre:stars", 256, 256, (c) => {
    c.fillStyle = "#33307e";
    c.fillRect(0, 0, 256, 256);
    const star = (x: number, y: number, r: number, ink: string) => {
      c.fillStyle = ink;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const d = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      c.fill();
    };
    star(64, 64, 26, "#f2c34e");
    star(192, 192, 26, "#f2c34e");
    star(192, 60, 12, "#c9b8ff");
    star(60, 196, 12, "#c9b8ff");
    star(128, 128, 8, "#fff0cf");
    star(18, 128, 7, "#fff0cf");
    star(128, 16, 7, "#fff0cf");
  });

/** The corridors backstage: brown lino with a worn green runner of diamonds. */
export const corridorTexture = () =>
  canvasTexture("theatre:corridor", 256, 256, (c) => {
    c.fillStyle = "#3f6f64";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const [cx, cy] = [x * 64 + 32, y * 64 + 32];
        c.fillStyle = (x + y) % 2 ? "#4b8073" : "#376258";
        c.beginPath();
        c.moveTo(cx, cy - 30);
        c.lineTo(cx + 30, cy);
        c.lineTo(cx, cy + 30);
        c.lineTo(cx - 30, cy);
        c.fill();
        c.fillStyle = "#e0b968";
        c.beginPath();
        c.arc(cx, cy, 4, 0, Math.PI * 2);
        c.fill();
      }
  });
/** Wardrobe: pink and cream lino, and a few dropped pins. */
export const linoTexture = () =>
  canvasTexture("theatre:lino", 256, 256, (c) => {
    const rnd = seeded(31);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 ? "#f0dcd0" : "#d99aa4";
        c.fillRect(x * 64, y * 64, 64, 64);
      }
    c.strokeStyle = "#8f8aa8";
    c.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      const [x, y, a] = [20 + rnd() * 210, 20 + rnd() * 210, rnd() * 6];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      c.stroke();
    }
  });
/** The paint shop: boards nobody's ever wiped. */
export const shopfloorTexture = () =>
  planks("shopfloor", ["#a89a8c", "#9d8f82", "#b3a596", "#a29487"], "#6f6258", 6, (c, rnd) => {
    const inks = ["#c9424e", "#3f7fb8", "#e2b04a", "#4f9a6a", "#f2ead8"];
    for (let i = 0; i < 26; i++) {
      c.fillStyle = inks[i % 5];
      c.beginPath();
      c.arc(12 + rnd() * 232, 12 + rnd() * 232, 1.5 + rnd() * 5, 0, Math.PI * 2);
      c.fill();
    }
  });
/** Under the stage: damp brick, laid herringbone. */
export const cellarTexture = () =>
  canvasTexture("theatre:cellar", 256, 256, (c) => {
    c.fillStyle = "#4d3f4a";
    c.fillRect(0, 0, 256, 256);
    const tones = ["#8a6468", "#7d5a62", "#946d6c", "#836066"];
    for (let r = 0; r < 8; r++)
      for (let k = -1; k < 5; k++) {
        c.fillStyle = tones[(r * 3 + k * 5 + 20) % 4];
        c.fillRect(k * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
      }
  });
/** Coir matting. */
export const coirTexture = () =>
  canvasTexture("theatre:coir", 128, 128, (c) => {
    c.fillStyle = "#b08a4a";
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        c.fillStyle = (x + y) % 2 ? "#c49c58" : "#94713a";
        c.fillRect(x * 8 + 1, y * 8 + 1, 6, 6);
      }
  });
/** The arena: a stagecloth painted as sand. */
export const arenaTexture = () =>
  canvasTexture("theatre:arena", 256, 256, (c) => {
    const rnd = seeded(53);
    c.fillStyle = "#e6c083";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 46; i++) {
      c.fillStyle = i % 2 ? "#efcd94" : "#d9b070";
      c.beginPath();
      c.ellipse(24 + rnd() * 208, 14 + rnd() * 228, 8 + rnd() * 14, 2 + rnd() * 3, 0, 0, Math.PI * 2);
      c.fill();
    }
  });
/** The treadmills' slats. (They run south: theatre/late.ts.) */
export const treadTexture = () =>
  canvasTexture("theatre:tread", 128, 128, (c) => {
    c.fillStyle = "#6a4a34";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? "#b98a56" : "#a87a4a";
      c.fillRect(0, i * 32 + 3, 128, 26);
      c.fillStyle = "rgba(255,240,210,0.25)";
      c.fillRect(0, i * 32 + 4, 128, 3);
    }
  });
/** A black glass dance floor, with the lights in it. */
export const glassTexture = () =>
  canvasTexture("theatre:glass", 256, 256, (c) => {
    c.fillStyle = "#1c1a38";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 ? "#262350" : "#211e45";
        c.fillRect(x * 128 + 2, y * 128 + 2, 124, 124);
        c.fillStyle = "rgba(150,140,255,0.16)";
        c.beginPath();
        c.moveTo(x * 128 + 20, y * 128 + 124);
        c.lineTo(x * 128 + 60, y * 128 + 124);
        c.lineTo(x * 128 + 110, y * 128 + 4);
        c.lineTo(x * 128 + 88, y * 128 + 4);
        c.fill();
      }
  });
/** Up in the flies: planks with a gap you can see down. */
export const catwalkTexture = () => planks("catwalk", ["#a07c58", "#94714e", "#ab8762"], "#2a1c22", 8);
/** Wet paint. */
const wet = (name: string, a: string, b: string, shine: string) =>
  canvasTexture(`theatre:wet${name}`, 256, 256, (c) => {
    const rnd = seeded(name.length * 41 + 3);
    c.fillStyle = a;
    c.fillRect(0, 0, 256, 256);
    c.lineCap = "round";
    for (let i = 0; i < 22; i++) {
      c.strokeStyle = i % 3 ? b : shine;
      c.lineWidth = i % 3 ? 12 : 4;
      const [x, y] = [30 + rnd() * 150, 14 + rnd() * 228];
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 46, y + 4);
      c.stroke();
    }
  });
export const wetBlueTexture = () => wet("blue", "#2f7fc4", "#3a8dd2", "#a9dcff");
export const wetRedTexture = () => wet("red", "#c02f40", "#ae2536", "#ff9d9d");
