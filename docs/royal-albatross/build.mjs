// Draws the plan: node docs/royal-albatross/build.mjs  ->  index.html beside this file.
import { writeFileSync } from "node:fs";
import { HOLES, PARTS } from "./holes.mjs";
import { check, corners, extent, length, size, way } from "./check.mjs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const S = 18; // pixels to the foot
const n = (v) => +(v * S).toFixed(1);
const P = (pts) => pts.map(([x, z]) => `${n(x)},${n(z)}`).join(" ");

function shape(s, attr) {
  if (s.c) return `<circle cx="${n(s.c[0])}" cy="${n(s.c[1])}" r="${n(s.c[2])}" ${attr}/>`;
  if (s.b) return `<rect x="${n(s.b[0])}" y="${n(s.b[1])}" width="${n(s.b[2] - s.b[0])}" height="${n(s.b[3] - s.b[1])}" rx="4" ${attr}/>`;
  return s.l.length > 1 ? `<polyline points="${P(s.l)}" fill="none" stroke="#f4f0ff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>` : "";
}
const middle = (s) => (s.c ? [s.c[0], s.c[1]] : s.b ? [(s.b[0] + s.b[2]) / 2, (s.b[1] + s.b[3]) / 2] : s.l.length === 1 ? s.l[0] : [s.l[0][0] * 0.82 + s.l[1][0] * 0.18, s.l[0][1] * 0.82 + s.l[1][1] * 0.18]);

function draw(h, part) {
  const [x1, z1, x2, z2] = extent(h);
  const pad = 2.6;
  const west = Math.min(x1 - pad, ...h.set.map(([, s]) => (s.b ? s.b[0] - 0.4 : x1)));
  const vb = [west, z1 - 1.6, x2 - west + 3, z2 - z1 + 4.6];
  const base = Math.max(...h.floors.map((f) => f.y));
  // Lower floors are darker, and so are the parts only an ace goes over.
  const fill = (f) => {
    const c = f.look === "sea" ? "#2f6f8f" : f.look === "tread" ? "#8b6a4a" : part.colour;
    const k = Math.min(0.4, Math.max(0, base - f.y) * 0.03) + (f.risky ? 0.2 : 0);
    return `#${[1, 3, 5].map((i, j) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + [33, 18, 31][j] * k).toString(16).padStart(2, "0")).join("")}`;
  };
  const floor = (f, attr) => (f.box ? `<rect x="${n(f.box[0])}" y="${n(f.box[1])}" width="${n(f.box[2] - f.box[0])}" height="${n(f.box[3] - f.box[1])}" ${attr}/>` : f.ring ? `<circle cx="${n(f.ring[0])}" cy="${n(f.ring[1])}" r="${n(f.ring[2])}" ${attr}/>` : `<polygon points="${P(f.pts)}" ${attr}/>`);
  const wall = 'stroke="#5a2230" stroke-width="10" stroke-linejoin="round" fill="#5a2230"';
  const out = [];
  out.push(`<rect x="${n(vb[0])}" y="${n(vb[1])}" width="${n(vb[2])}" height="${n(vb[3])}" fill="#21121f"/>`);
  out.push(...h.floors.map((f) => floor(f, wall)));
  out.push(...h.floors.map((f) => floor(f, `fill="${fill(f)}"`)));
  for (const f of h.floors) {
    if (f.ramp) for (let z = f.box[1] + 0.5; z < f.box[3]; z += 1) out.push(`<path d="M${n(f.box[0] + 0.3)} ${n(z)}H${n(f.box[2] - 0.3)}" stroke="#21121f" stroke-width="1.5" opacity=".4"/>`);
  }
  for (const w of h.walls) out.push(`<polyline points="${P(w)}" fill="none" stroke="#5a2230" stroke-width="7" stroke-linecap="round"/>`);
  for (const g of h.gates ?? []) out.push(`<circle cx="${n(g[0])}" cy="${n(g[1])}" r="9" fill="${part.colour}" stroke="#ffd83d" stroke-width="2"/>`);
  const bends = corners(h);
  for (const { face: [a, b, c, d] } of bends) out.push(`<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="#21121f" stroke-width="11" opacity=".5"/><path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="#5ff0f5" stroke-width="7"/>`);
  for (const [a, b, c, d] of h.banks) out.push(`<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="#ff7a2f" stroke-width="7" stroke-linecap="round"/>`);
  for (const [, s] of h.set) out.push(shape(s, 'fill="#4b3a78" stroke="#f4f0ff" stroke-width="1.5" fill-opacity=".78"'));
  for (const [kind, pts] of h.ace) {
    let d = `M${P(pts).replace(/ /g, "L")}`;
    if (kind === "air" && pts.length > 2) {
      d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [a, b, c, e] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
        d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
      }
    }
    const dash = kind === "ride" ? 'stroke-dasharray="1 9"' : kind === "air" ? 'stroke-dasharray="14 8"' : "";
    out.push(`<path d="${d}" fill="none" stroke="#21121f" stroke-width="9" opacity=".5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffd83d" stroke-width="${kind === "ride" ? 6 : 5}" ${dash} stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  out.push(`<polyline points="${P(way(h))}" fill="none" stroke="#21121f" stroke-width="5" opacity=".35" stroke-linejoin="round"/><polyline points="${P(way(h))}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="9 7" stroke-linejoin="round"/>`);
  for (const [what, at] of h.crates ?? []) out.push(`<rect x="${n(at[0]) - 10}" y="${n(at[1]) - 10}" width="20" height="20" rx="3" fill="#ff7a2f" stroke="#fff" stroke-width="2"/><text x="${n(at[0]) + (at[0] < 7 ? 15 : 0)}" y="${n(at[1]) + (at[0] < 7 ? 5 : 26)}" text-anchor="${at[0] < 7 ? "start" : "middle"}" class="w">${what}</text>`);
  // Tee and cup.
  const beside = [h.ace[0][1][1], h.route[1], ...h.marks].some(([x, z]) => Math.abs(x - h.tee[0]) < 0.1 && z >= h.tee[1]);
  const [tx, tz] = h.tee.map(n), [cx, cz] = h.cup.map(n);
  out.push(`<circle cx="${tx}" cy="${tz}" r="7" fill="#fff" stroke="#21121f" stroke-width="2"/>${beside ? `<text x="${tx - 13}" y="${tz + 5}" text-anchor="end" class="w">Tee</text>` : `<text x="${tx}" y="${tz + 24}" text-anchor="middle" class="w">Tee</text>`}`);
  out.push(`<circle cx="${cx}" cy="${cz}" r="8" fill="#21121f" stroke="#fff" stroke-width="2"/><path d="M${cx} ${cz}v-34l20 8l-20 8" fill="#e8194f" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`);
  // Letters, and the ace's three moments.
  const seen = [];
  for (const [k, s, t] of h.set) {
    if (s.l && !t) continue;
    const [x, z] = middle(s);
    seen.push([x, z]);
    out.push(`<text x="${n(x)}" y="${n(z) + 6}" text-anchor="middle" class="k">${k}</text>`);
  }
  h.marks.forEach(([x, z], i) => {
    // Beside the spot it marks, on whichever side has room.
    const taken = [...seen, h.tee, h.cup];
    const spots = [[1.2, -1.1], [-1.2, -1.1], [1.2, 1.1], [-1.2, 1.1], [1.6, 0], [-1.6, 0], [0, 1.7], [0, -1.7]].map(([a, b]) => [x + a, z + b]);
    const best = spots.map((p) => [Math.min(2, ...taken.map((t) => Math.hypot(t[0] - p[0], t[1] - p[1]))) - (p[0] < x1 || p[0] > x2 || p[1] < z1 - 0.6 || p[1] > z2 + 0.4 ? 0.7 : 0), p]).sort((a, b) => b[0] - a[0])[0][1];
    seen.push(best);
    out.push(`<path d="M${n(x)} ${n(z)}L${n(best[0])} ${n(best[1])}" stroke="#ffd83d" stroke-width="2"/><circle cx="${n(best[0])}" cy="${n(best[1])}" r="12" fill="#ffd83d" stroke="#21121f" stroke-width="2"/><text x="${n(best[0])}" y="${n(best[1]) + 6}" text-anchor="middle" class="m">${i + 1}</text>`);
  });
  // The size of it.
  const [w, l] = size(h);
  const by = n(z2 + 1.7), rx = n(x2 + 1.5);
  out.push(`<g stroke="#fff" stroke-width="1.5" fill="none"><path d="M${n(x1)} ${by}H${n(x2)}M${n(x1)} ${by - 6}v12M${n(x2)} ${by - 6}v12"/><path d="M${rx} ${n(z1)}V${n(z2)}M${rx - 6} ${n(z1)}h12M${rx - 6} ${n(z2)}h12"/></g>`);
  const mx = n((x1 + x2) / 2), mz = n((z1 + z2) / 2);
  out.push(`<rect x="${mx - 26}" y="${by - 11}" width="52" height="22" fill="#21121f"/><text x="${mx}" y="${by + 6}" text-anchor="middle" class="w">${w} ft</text><g transform="translate(${rx} ${mz}) rotate(90)"><rect x="-26" y="-11" width="52" height="22" fill="#21121f"/><text y="6" text-anchor="middle" class="w">${l} ft</text></g>`);
  return `<svg viewBox="${vb.map(n).join(" ")}" role="img" aria-label="Hole ${h.n}, ${esc(h.name)}, from above: ${w} by ${l} feet, with the usual way round and the ace." style="aspect-ratio:${vb[2].toFixed(1)}/${vb[3].toFixed(1)}">${out.join("")}</svg>`;
}

const heights = (h) => {
  const ys = h.floors.map((f) => f.y);
  const up = Math.max(...ys) - Math.min(...ys);
  return h.n === 4 ? "falls 3 ft" : up >= 1 ? `${+up.toFixed(1)} ft between top and bottom` : "level";
};

function hole(h, part) {
  const [w, l] = size(h);
  const keys = h.set.filter(([, , t]) => t).map(([k, , t]) => `<li><b>${k}</b>${esc(t)}</li>`).join("");
  return `<article id="hole-${h.n}"><header><span class="no">${h.n}</span><div><h3>${esc(h.name)}</h3><p class="intro">${esc(h.intro)}</p></div><p class="dims"><b>Par ${h.par}</b><span>${w} × ${l} ft</span><span>${Math.round(length(way(h)))} ft the usual way</span><span>${heights(h)}</span></p></header>
<div class="two"><figure><div class="scroll">${draw(h, part)}</div><ul class="keys">${keys}</ul></figure>
<div class="words"><p>${esc(h.place)}</p><h4>The usual way</h4><p>${esc(h.way)}</p>
<div class="ace"><h4>The ace: ${esc(h.aceName)}</h4><ol>${h.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="needs">${h.needs.map((x) => `<span>${esc(x)}</span>`).join("")}</p></div>
<dl><dt>If you miss</dt><dd>${esc(h.miss)}</dd><dt>Messing with the others</dt><dd>${esc(h.mess)}</dd><dt>What you can see from it</dt><dd>${esc(h.view)}</dd></dl></div></div></article>`;
}

/** The building, sliced down the middle: street on the left, stage on the right. */
function cutaway() {
  const flags = { 1: [52, 318], 2: [118, 318], 3: [178, 262], 4: [292, 330], 5: [262, 214], 6: [404, 372], 7: [470, 318], 8: [512, 318], 9: [554, 318], 10: [664, 318], 11: [664, 244], 12: [664, 170], 13: [520, 410], 14: [470, 278], 15: [512, 278], 16: [482, 116], 17: [556, 146], 18: [554, 278] };
  const seats = Array.from({ length: 11 }, (_, i) => `<path d="M${226 + i * 14} ${337 + i * 2.2}v-13q0-4 5-4v17" fill="#e8194f"/>`).join("");
  const circle = Array.from({ length: 5 }, (_, i) => `<path d="M${212 + i * 14} ${222 + i * 4}v-12q0-4 5-4v16" fill="#e8194f"/>`).join("");
  return `<svg viewBox="0 0 760 460" role="img" aria-label="The theatre cut down the middle, from the street on the left to the stage and backstage on the right, with each of the 18 holes where it stands.">
<rect width="760" height="460" fill="#4a0c22"/><circle cx="66" cy="74" r="30" fill="#ffe9ad"/><circle cx="78" cy="66" r="26" fill="#4a0c22"/>
<path d="M0 340H760V460H0Z" fill="#2c0916"/>
<path d="M92 340V170L150 140H400V58H608V120H724V340Z" fill="#8e1a38"/>
<path d="M92 170L150 140H400V58H608V120H724" fill="none" stroke="#ffd83d" stroke-width="4" stroke-linejoin="round"/>
<path d="M100 340V176L152 149H200V340Z" fill="#f3b9b0"/><path d="M206 340V149H396V384H372V356Z" fill="#c23a52"/>
<path d="M404 340V66H600V340Z" fill="#2f1c46"/><path d="M608 340V128H716V340Z" fill="#a9bfe4"/>
<path d="M404 348H600V438H404Z" fill="#74502f"/><path d="M374 356V396H400V348" fill="#1f0a14"/><rect x="374" y="392" width="30" height="6" fill="#d9a04e"/>
<path d="M206 340L372 358V366H206Z" fill="#5d1226"/>${seats}
<path d="M206 232L292 246V256L206 250Z" fill="#ffd83d"/>${circle}
<path d="M100 292H146L178 262H200" fill="none" stroke="#8e1a38" stroke-width="7"/><path d="M150 152V196" stroke="#8e1a38" stroke-width="2"/><path d="M130 200q20 26 40 0z" fill="#ffd83d"/><path d="M134 198v-9M143 198v-9M157 198v-9M166 198v-9" stroke="#8e1a38" stroke-width="3"/>
<path d="M22 262H100V276H22Z" fill="#ffd83d"/><path d="M28 276v5M40 276v5M52 276v5M64 276v5M76 276v5M88 276v5" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<path d="M404 88H600M404 180H600" stroke="#c9a06a" stroke-width="5"/><path d="M440 90v66M462 90v96M532 90v74" stroke="#e9dfff" stroke-width="1.5"/><path d="M470 184h66v26h-66z" fill="#7fc4a4"/><path d="M432 156h16v18q-8 7-16 0z" fill="#c9a06a"/>
<path d="M588 92L560 118L590 144L562 172" fill="none" stroke="#c9a06a" stroke-width="6" stroke-linejoin="round"/>
<path d="M404 216q44 50 6 124h-6z" fill="#e8194f"/><path d="M600 216q-40 50-6 124h6z" fill="#e8194f"/><path d="M404 212H600v14q-16 15-32 0q-17 15-33 0q-16 15-33 0q-16 15-33 0q-16 15-33 0q-16 15-36 0z" fill="#ff5277"/>
<path d="M608 268H716M608 196H716" stroke="#4a5f92" stroke-width="5"/><path d="M628 340v-44h20v44M682 340v-44h20v44" fill="#4a5f92"/>
<path d="M430 438v-88M476 438v-88M566 438v-88M590 438v-88" stroke="#a97a4b" stroke-width="6"/>
<g fill="#f4f0ff"><path d="M286 118q-36-34-92-24q44 6 70 38q-16 4-24 14q30 4 50-8q10 12 34 10q-4-12-14-18q34-24 80-16q-48-30-90 0q-8-8-14 4z"/><ellipse cx="300" cy="134" rx="30" ry="11"/><circle cx="332" cy="127" r="10"/><path d="M340 122l24 7l-24 5z" fill="#ffb03a"/><circle cx="335" cy="125" r="2.2" fill="#21121f"/></g>
${Object.entries(flags).map(([k, [x, y]]) => `<a href="#hole-${k}" aria-label="Hole ${k}"><circle cx="${x}" cy="${y}" r="15" fill="#ffd83d" stroke="#21121f" stroke-width="2.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="m big">${k}</text></a>`).join("")}
</svg>`;
}

const problems = HOLES.flatMap((h) => check(h).map((b) => `${h.n}: ${b}`));
if (problems.length) throw new Error(problems.join("\n"));
const par = HOLES.reduce((a, h) => a + h.par, 0);
const pars = [["Wild West", 61], ["The Pub", 61], ["Haunted Mansion", 70], ["Mulligan's Island", 79], ["The Royal Albatross", par]];
const third = [0, 6, 12].map((i) => Math.round(HOLES.slice(i, i + 6).reduce((a, h) => a + length(way(h)), 0) / 6));

const QUESTIONS = [
  ["Is a theatre the right world?", "The README has a Space Station pencilled in as a later course. I've planned this one ahead of it. The other way round is fine too, but the holes would be different."],
  ["Hardest of all five, or just harder than the mansion?", `You mentioned both. I've aimed for hardest of all, at par ${par}. If you'd like it nearer the mansion, I'd widen the timing windows and drop one step from the aces on 13 to 18.`],
  ["Can an ace need working out again each round?", "On 10 and 12 the right door or bridge changes each round, and 13's traps go in a new order, so you can't learn one line and repeat it. The alternative is to fix them."],
  ["How hard should a missed ace hurt?", "As drawn it varies: some misses only cost you the putt, some are out of bounds, and a few send you back to the tee. I can soften them all to losing the putt."],
  ["How mean should the multiplayer tricks be?", "Each hole has one thing any player can set off with their ball on any turn. I'd limit it to once per player per hole, and a Shield would block it."],
  ["Is it all right for one stage to hold six holes?", "7, 8, 9, 14, 15 and 18 share the stage, with the set changed each time, the way a show works. You'd see the last set being pushed into the wings. The mansion and the island never reuse a spot."],
];

writeFileSync(new URL("./index.html", import.meta.url), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>The Royal Albatross plan</title>
<meta name="claude:search" content="A design plan for an 18-hole fantasy minigolf course set in a Victorian theatre on opening night. Each hole has a top-down drawing with dimensions, the usual way round, the hole-in-one trick, set pieces and multiplayer mischief. Crimson and yellow playbill look, with a cutaway of the building; a game level design document.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Limelight&family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#1c0b14);--ink:light-dark(#2a0f1a,#fbeef1);--soft:light-dark(#fbe3e6,#371422);--red:light-dark(#a3123a,#ff8aa3);--rule:light-dark(#e3b6bf,#5d2a3a)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Rubik,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,.no{font-family:Limelight,Georgia,serif;font-weight:400;line-height:1.08;margin:0;text-wrap:balance}
h1{font-size:clamp(34px,6vw,52px)}h2{font-size:clamp(28px,4vw,40px)}h3{font-size:clamp(24px,3vw,32px)}
h4{margin:20px 0 4px;font-size:16px;color:var(--red)}p{margin:0 0 10px;max-width:68ch}
.band{padding:clamp(28px,4vw,56px) max(5vw,16px)}.in{max-width:1240px;margin:auto}
.top{background:#4a0c22;color:#fff}.top .in{display:grid;gap:24px;grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:center}
.top p{font-size:17px}.scroll{overflow-x:auto}.top svg{display:block;width:100%;min-width:560px;height:auto;border-radius:10px}
a:focus-visible{outline:3px solid #ffd83d;outline-offset:2px}
svg text{font-family:Rubik,system-ui,sans-serif}.w{fill:#fff;font-size:15px;font-weight:500;paint-order:stroke;stroke:#21121f;stroke-width:4px}
.k{fill:#fff;font-size:17px;font-weight:700;paint-order:stroke;stroke:#21121f;stroke-width:4px}.m{fill:#21121f;font-size:16px;font-weight:700}
.rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:8px 40px}.pairs{grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))}.rules h4{font-size:18px;margin-top:12px}
.bars{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 14px;align-items:center;margin:14px 0 0;max-width:760px}
.bars i{display:block;height:30px;background:var(--rule);font-style:normal;font-weight:700;padding:3px 10px;text-align:right}.bars i.me{background:#a3123a;color:#fff}
.part{color:#21121f}.part .in{display:flex;flex-wrap:wrap;gap:6px 24px;align-items:baseline;justify-content:space-between}.part.band{padding-block:20px}
.key{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0;font-size:14px;font-weight:500;max-width:none}.key svg{width:34px;height:12px;margin-right:6px;vertical-align:-1px;background:#21121f;border-radius:3px}
article{padding-block:clamp(26px,4vw,48px)}article+article{border-top:2px solid var(--rule)}
article header{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 18px;align-items:center;margin-bottom:18px}
.no{font-size:clamp(44px,7vw,72px);color:var(--red);min-width:1.1em}.intro{margin:4px 0 0;font-size:17px;font-style:italic}
.dims{display:flex;flex-direction:column;align-items:flex-end;margin:0;font-size:15px}.dims b{font-size:20px}
.two{display:grid;grid-template-columns:minmax(0,11fr) minmax(0,9fr);gap:28px 36px;align-items:start}
figure{margin:0}figure svg{display:block;width:100%;max-height:820px;border-radius:8px;background:#21121f}
.keys{list-style:none;margin:12px 0 0;padding:0;columns:2;column-gap:24px;font-size:14px;line-height:1.4}.keys li{break-inside:avoid;padding:3px 0 3px 24px;position:relative}.keys b{position:absolute;left:0;color:var(--red)}
.ace{background:#ffd83d;color:#21121f;padding:14px 18px;margin:18px 0;border-radius:8px}.ace h4{margin:0 0 6px;color:#21121f;font-size:18px}.ace ol{margin:0;padding-left:1.3em}.ace li{margin-bottom:6px}.ace li::marker{font-weight:700}
.needs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}.needs span{background:#21121f;color:#fff;border-radius:4px;padding:2px 9px;font-size:13px}
dl{margin:0}dt{font-weight:700;color:var(--red);margin-top:10px}dd{margin:0}
.ask{background:#a3123a;color:#fff}.ask ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:18px 40px;padding:0 0 0 1.2em;margin:20px 0 0}.ask b{font-size:18px}.ask li::marker{font-weight:700}
@media(max-width:860px){.top .in,.two{grid-template-columns:minmax(0,1fr)}article header{grid-template-columns:auto minmax(0,1fr)}.dims{grid-column:1/-1;flex-flow:row wrap;gap:2px 16px;align-items:baseline}}
@media(max-width:560px){.keys{columns:1}figure svg{min-width:500px}}
</style></head><body>
<header class="band top"><div class="in"><div><h1>The Royal Albatross</h1><p style="margin-top:14px">A fifth course: one theatre, one opening night, and everything going wrong. You queue on the pavement, get through the foyer and over the seats, play three acts on the stage, and go under it, behind it and up above it before the finale.</p><p>18 holes, par ${par}. Every number on the drawing is a hole, standing where it really is in the building.</p></div><div class="scroll" tabindex="0" aria-label="The theatre, cut down the middle">${cutaway()}</div></div></header>
<section class="band"><div class="in"><h2>How the course works</h2><div class="rules pairs">
<div><h4>Everything runs on cues</h4><p>In a theatre a red light means stand by and green means go. Every timed set piece has a warning like that, built into the scene: a shout, a drum, a lamp, a flag. You can always work out when, if you're watching.</p></div>
<div><h4>Aces ask for more than one thing</h4><p>Each needs three things to go right, and most from hole 10 on need four or more. Whatever helps you only does it for a first putt, as in the mansion, and the game never says it's there.</p></div>
<div><h4>The usual way is plain to see</h4><p>You can always see where to go next. All ${HOLES.reduce((a, h) => a + corners(h).length, 0)} bends have a small bank tucked into the outside corner. Play off it to go round in one, or keep inside it and take the bend in two. It gets longer, not vaguer: about ${third[0]} ft a hole on 1 to 6, ${third[1]} on 7 to 12 and ${third[2]} on 13 to 18.</p></div>
<div><h4>Three aces need a power-up</h4><p>Ballgrow on 11, Spring on 16 and Fire on 18, from a crate on the way that always holds the same thing. Everywhere else, crates are extras.</p></div>
</div><h4 style="margin-top:26px">Par, next to the other courses</h4><div class="bars">${pars.map(([k, v]) => `<span>${esc(k)}</span><i class="${v === par ? "me" : ""}" style="width:${Math.round((v / par) * 100)}%">${v}</i>`).join("")}</div><p style="margin-top:12px;font-size:14px">Pars as they are in the game today. Pull request 58, still open, lowers the island to 73.</p></div></section>
${PARTS.map((p) => `<section><div class="band part" style="background:${p.colour}"><div class="in"><h2>${esc(p.name)}</h2><p class="key"><span><svg viewBox="0 0 34 12"><path d="M2 6H32" stroke="#fff" stroke-width="3" stroke-dasharray="7 4"/></svg>Usual way</span><span><svg viewBox="0 0 34 12"><path d="M2 6H32" stroke="#ffd83d" stroke-width="4"/></svg>Ace, your putt</span><span><svg viewBox="0 0 34 12"><path d="M4 6H32" stroke="#ffd83d" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round"/></svg>Ace, carried</span><span><svg viewBox="0 0 34 12"><path d="M2 6H32" stroke="#ffd83d" stroke-width="4" stroke-dasharray="11 5"/></svg>Ace, in the air</span><span><svg viewBox="0 0 34 12"><path d="M4 6H30" stroke="#ff7a2f" stroke-width="6" stroke-linecap="round"/></svg>Bank for the ace</span><span><svg viewBox="0 0 34 12"><path d="M4 6H30" stroke="#5ff0f5" stroke-width="6"/></svg>Bank round a bend</span></p></div></div>
<div class="band" style="padding-block:0"><div class="in">${p.holes.map((k) => hole(HOLES[k - 1], p)).join("")}</div></div></section>`).join("")}
<section class="band ask" id="questions"><div class="in"><h2>Questions for you</h2><ol>${QUESTIONS.map(([q, t]) => `<li><b>${esc(q)}</b><p>${esc(t)}</p></li>`).join("")}</ol></div></section>
<section class="band"><div class="in"><h2>Before it's built</h2><div class="rules">
<div><h4>What's been checked</h4><p>Every usual way stays on the course and clear of its walls, with a bank at each bend that's out of the ace's way. Every bank shot comes off at a true angle, and every opening putt is within full power, using the game's own rolling and bounce numbers. The moving set pieces haven't been tried in the real physics, so times, speeds and pars will shift in testing.</p></div>
<div><h4>What the game can't do yet</h4><p>A tiny ball (5), a giant ball that pops back to size (11), a floor that runs backwards (14), a light that knows you're in it (15) and points that remember the last ball (17). 14 and 15 are the riskiest, so I'd try those two first.</p></div>
<div><h4>Closest to what you have</h4><p>16 is a Spring jump off an edge, like Trade Winds. 18 uses Fire, like Burning Bridges, but to light things in a row. If either feels too close, those are the ones to change.</p></div>
</div></div></section>
</body></html>
`);
console.log("index.html written");
