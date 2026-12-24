// Procedural textures for the Pub course (canvas-drawn, nothing to download).
import { canvasTexture } from "../textures";

/** Wide, worn oak floorboards: the pub floor itself (giant, from a golf ball's point of view). */
export function pubFloorTexture(painted = false) {
  return canvasTexture(painted ? "pub:painted" : "pub:floor", 256, 256, (ctx) => {
    // (Painted bottle green, the course's own boards stand out from the pub's.)
    const tones = painted ? ["#3f6b5c", "#467566", "#3a6455", "#437061"] : ["#6e4426", "#7a4b2a", "#664022", "#734828"];
    for (let i = 0; i < 4; i++) {
      const y = i * 64;
      ctx.fillStyle = tones[i];
      ctx.fillRect(0, y, 256, 64);
      // Grain.
      ctx.strokeStyle = "rgba(40, 20, 8, 0.22)";
      ctx.lineWidth = 1.5;
      for (let g = 0; g < 6; g++) {
        const gy = y + 6 + g * 10 + ((i * 7 + g * 3) % 5);
        ctx.beginPath();
        ctx.moveTo(0, gy);
        for (let x = 0; x <= 256; x += 16) ctx.lineTo(x, gy + Math.sin(x / 31 + i * 2 + g) * 2);
        ctx.stroke();
      }
      // Worn, lighter middle where the boots go.
      ctx.fillStyle = "rgba(200, 150, 100, 0.06)";
      ctx.fillRect(0, y + 18, 256, 26);
      // Knot, nail heads and the end joint.
      ctx.fillStyle = "rgba(40, 20, 8, 0.45)";
      ctx.beginPath();
      ctx.ellipse(((i * 97) % 200) + 30, y + 30, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      const joint = ((i * 89) % 180) + 40;
      ctx.fillStyle = "#2b170b";
      ctx.fillRect(joint, y, 3, 62);
      ctx.fillStyle = "#1e1008";
      for (const nx of [joint - 8, joint + 10]) {
        ctx.fillRect(nx, y + 12, 3, 3);
        ctx.fillRect(nx, y + 48, 3, 3);
      }
      ctx.fillStyle = "#24130a";
      ctx.fillRect(0, y + 61, 256, 3);
    }
  });
}

/** Red-and-gold patterned hearth rug, with a fringe band (one repeat = the rug's middle). */
export function rugTexture() {
  return canvasTexture("pub:rug", 128, 128, (ctx) => {
    ctx.fillStyle = "#8e2a26";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#d9a44a";
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 116, 116);
    ctx.strokeStyle = "#2c3a5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 104, 104);
    // Central medallion.
    ctx.fillStyle = "#d9a44a";
    ctx.beginPath();
    ctx.moveTo(64, 30);
    ctx.lineTo(98, 64);
    ctx.lineTo(64, 98);
    ctx.lineTo(30, 64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#2c3a5e";
    ctx.beginPath();
    ctx.moveTo(64, 42);
    ctx.lineTo(86, 64);
    ctx.lineTo(64, 86);
    ctx.lineTo(42, 64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b8463c";
    ctx.beginPath();
    ctx.arc(64, 64, 9, 0, Math.PI * 2);
    ctx.fill();
    // Little corner motifs.
    ctx.fillStyle = "#d9a44a";
    for (const [x, y] of [[24, 24], [104, 24], [24, 104], [104, 104]]) ctx.fillRect(x - 4, y - 4, 8, 8);
    // Pile speckle.
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = i % 2 ? "rgba(0,0,0,0.08)" : "rgba(255,220,180,0.06)";
      ctx.fillRect((i * 37) % 128, (i * 91) % 128, 1, 1);
    }
  });
}

/** Deep green buttoned velvet (the window seat). */
export function cushionTexture() {
  return canvasTexture("pub:cushion", 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 34);
    g.addColorStop(0, "#3d6f9c");
    g.addColorStop(1, "#274d73");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    // Diamond tufting lines and buttons at the corners.
    ctx.strokeStyle = "rgba(12, 26, 44, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(64, 64);
    ctx.moveTo(64, 0);
    ctx.lineTo(0, 64);
    ctx.stroke();
    ctx.fillStyle = "#d8b45a";
    for (const [x, y] of [[0, 0], [64, 0], [0, 64], [64, 64], [32, 32]]) {
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Coir doormat: bristly brown with a darker border. */
export function matTexture() {
  return canvasTexture("pub:mat", 128, 128, (ctx) => {
    ctx.fillStyle = "#9a6b3a";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 2600; i++) {
      const x = (i * 53) % 128;
      const y = (i * 29 + (i >> 4)) % 128;
      ctx.fillStyle = i % 3 === 0 ? "#7d5329" : i % 3 === 1 ? "#b8854b" : "#8a5e31";
      ctx.fillRect(x, y, 1, 2);
    }
  });
}

/** Worn flagstones (the front step, the cellar). */
export function flagstoneTexture() {
  return canvasTexture("pub:flags", 128, 128, (ctx) => {
    ctx.fillStyle = "#4a443e";
    ctx.fillRect(0, 0, 128, 128);
    const stones: [number, number, number, number, string][] = [
      [2, 2, 60, 44, "#8d857a"],
      [66, 2, 60, 28, "#7f786e"],
      [66, 34, 60, 40, "#958c80"],
      [2, 50, 38, 76, "#837b70"],
      [44, 50, 18, 24, "#9a9184"],
      [44, 78, 82, 48, "#8a8276"],
      [66, 78, 0, 0, "#000"],
    ];
    for (const [x, y, w, h, c] of stones) {
      if (!w) continue;
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      ctx.fillRect(x + 3, y + 3, w - 10, 4);
    }
  });
}

/** Dark polished oak (settle backs, skirting, the fender's frame). */
export function oakTexture() {
  return canvasTexture("pub:oak", 128, 32, (ctx) => {
    ctx.fillStyle = "#4b2a16";
    ctx.fillRect(0, 0, 128, 32);
    ctx.strokeStyle = "rgba(20, 8, 2, 0.35)";
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      ctx.moveTo(0, 3 + g * 5);
      for (let x = 0; x <= 128; x += 8) ctx.lineTo(x, 3 + g * 5 + Math.sin(x / 13 + g) * 1.2);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(255, 210, 160, 0.10)";
    ctx.fillRect(0, 4, 128, 3);
  });
}

/** Polished brass. */
export function brassTexture() {
  return canvasTexture("pub:brass", 32, 64, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, "#fff0b0");
    g.addColorStop(0.35, "#d6a83e");
    g.addColorStop(0.7, "#9a6c1c");
    g.addColorStop(1, "#e7bd57");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 64);
  });
}

/** The polished top of a brass kerb fender: bright down the middle, darker at the rolled edges (u runs across it). */
export function fenderTopTexture() {
  return canvasTexture("pub:fender-top", 64, 16, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 64, 0);
    g.addColorStop(0, "#7a5414");
    g.addColorStop(0.18, "#c99a34");
    g.addColorStop(0.45, "#fff1b8");
    g.addColorStop(0.55, "#f3d27a");
    g.addColorStop(0.82, "#c99a34");
    g.addColorStop(1, "#7a5414");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 16);
    // Faint polishing marks.
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    for (let i = 0; i < 6; i++) ctx.fillRect(8 + i * 9, 0, 1, 16);
  });
}

/**
 * The pierced front of a brass fender: a solid top band and foot, with a row
 * of arches and roundels cut through between (transparent: use alphaTest).
 * One repeat per unit along the fender, v from the floor (0) up (1).
 */
export function fretworkTexture() {
  return canvasTexture("pub:fretwork", 128, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "#fff0b0");
    g.addColorStop(0.15, "#d6a83e");
    g.addColorStop(0.6, "#a8781e");
    g.addColorStop(1, "#d6a83e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.globalCompositeOperation = "destination-out";
    // Arches.
    for (const x of [32, 96]) {
      ctx.beginPath();
      ctx.moveTo(x - 18, 100);
      ctx.lineTo(x - 18, 60);
      ctx.arc(x, 60, 18, Math.PI, 0);
      ctx.lineTo(x + 18, 100);
      ctx.closePath();
      ctx.fill();
    }
    // Roundels between them, and half ones at the seams.
    for (const x of [0, 64, 128]) {
      ctx.beginPath();
      ctx.arc(x, 66, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  });
}

/** Spilt beer: amber puddle with froth at the edges. */
export function slickTexture() {
  return canvasTexture("pub:slick", 64, 64, (ctx) => {
    ctx.fillStyle = "#c98a2a";
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = "rgba(255, 240, 200, 0.35)";
    for (let i = 0; i < 40; i++) {
      ctx.beginPath();
      ctx.arc((i * 23) % 64, (i * 41) % 64, 1 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

/** Panelled oak wainscot: the lower part of the pub's walls. */
export function wainscotTexture() {
  return canvasTexture("pub:wainscot", 256, 128, (ctx) => {
    ctx.fillStyle = "#3e2212";
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 2; i++) {
      const x = i * 128 + 14;
      ctx.fillStyle = "#56311b";
      ctx.fillRect(x, 16, 100, 96);
      ctx.fillStyle = "#2c180c";
      ctx.fillRect(x, 16, 100, 4);
      ctx.fillRect(x, 16, 4, 96);
      ctx.fillStyle = "rgba(255, 200, 150, 0.12)";
      ctx.fillRect(x, 108, 100, 4);
      ctx.fillRect(x + 96, 16, 4, 96);
    }
    ctx.fillStyle = "#24130a";
    ctx.fillRect(0, 0, 256, 6);
  });
}

/** Cream lime plaster between the black oak studs, nicotine-stained up high. */
export function plasterTexture() {
  return canvasTexture("pub:plaster", 256, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#b89a72");
    g.addColorStop(1, "#e2cfa8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = i % 2 ? "rgba(120, 90, 50, 0.06)" : "rgba(255, 255, 240, 0.06)";
      ctx.fillRect((i * 61) % 256, (i * 137) % 256, 3, 3);
    }
    // Oak studs and a brace.
    ctx.fillStyle = "#2a1709";
    ctx.fillRect(0, 0, 22, 256);
    ctx.fillRect(128, 0, 18, 256);
    ctx.fillRect(0, 120, 256, 16);
    ctx.save();
    ctx.translate(146, 136);
    ctx.rotate(-0.78);
    ctx.fillRect(0, -8, 170, 16);
    ctx.restore();
  });
}

/** Leaded diamond panes: white lead lines on clear (tinted by the material colour). */
export function leadedGlassTexture() {
  return canvasTexture("pub:leaded", 128, 128, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "#20242a";
    ctx.lineWidth = 3;
    for (let k = -128; k <= 256; k += 32) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k + 128, 128);
      ctx.moveTo(k, 128);
      ctx.lineTo(k + 128, 0);
      ctx.stroke();
    }
  });
}

/** Classic swirly pub carpet: burgundy with gold and bottle-green scrolls. Rolls like felt. */
export function carpetTexture() {
  return canvasTexture("pub:carpet", 128, 128, (ctx) => {
    ctx.fillStyle = "#6e1f2a";
    ctx.fillRect(0, 0, 128, 128);
    const scroll = (x: number, y: number, r: number, c: string, w: number) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.2) {
        const rr = r * (1 - a / (Math.PI * 4));
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    for (const [x, y] of [[32, 32], [96, 96], [96, 32], [32, 96], [0, 64], [128, 64], [64, 0], [64, 128]]) {
      scroll(x, y, 18, "#c99a3a", 3);
      scroll(x + 6, y - 4, 9, "#2f5a3a", 2.5);
    }
    ctx.fillStyle = "#c99a3a";
    for (const [x, y] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) {
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Worn spots and spilt-pint stains.
    ctx.fillStyle = "rgba(20, 5, 5, 0.12)";
    ctx.beginPath();
    ctx.arc(80, 50, 10, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** A bar towel: striped terry with the pub's name across it. (Square; `name` off for a plain one.) */
export function towelTexture(name = false) {
  return canvasTexture(`pub:towel:${name}`, 256, 256, (ctx) => {
    ctx.fillStyle = "#8e2323";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#f0e2bd";
    for (const y of [18, 34, 214, 230]) ctx.fillRect(0, y, 256, 8);
    if (name) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "800 37px Georgia, serif";
      ctx.fillText("The Crooked", 128, 106);
      ctx.fillText("Pheasant", 128, 150);
    }
    // Terry loops.
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.09)";
      ctx.fillRect((i * 73) % 256, (i * 151 + ((i * i) % 7)) % 256, 2, 2);
    }
  });
}

/** A footstool's top: buttoned oxblood leather. */
export function leatherTexture() {
  return canvasTexture("pub:leather", 128, 128, (ctx) => {
    ctx.fillStyle = "#7c2c22";
    ctx.fillRect(0, 0, 128, 128);
    for (const [cx, cy] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) {
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 62);
      g.addColorStop(0, "rgba(30, 6, 4, 0.75)");
      g.addColorStop(0.3, "rgba(60, 14, 10, 0.25)");
      g.addColorStop(1, "rgba(214, 110, 86, 0.18)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "#4a1610";
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
