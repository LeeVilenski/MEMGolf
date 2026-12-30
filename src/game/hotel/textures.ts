// What the hotel's floors, walls and notices are painted with.
import * as THREE from "three";
import { faceOf } from "../faces";
import { toonMap } from "../materials";
import { canvasTexture, repeated } from "../textures";

type Ctx = CanvasRenderingContext2D;
const dots = (ctx: Ctx, n: number, w: number, h: number, colours: string[], r = 1.4) => {
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = colours[i % colours.length];
    ctx.fillRect((i * 97.3) % w, (i * 61.7 + (i % 7) * 13) % h, r, r);
  }
};
/** Tiles, two colours turn about, `n` each way. */
const tiled = (key: string, a: string, b: string, grout: string, n = 4, more?: (ctx: Ctx, x: number, y: number, s: number, odd: boolean) => void) =>
  canvasTexture(`hotel:${key}`, 256, 256, (ctx) => {
    ctx.fillStyle = grout;
    ctx.fillRect(0, 0, 256, 256);
    const s = 256 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const odd = (i + j) % 2 === 1;
        ctx.fillStyle = odd ? b : a;
        ctx.fillRect(i * s + 1.5, j * s + 1.5, s - 3, s - 3);
        more?.(ctx, i * s, j * s, s, odd);
      }
  });

// ------------------------------------------------------------------ what you play on

/** The yard's fairway: small square setts, swept. */
const settsTexture = () =>
  canvasTexture("hotel:setts", 256, 256, (ctx) => {
    ctx.fillStyle = "#8f9bab";
    ctx.fillRect(0, 0, 256, 256);
    const tones = ["#b9c4d1", "#c3cdd8", "#b1bdcb", "#cbd4de"];
    for (let r = 0; r < 8; r++)
      for (let i = -1; i < 8; i++) {
        ctx.fillStyle = tones[(i * 3 + r * 5 + 8) % 4];
        ctx.beginPath();
        ctx.roundRect(i * 32 + (r % 2) * 16 + 1.5, r * 32 + 1.5, 29, 29, 5);
        ctx.fill();
      }
  });
/** Laundry lino: mint and cream. */
const washroomTexture = () => tiled("washroom", "#bfe8dc", "#e9f7ee", "#a6d6c8", 2);
/** Kitchen quarry tiles: red and buff. */
const quarryTexture = () => tiled("quarry", "#d8775a", "#efc79a", "#b4604a", 4, (ctx, x, y, s, odd) => {
  ctx.fillStyle = odd ? "rgba(255,245,220,0.35)" : "rgba(255,190,160,0.25)";
  ctx.fillRect(x + 4, y + 4, s - 8, 5);
});
/** The top of the pass: brushed steel with a check cloth's worth of shine. */
const passTexture = () =>
  canvasTexture("hotel:pass", 256, 256, (ctx) => {
    ctx.fillStyle = "#cfd9e2";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.35)" : "rgba(140,160,180,0.16)";
      ctx.fillRect(0, (i * 41) % 256, 256, 1 + (i % 3));
    }
    ctx.strokeStyle = "rgba(120,140,165,0.4)";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 256, 256);
  });
const dockTexture = () =>
  canvasTexture("hotel:dock", 256, 256, (ctx) => {
    ["#c79257", "#b98449", "#d09c62", "#bd8a50"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(i * 64, 0, 62, 256);
      ctx.fillStyle = "rgba(90,50,20,0.25)";
      for (let k = 0; k < 5; k++) ctx.fillRect(i * 64 + 8 + k * 10, (k * 67 + i * 31) % 200, 2, 60);
    });
    ctx.fillStyle = "#7a5228";
    for (let i = 1; i <= 4; i++) ctx.fillRect(i * 64 - 2, 0, 2, 256);
  });
const drumTexture = () =>
  canvasTexture("hotel:drum", 128, 128, (ctx) => {
    ctx.fillStyle = "#b8c3cf";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = "#8492a2";
        ctx.beginPath();
        ctx.arc(i * 32 + 16, j * 32 + 16, 5, 0, 7);
        ctx.fill();
      }
  });
/** The lobby's marble: cream squares with little coral diamonds where they meet. */
const foyerTexture = () =>
  canvasTexture("hotel:foyer", 256, 256, (ctx) => {
    ctx.fillStyle = "#fdf0dc";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#fbe6cc" : "#fff7e8";
        ctx.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
      }
    ctx.strokeStyle = "rgba(214,176,140,0.35)";
    ctx.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo((k * 61) % 256, 0);
      ctx.bezierCurveTo((k * 61 + 50) % 256, 80, (k * 61 + 10) % 256, 170, (k * 61 + 70) % 256, 256);
      ctx.stroke();
    }
    ctx.fillStyle = "#ef8a6a";
    for (const x of [0, 128, 256])
      for (const y of [0, 128, 256]) {
        ctx.beginPath();
        ctx.moveTo(x, y - 17);
        ctx.lineTo(x + 17, y);
        ctx.lineTo(x, y + 17);
        ctx.lineTo(x - 17, y);
        ctx.fill();
      }
  });
/** The pavement: big pale flags. */
const forecourtTexture = () => tiled("forecourt", "#d9dfe6", "#e6ebf0", "#b7c0ca", 2);
/** The breakfast room's parquet: blocks laid in fours, turn about. */
const diningTexture = () =>
  canvasTexture("hotel:dining", 256, 256, (ctx) => {
    ctx.fillStyle = "#b98a56";
    ctx.fillRect(0, 0, 256, 256);
    const tones = ["#e3b980", "#d9ab70", "#ebc48e", "#dfb277"];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = tones[(i * 3 + j * 5 + k) % 4];
          if ((i + j) % 2) ctx.fillRect(i * 64 + k * 16 + 1, j * 64 + 1, 14, 62);
          else ctx.fillRect(i * 64 + 1, j * 64 + k * 16 + 1, 62, 14);
        }
  });
/** The corridor's runner: worn red, with a gold trellis. */
const runnerTexture = () =>
  canvasTexture("hotel:runner", 256, 256, (ctx) => {
    ctx.fillStyle = "#c4505a";
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#e0a45c";
    for (let i = -2; i < 4; i++)
      for (const s of [1, -1]) {
        ctx.beginPath();
        ctx.moveTo(i * 128, s > 0 ? 0 : 256);
        ctx.lineTo(i * 128 + 256, s > 0 ? 256 : 0);
        ctx.stroke();
      }
    for (const [x, y] of [[64, 0], [192, 0], [0, 64], [128, 64], [256, 64], [64, 128], [192, 128], [0, 192], [128, 192], [256, 192], [64, 256], [192, 256]]) {
      ctx.fillStyle = "#f4cf8e";
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#a63d4c";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 7);
      ctx.fill();
    }
  });
/** Bare floorboards, going north and south. */
const creakyTexture = () =>
  canvasTexture("hotel:creaky", 256, 256, (ctx) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ["#c99760", "#bd8a55", "#d3a26a", "#c39058"][i];
      ctx.fillRect(i * 64, 0, 64, 256);
      ctx.fillStyle = "#7d5534";
      ctx.fillRect(i * 64, 0, 3, 256);
      ctx.fillRect(i * 64, (i * 97 + 40) % 256, 64, 3);
      for (const s of [14, 50]) ctx.fillRect(i * 64 + s, (i * 97 + 48) % 256, 5, 5);
    }
  });
/** The family room's carpet: blue, with stars. */
const bedsideTexture = () =>
  canvasTexture("hotel:bedside", 256, 256, (ctx) => {
    ctx.fillStyle = "#6fa3d8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#8dbbe6";
    for (let i = 0; i < 4; i++) ctx.fillRect(i * 64, 0, 32, 256);
    ctx.fillStyle = "#ffe08a";
    for (const [x, y, r] of [[48, 48, 13], [176, 112, 13], [80, 190, 9], [220, 220, 11]]) {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) ctx.lineTo(x + Math.sin((k * Math.PI) / 5) * (k % 2 ? r * 0.45 : r), y - Math.cos((k * Math.PI) / 5) * (k % 2 ? r * 0.45 : r));
      ctx.fill();
    }
  });
/** The last room's: a deep green shagpile. */
const shagpileTexture = () =>
  canvasTexture("hotel:shagpile", 256, 256, (ctx) => {
    ctx.fillStyle = "#4f9a86";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = i % 3 ? "#5fae98" : "#43887a";
      ctx.lineWidth = 2.5;
      const [x, y] = [(i * 73.3) % 256, (i * 41.9 + (i % 7) * 13) % 256];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ((i * 7) % 9) - 4, y + 7);
      ctx.stroke();
    }
  });
/** A glass shelf, lit from underneath. */
const frostedTexture = () =>
  canvasTexture("hotel:frosted", 256, 256, (ctx) => {
    ctx.fillStyle = "#c8f4ff";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#e6fbff";
    for (let i = 0; i < 4; i++) ctx.fillRect(i * 64 + 6, 0, 40, 256);
    ctx.fillStyle = "#9adcf0";
    for (let i = 0; i < 4; i++) ctx.fillRect(i * 64, 0, 4, 256);
  });
/** The sun deck: scrubbed boards, going along it. */
const sundeckTexture = () =>
  canvasTexture("hotel:sundeck", 256, 256, (ctx) => {
    ["#ecd0a0", "#e4c592", "#f1d8ac", "#e8ca98"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, i * 64, 256, 62);
      ctx.fillStyle = "#c9a468";
      ctx.fillRect(0, i * 64 + 61, 256, 3);
      ctx.fillRect((i * 97 + 30) % 256, i * 64, 3, 62);
    });
  });
/** Round the pool: small tiles, cream and aqua. */
const poolsideTexture = () => tiled("poolside", "#f2fbf8", "#a9e3e2", "#cdeae6", 4);
/** The spa's floor: big warm slabs. */
const warmstoneTexture = () => tiled("warmstone", "#d9b99a", "#e3c6a8", "#bf9d7f", 2, (ctx, x, y, s) => {
  ctx.fillStyle = "rgba(255,245,225,0.25)";
  ctx.fillRect(x + 8, y + 10, s - 30, 5);
});
/** The massage table: a white towel, with a stripe. */
const couchTexture = () =>
  canvasTexture("hotel:couch", 256, 256, (ctx) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 256);
    dots(ctx, 700, 256, 256, ["#eaf4f2", "#f6fbfa"], 5);
    ctx.fillStyle = "#8fd3c8";
    ctx.fillRect(0, 30, 256, 26);
    ctx.fillRect(0, 70, 256, 8);
  });
/** The ballroom's carpet: plum, with gold fans. */
const ballroomTexture = () =>
  canvasTexture("hotel:ballroom", 256, 256, (ctx) => {
    ctx.fillStyle = "#8f4a78";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = -1; i < 3; i++)
      for (let j = 0; j < 5; j++) {
        const [x, y] = [i * 128 + (j % 2) * 64 + 64, j * 64];
        for (const [r, c] of [[58, "#a55c8c"], [44, "#8f4a78"], [30, "#e2b355"], [22, "#a55c8c"]] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x, y, r, Math.PI, 0);
          ctx.fill();
        }
      }
  });
const dancefloorTexture = () => tiled("dancefloor", "#f0d3a2", "#dfb87c", "#c79a5c", 4);

// ------------------------------------------------------------------ the upper floors

/** The landing's carpet, before (as it is on 12 and 14) and after (as it's been since 1931). */
const landingTop = (key: string, ground: string, ring: string, dot: string) => () =>
  canvasTexture(`hotel:${key}`, 256, 256, (ctx) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        for (const [r, c] of [[46, ring], [34, ground], [20, dot], [11, ground]] as const) {
          ctx.fillStyle = c;
          ctx.beginPath();
          const [x, y] = [i * 128, j * 128];
          ctx.moveTo(x, y - r);
          ctx.lineTo(x + r, y);
          ctx.lineTo(x, y + r);
          ctx.lineTo(x - r, y);
          ctx.fill();
        }
  });
const landingCarpetTexture = landingTop("thirteen", "#3f7f8c", "#e2b355", "#7cc0c4");
const forgottenTexture = () =>
  canvasTexture("hotel:forgotten", 256, 256, (ctx) => {
    ctx.drawImage(landingTop("faded", "#83919c", "#b0aca0", "#98a6ad")().image as CanvasImageSource, 0, 0);
    dots(ctx, 420, 256, 256, ["rgba(240,240,235,0.55)", "rgba(110,118,126,0.4)"], 4);
  });
const suiteTexture = () => tiled("suite", "#c9a0b8", "#d3adc3", "#bd92ab", 4, (ctx, x, y, s) => {
  ctx.fillStyle = "#e8cddb";
  ctx.beginPath();
  ctx.arc(x + s / 2, y + s / 2, 7, 0, 7);
  ctx.fill();
});
const corniceTexture = () => tiled("cornice", "#efe0c0", "#e6d5b0", "#c9b489", 2);
/** Arrows, the way everybody's supposed to go: hi-vis on grey. */
const evacuationTexture = () => tiled("evacuation", "#6f87a8", "#7890b1", "#647b9b", 4);
/** Steps, going down. */
const stairwellTexture = () =>
  canvasTexture("hotel:stairwell", 256, 256, (ctx) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = "#9aa5ae";
      ctx.fillRect(0, i * 32, 256, 32);
      ctx.fillStyle = "#7f8b95";
      ctx.fillRect(0, i * 32 + 22, 256, 10);
      ctx.fillStyle = "#ffd25a";
      ctx.fillRect(0, i * 32 + 18, 256, 5);
    }
  });
const redcarpetTexture = () =>
  canvasTexture("hotel:redcarpet", 256, 256, (ctx) => {
    ctx.fillStyle = "#c8374a";
    ctx.fillRect(0, 0, 256, 256);
    dots(ctx, 900, 256, 256, ["#d3465a", "#bd2f42", "#db5668"], 5);
    ctx.fillStyle = "#e2b355";
    for (const [x, y] of [[64, 64], [192, 192]]) for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(x + Math.sin(k * 1.2566) * 13, y - Math.cos(k * 1.2566) * 13, 6, 0, 7);
      ctx.fill();
    }
  });
const sealTexture = () => tiled("seal", "#2f4a86", "#36528f", "#2a4279", 4);
const roofingTexture = () =>
  canvasTexture("hotel:roofing", 256, 256, (ctx) => {
    ctx.fillStyle = "#7d8a92";
    ctx.fillRect(0, 0, 256, 256);
    dots(ctx, 1600, 256, 256, ["#8a979f", "#717d85", "#95a2aa"], 4);
    ctx.fillStyle = "#6d7981";
    ctx.fillRect(0, 0, 256, 5);
    ctx.fillRect(0, 128, 256, 5);
  });
const helipadTexture = () => tiled("helipad", "#4a5666", "#4e5b6c", "#434e5d", 2);
const topfloorTexture = () => tiled("topfloor", "#8e6fa8", "#997bb2", "#81639b", 4);
const treadsTexture = () => tiled("treads", "#b4434a", "#be4e55", "#a53a41", 4);
const grandhallTexture = () => tiled("grandhall", "#f3ead8", "#c9b38c", "#b59f79", 2);
const frontdeskTexture = () =>
  canvasTexture("hotel:frontdesk", 256, 256, (ctx) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ["#9a5a38", "#a5643f", "#93532f", "#a05e3a"][i];
      ctx.fillRect(0, i * 64, 256, 63);
      ctx.fillStyle = "#84492a";
      ctx.fillRect((i * 87) % 200, i * 64 + 20, 70, 3);
    }
  });
/** The pad, from above. */
export const padTexture = () =>
  canvasTexture("hotel:pad", 512, 512, (ctx) => {
    ctx.fillStyle = "#4a5666";
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#ffd25a";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(256, 256, 226, 0, 7);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(150, 116, 48, 280);
    ctx.fillRect(314, 116, 48, 280);
    ctx.fillRect(150, 232, 212, 48);
    ctx.strokeStyle = "#ff5a4a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(256, 256, 17, 0, 7);
    ctx.stroke();
  });
/** The landing's wallpaper: tulips, the right way up. (One panel's been hung the wrong way.) */
export const tulipsTexture = () =>
  canvasTexture("hotel:tulips", 256, 256, (ctx) => {
    ctx.fillStyle = "#f3e3bd";
    ctx.fillRect(0, 0, 256, 256);
    for (const [x, y] of [[64, 6], [192, 6], [0, 134], [128, 134], [256, 134]]) {
      ctx.strokeStyle = "#4f9a72";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x, y + 48);
      ctx.lineTo(x, y + 112);
      ctx.moveTo(x, y + 104);
      ctx.quadraticCurveTo(x - 30, y + 92, x - 32, y + 66);
      ctx.moveTo(x, y + 104);
      ctx.quadraticCurveTo(x + 30, y + 92, x + 32, y + 66);
      ctx.stroke();
      ctx.fillStyle = "#e0604f";
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 4);
      ctx.lineTo(x - 12, y + 20);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 12, y + 20);
      ctx.lineTo(x + 26, y + 4);
      ctx.quadraticCurveTo(x + 30, y + 52, x, y + 54);
      ctx.quadraticCurveTo(x - 30, y + 52, x - 26, y + 4);
      ctx.fill();
    }
  });
export const seaTexture = () => tiled("sea", "#3fa9cf", "#46b1d6", "#5cc0e0", 2);
export const sandyTexture = () =>
  canvasTexture("hotel:sandy", 256, 256, (ctx) => {
    ctx.fillStyle = "#f2dca6";
    ctx.fillRect(0, 0, 256, 256);
    dots(ctx, 700, 256, 256, ["#e8cf94", "#f8e6b8"], 5);
  });
export const penthouseTexture = () => tiled("penthouse", "#5a4658", "#624d60", "#503d4f", 2);
export const HOTEL_TOPS = { landing: landingCarpetTexture, forgotten: forgottenTexture, suite: suiteTexture, cornice: corniceTexture, evacuation: evacuationTexture, stairwell: stairwellTexture, redcarpet: redcarpetTexture, seal: sealTexture, roofing: roofingTexture, helipad: helipadTexture, topfloor: topfloorTexture, treads: treadsTexture, grandhall: grandhallTexture, frontdesk: frontdeskTexture, sundeck: sundeckTexture, poolside: poolsideTexture, warmstone: warmstoneTexture, couch: couchTexture, ballroom: ballroomTexture, dancefloor: dancefloorTexture, runner: runnerTexture, creaky: creakyTexture, bedside: bedsideTexture, shagpile: shagpileTexture, frosted: frostedTexture, foyer: foyerTexture, forecourt: forecourtTexture, dining: diningTexture, setts: settsTexture, washroom: washroomTexture, quarry: quarryTexture, pass: passTexture, dock: dockTexture, drum: drumTexture };

// ------------------------------------------------------------------ the ground round them

/** The yard: tarmac, once. */
export const yardTexture = () =>
  canvasTexture("hotel:yard", 256, 256, (ctx) => {
    ctx.fillStyle = "#6d7788";
    ctx.fillRect(0, 0, 256, 256);
    dots(ctx, 900, 256, 256, ["#7b8697", "#626c7d", "#8792a2"], 2);
  });
/** The laundry's own floor, and the kitchen's: big plain tiles, darker than what you play on. */
export const laundryTexture = () => tiled("laundry", "#6fb0ac", "#7cbcb6", "#5e9c98", 2);
export const kitchenTexture = () => tiled("kitchen", "#4a5a78", "#dfe6ee", "#8b98ad", 2);
/** The lobby's own floor, off what you play on: deep teal carpet with a gold fan on it. */
export const lobbyTexture = () =>
  canvasTexture("hotel:lobby", 256, 256, (ctx) => {
    ctx.fillStyle = "#1f6a70";
    ctx.fillRect(0, 0, 256, 256);
    ctx.lineWidth = 3;
    for (let r = 0; r < 5; r++)
      for (let i = -1; i < 5; i++)
        for (const [k, c] of [[30, "#2b8188"], [21, "#c9973f"], [11, "#2b8188"]] as const) {
          ctx.strokeStyle = c;
          ctx.beginPath();
          ctx.arc(i * 64 + (r % 2) * 32 + 32, r * 64 + 32, k, Math.PI, 0);
          ctx.stroke();
        }
  });
/** The breakfast room's: a coral carpet with cream spots. */
export const breakfastTexture = () =>
  canvasTexture("hotel:breakfast", 256, 256, (ctx) => {
    ctx.fillStyle = "#e08468";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = (i + j) % 2 ? "#f3b79a" : "#c96c52";
        ctx.beginPath();
        ctx.arc(i * 64 + 32, j * 64 + 32, (i + j) % 2 ? 9 : 6, 0, 7);
        ctx.fill();
      }
  });
/** Upstairs, off what you play on: plain boards in the corridor, and the rooms' own carpets. */
export const landingTexture = () => tiled("landing", "#5b4a6e", "#63527a", "#4d3f60", 2);
export const nurseryTexture = () => tiled("nursery", "#4a6796", "#5271a3", "#42608c", 2);
export const singleTexture = () => tiled("single", "#5a4a72", "#62527c", "#4e4066", 2);
/** Out at the front: small dark setts. */
export const roadsideTexture = () => tiled("roadside", "#8b97a6", "#95a1b0", "#7a8695", 4);
/** The gardens, mown in stripes. */
export const lawnTexture = () =>
  canvasTexture("hotel:lawn", 256, 256, (ctx) => {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 ? "#7cc070" : "#8bcd7b";
      ctx.fillRect(i * 64, 0, 64, 256);
    }
    dots(ctx, 700, 256, 256, ["#93d684", "#6fb464"], 2);
  });

// ------------------------------------------------------------------ walls

/** Stone kerbs. */
export const kerbTexture = () =>
  canvasTexture("hotel:kerb", 256, 64, (ctx) => {
    ctx.fillStyle = "#e8e2d2";
    ctx.fillRect(0, 0, 256, 64);
    dots(ctx, 160, 256, 64, ["#d8d0bc", "#f4efe2"], 3);
    ctx.fillStyle = "#b9af9a";
    for (const x of [0, 128]) ctx.fillRect(x, 0, 3, 64);
  });
/** White tiles with a dark green line along the top, as in all the best sculleries. */
export const tilesTexture = () =>
  canvasTexture("hotel:tiles", 256, 128, (ctx) => {
    ctx.fillStyle = "#c9d5d6";
    ctx.fillRect(0, 0, 256, 128);
    for (let r = 0; r < 4; r++)
      for (let i = -1; i < 4; i++) {
        ctx.fillStyle = r === 1 ? "#1f7a72" : (i + r) % 3 ? "#fbfdfb" : "#f1f6f4";
        ctx.fillRect(i * 64 + (r % 2) * 32 + 1, r * 32 + 1, 62, 30);
      }
  });
/** The lobby's skirting: mahogany, with a cream panel and a brass line. */
export const skirtingTexture = () =>
  canvasTexture("hotel:skirting", 256, 128, (ctx) => {
    ctx.fillStyle = "#8a3f2a";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#e2b355";
    ctx.fillRect(0, 10, 256, 8);
    for (const x of [0, 128]) {
      ctx.fillStyle = "#a5543a";
      ctx.fillRect(x + 10, 32, 108, 78);
      ctx.fillStyle = "#953f2c";
      ctx.fillRect(x + 18, 40, 92, 62);
    }
  });
/** The breakfast room's: painted boards, with a coral rail. */
export const dadoTexture = () =>
  canvasTexture("hotel:dado", 256, 128, (ctx) => {
    ctx.fillStyle = "#eaf6f2";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#c7e2da";
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 3, 128);
    ctx.fillStyle = "#ef8a6a";
    ctx.fillRect(0, 0, 256, 26);
  });
export const brickworkTexture = () =>
  canvasTexture("hotel:brick", 256, 256, (ctx) => {
    ctx.fillStyle = "#e6c9a8";
    ctx.fillRect(0, 0, 256, 256);
    const tones = ["#cf7d5c", "#c87354", "#d98a68", "#c46b4c"];
    for (let r = 0; r < 12; r++)
      for (let i = -1; i < 5; i++) {
        ctx.fillStyle = tones[(i * 3 + r * 7 + 9) % 4];
        ctx.fillRect(i * 64 + (r % 2) * 32 + 1.5, (r * 256) / 12 + 1.5, 61, 256 / 12 - 3);
      }
  });
/** The hotel itself, one bay of it (a window, and its balcony). */
export const facadeTexture = () =>
  canvasTexture("hotel:facade", 256, 256, (ctx) => {
    ctx.fillStyle = "#fdf1dc";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#f4e2c4";
    ctx.fillRect(0, 226, 256, 30);
    ctx.fillStyle = "#d9b77c";
    ctx.fillRect(0, 222, 256, 6);
    // The window, and its curtains.
    ctx.fillStyle = "#2f7f86";
    ctx.beginPath();
    ctx.roundRect(66, 38, 124, 160, [62, 62, 0, 0]);
    ctx.fill();
    ctx.fillStyle = "#a8e0ec";
    ctx.beginPath();
    ctx.roundRect(76, 48, 104, 150, [52, 52, 0, 0]);
    ctx.fill();
    ctx.fillStyle = "#fff6e6";
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128 + s * 52, 60);
      ctx.quadraticCurveTo(128 + s * 10, 110, 128 + s * 44, 198);
      ctx.lineTo(128 + s * 52, 198);
      ctx.fill();
    }
    ctx.fillStyle = "#2f7f86";
    ctx.fillRect(124, 48, 8, 150);
    ctx.fillRect(76, 112, 104, 7);
    // The balcony.
    ctx.strokeStyle = "#c9973f";
    ctx.lineWidth = 5;
    ctx.strokeRect(50, 168, 156, 46);
    for (let x = 66; x < 206; x += 16) ctx.strokeRect(x, 168, 1, 46);
  });
/** Striped canvas, for awnings and aprons. */
export const stripesTexture = (a: string, b: string) =>
  canvasTexture(`hotel:stripes:${a}${b}`, 64, 64, (ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = b;
    ctx.fillRect(0, 0, 32, 64);
  });
export const slatsTexture = () =>
  canvasTexture("hotel:slats", 64, 256, (ctx) => {
    for (let i = 0; i < 8; i++) {
      const g = ctx.createLinearGradient(0, i * 32, 0, i * 32 + 32);
      g.addColorStop(0, "#7fd0c6");
      g.addColorStop(0.75, "#4aa79d");
      g.addColorStop(1, "#2d756e");
      ctx.fillStyle = g;
      ctx.fillRect(0, i * 32, 64, 32);
    }
  });
/** Bubbles, seen from above, with gaps. */
export const sudsTexture = () =>
  canvasTexture("hotel:suds", 256, 256, (ctx) => {
    for (let i = 0; i < 150; i++) {
      const x = (i * 83.7) % 256;
      const y = (i * 47.3 + (i % 5) * 31) % 256;
      const r = 6 + ((i * 7) % 15);
      for (const dx of [0, -256, 256])
        for (const dy of [0, -256, 256]) {
          ctx.fillStyle = "rgba(244,252,255,0.75)";
          ctx.beginPath();
          ctx.arc(x + dx, y + dy, r, 0, 7);
          ctx.fill();
          ctx.strokeStyle = "rgba(150,205,240,0.7)";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
    }
  });

/** A notice, in the hotel's lettering: cream on green, edged with brass (or as asked). */
export function noticeTexture(key: string, w: number, h: number, lines: { text: string; size: number; colour?: string }[], back = "#1f5a63", edge = "#e2b355") {
  return canvasTexture(`hotel:notice:${key}`, w, h, (ctx) => {
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let y = (h - lines.reduce((a, l) => a + l.size * 1.2, 0)) / 2;
    for (const l of lines) {
      ctx.font = `${l.size}px ${faceOf("hotel")}`;
      ctx.fillStyle = l.colour ?? "#fff3d6";
      ctx.fillText(l.text, w / 2, y + l.size * 0.62, w - 44);
      y += l.size * 1.2;
    }
  });
}
export const unlit = (map: THREE.Texture) => new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false });

// ------------------------------------------------------------------ leisure

/** The dance floor from above: the wedding's half pink and the conference's blue, in checks. */
export const danceTexture = () =>
  canvasTexture("hotel:dance", 512, 512, (ctx) => {
    const n = 12;
    const s = 512 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const odd = (i + j) % 2;
        ctx.fillStyle = j >= n / 2 ? (odd ? "#ffd3df" : "#fff1f4") : odd ? "#9fc0ea" : "#d3e3f8";
        ctx.fillRect(i * s, j * s, s, s);
      }
    ctx.strokeStyle = "#e2b355";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(256, 256, 250, 0, 7);
    ctx.stroke();
  });
/** The bottom of the pool, through the water. */
export const poolTexture = () =>
  canvasTexture("hotel:pool", 256, 256, (ctx) => {
    ctx.fillStyle = "#45bcd8";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.ellipse(i * 64 + 32 + ((j * 23) % 20) - 10, j * 64 + 32, 24 + ((i * 7 + j * 5) % 9), 16 + ((i * 5 + j * 3) % 9), (i + j) * 0.7, 0, 7);
        ctx.stroke();
      }
  });
/** The ground under it all: the pool terrace, the spa's slate and the ballroom's boards. */
export const terraceTexture = () => tiled("terrace", "#e8dcc4", "#f0e6d0", "#d2c3a4", 2);
export const spaTexture = () => tiled("spa", "#5d8f8a", "#679a94", "#4e7f7a", 2);
export const boardsTexture = () =>
  canvasTexture("hotel:boards", 256, 256, (ctx) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = ["#7a4a36", "#83523c", "#744631", "#7f4e39"][(i * 3) % 4];
      ctx.fillRect(i * 32, 0, 31, 256);
      ctx.fillStyle = "#5f3828";
      ctx.fillRect(i * 32, (i * 97) % 256, 32, 3);
    }
  });

const laidOnce = new Map<string, THREE.Material>();
/** A texture laid so many times each way: the same material every time it's asked for (so what's covered in it can be drawn in one go). */
export const laid = (t: THREE.Texture, x = 1, y = 1) => {
  const key = `${t.uuid}|${x}|${y}`;
  let m = laidOnce.get(key);
  if (!m) laidOnce.set(key, (m = toonMap(repeated(t, x, y))));
  return m;
};

// ------------------------------------------------------------------ indoors: the walls, and what's on them

/** Wallpaper: two shades of a colour, and a pattern in a third. */
export const wallpaperTexture = (a: string, b: string, ink: string, pattern: "fans" | "stripe" | "sprig" | "stars" | "damask") =>
  canvasTexture(`hotel:paper:${pattern}${a}${b}${ink}`, 256, 256, (ctx) => {
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = ctx.fillStyle = b;
    if (pattern !== "fans") for (const x of [0, 128]) ctx.fillRect(x, 0, 64, 256);
    ctx.strokeStyle = ctx.fillStyle = ink;
    ctx.lineWidth = 3;
    if (pattern === "stripe") for (const x of [0, 64, 128, 192]) ctx.fillRect(x - 1, 0, 3, 256);
    if (pattern === "fans")
      for (let r = 0; r < 5; r++)
        for (let i = -1; i < 3; i++) {
          const [x, y] = [i * 128 + (r % 2) * 64 + 64, r * 64];
          ctx.fillStyle = r % 2 ? a : b;
          ctx.beginPath();
          ctx.arc(x, y, 62, Math.PI, 0);
          ctx.fill();
          for (const k of [60, 42, 24]) {
            ctx.beginPath();
            ctx.arc(x, y, k, Math.PI, 0);
            ctx.stroke();
          }
        }
    if (pattern === "sprig" || pattern === "stars" || pattern === "damask")
      for (const [x, y] of [[32, 40], [160, 40], [96, 168], [224, 168]]) {
        ctx.beginPath();
        if (pattern === "stars")
          for (let k = 0; k < 10; k++) {
            const [t, r] = [(k / 10) * Math.PI * 2 - Math.PI / 2, k % 2 ? 6 : 15];
            ctx.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r);
          }
        else if (pattern === "sprig") for (let k = 0; k < 5; k++) ctx.ellipse(x + Math.cos(k * 1.257) * 9, y + Math.sin(k * 1.257) * 9, 7, 7, 0, 0, 7);
        else {
          ctx.ellipse(x, y, 11, 26, 0, 0, 7);
          ctx.ellipse(x - 16, y + 12, 6, 15, 0.7, 0, 7);
          ctx.ellipse(x + 16, y + 12, 6, 15, -0.7, 0, 7);
        }
        ctx.fill();
      }
  });

export type View = "sea" | "sunrise" | "night" | "dusk" | "yard";
const SKIES: Record<View, [string, string, string]> = {
  sea: ["#5fb4ee", "#dff3fb", "#3fa3cd"],
  sunrise: ["#7fb6ea", "#ffc794", "#e39a7c"],
  night: ["#141a48", "#3f4a8c", "#26356e"],
  dusk: ["#4a4f9c", "#ff9f78", "#7a5a94"],
  yard: ["#8fc4ee", "#ffe3c8", "#c87354"],
};
/** What's out of a window: the sea, mostly. (It's why people come.) */
export const viewTexture = (view: View) =>
  canvasTexture(`hotel:view:${view}`, 232, 312, (ctx) => {
    const [top, low, sea] = SKIES[view];
    const sky = ctx.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, top);
    sky.addColorStop(1, low);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 232, 312);
    const disc = (x: number, y: number, r: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    };
    if (view === "night") {
      for (let i = 0; i < 34; i++) disc((i * 67.3) % 232, (i * 41.9) % 185, i % 5 ? 1.3 : 2.4, "#fff6d8");
      disc(166, 62, 22, "#fff6d8");
      disc(156, 56, 20, "#2a3268");
    } else if (view === "yard") {
      // The backs of the houses opposite.
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? "#b9674a" : "#c87354";
        ctx.fillRect(i * 62 - 8, 150 + (i % 2) * 16, 62, 170);
        ctx.fillStyle = "#6d5a68";
        ctx.fillRect(i * 62 - 10, 142 + (i % 2) * 16, 66, 12);
        ctx.fillRect(i * 62 + 8, 118 + (i % 2) * 16, 12, 26);
        ctx.fillStyle = "#ffe9b0";
        for (const y of [180, 236]) ctx.fillRect(i * 62 + 12, y + (i % 2) * 10, 22, 30);
      }
      return;
    } else {
      disc(view === "sea" ? 170 : 116, view === "sea" ? 56 : 196, view === "sea" ? 20 : 34, "#fff3c0");
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (const [x, y] of [[50, 70], [84, 78], [64, 60], [190, 118], [210, 124]]) disc(x, y, 16, "rgba(255,255,255,0.75)");
    }
    ctx.fillStyle = sea;
    ctx.fillRect(0, 204, 232, 108);
    ctx.fillStyle = view === "night" ? "rgba(255,246,216,0.4)" : "rgba(255,255,255,0.45)";
    for (let i = 0; i < 14; i++) ctx.fillRect((i * 53) % 200, 212 + i * 7, 14 + (i % 4) * 8, 2.5);
    // A boat, going nowhere in particular.
    ctx.fillStyle = "#fff6e6";
    ctx.beginPath();
    ctx.moveTo(66, 178);
    ctx.lineTo(66, 212);
    ctx.lineTo(90, 212);
    ctx.fill();
    ctx.fillStyle = "#b4342a";
    ctx.fillRect(48, 213, 42, 7);
  });

/** Six pictures for the corridors, all bought in the same afternoon. */
export const printTexture = (n: number) =>
  canvasTexture(`hotel:print:${n}`, n % 2 ? 192 : 256, n % 2 ? 256 : 192, (ctx) => {
    const [w, h] = n % 2 ? [192, 256] : [256, 192];
    const fill = (c: string, x: number, y: number, a: number, b: number) => ((ctx.fillStyle = c), ctx.fillRect(x, y, a, b));
    const disc = (c: string, x: number, y: number, a: number, b = a) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, 0, 0, 7);
      ctx.fill();
    };
    fill(["#bfe3ee", "#f3d9b0", "#ffd9a8", "#d8e8c8", "#8fb8d8", "#e8c8c0"][n], 0, 0, w, h);
    if (n === 0 || n === 4) {
      // The bay, and the same bay in the rain.
      fill(n ? "#4a7088" : "#49a8c8", 0, h * 0.55, w, h);
      fill(n ? "#c8b88a" : "#f2dca6", 0, h * 0.84, w, h);
      disc("#fff3c0", 200, 46, n ? 0 : 20);
      ctx.strokeStyle = "rgba(255,255,255,0.7)";
      if (n) for (let i = 0; i < 40; i++) ctx.strokeRect((i * 47) % w, (i * 31) % h, 0.5, 12);
      fill("#b4342a", 90, 104, 44, 8);
      fill("#fffaf0", 110, 64, 4, 40);
      fill("#fffaf0", 114, 68, 22, 28);
    } else if (n === 1) {
      // The founder's mother.
      disc("#5a3a50", w / 2, 236, 74, 80);
      disc("#f0b48c", w / 2, 116, 38, 46);
      disc("#d8d8e0", w / 2, 76, 42, 30);
      disc("#d8d8e0", w / 2, 42, 18);
      for (const s of [-14, 14]) disc("#2a2d38", w / 2 + s, 114, 4);
      fill("#a5543a", w / 2 - 12, 138, 24, 4);
    } else if (n === 2) {
      // The hotel, from its good side.
      fill("#8fb86a", 0, 150, w, 60);
      fill("#fff3d6", 50, 60, 156, 96);
      fill("#3f9c96", 44, 46, 168, 18);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) fill("#2f7f86", 62 + i * 24, 72 + j * 26, 12, 16);
    } else if (n === 3) {
      // Somebody's best ball.
      fill("#5fae5a", 0, 180, w, 80);
      disc("#3f8f4a", 96, 196, 50, 10);
      disc("#ffffff", 96, 160, 36);
      for (const [x, y] of [[84, 148], [104, 148], [94, 162], [112, 164], [82, 172]]) disc("#d5dee8", x, y, 4);
    } else {
      // A lighthouse.
      fill("#3f8fb0", 0, 190, w, 70);
      disc("#7a6a5a", 100, 214, 60, 22);
      for (let i = 0; i < 5; i++) fill(i % 2 ? "#ffffff" : "#d0453a", 80, 70 + i * 26, 40, 26);
      fill("#ffd25a", 86, 48, 28, 22);
      fill("#2a2d38", 80, 40, 40, 8);
    }
  });

/** The roof over the pool: glass, and a good deal of ironwork. */
export const glassRoofTexture = () =>
  canvasTexture("hotel:glassroof", 128, 128, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, "#a8d8f2");
    g.addColorStop(1, "#ffe0c0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = "#f4fbf8";
    ctx.fillRect(0, 0, 128, 8);
    ctx.fillRect(0, 0, 8, 128);
    ctx.fillRect(62, 0, 4, 128);
  });
