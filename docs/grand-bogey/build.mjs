// Draws the plan: node docs/grand-bogey/build.mjs  ->  index.html beside this file.
// (Run odds.mjs first if a hole has changed: the figures come from the odds.json it writes.)
import { readFileSync, writeFileSync } from "node:fs";
import { HOLES, PARTS } from "./holes.mjs";
import { check, corners, extent, length, size, way } from "../royal-albatross/check.mjs";

const ODDS = JSON.parse(readFileSync(new URL("./odds.json", import.meta.url), "utf8"));
const pc = (p) => Math.round(p * 100);
const COST = (h) => (h.cost >= 2 ? "A putt and a penalty" : h.cost > 1.05 ? "A putt, and often a penalty" : h.cost < 0.9 ? "Not quite a whole putt" : "One putt");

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
    const c = part.colour;
    const k = Math.min(0.4, Math.max(0, base - f.y) * 0.03) + (f.risky ? 0.2 : 0);
    return `#${[1, 3, 5].map((i, j) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - k) + [11, 47, 54][j] * k).toString(16).padStart(2, "0")).join("")}`;
  };
  const floor = (f, attr) => (f.box ? `<rect x="${n(f.box[0])}" y="${n(f.box[1])}" width="${n(f.box[2] - f.box[0])}" height="${n(f.box[3] - f.box[1])}" ${attr}/>` : f.ring ? `<circle cx="${n(f.ring[0])}" cy="${n(f.ring[1])}" r="${n(f.ring[2])}" ${attr}/>` : `<polygon points="${P(f.pts)}" ${attr}/>`);
  const wall = 'stroke="#6e3f25" stroke-width="10" stroke-linejoin="round" fill="#6e3f25"';
  const out = [];
  out.push(`<rect x="${n(vb[0])}" y="${n(vb[1])}" width="${n(vb[2])}" height="${n(vb[3])}" fill="#0b2f36"/>`);
  out.push(...h.floors.map((f) => floor(f, wall)));
  out.push(...h.floors.map((f) => floor(f, `fill="${fill(f)}"`)));
  for (const f of h.floors) {
    if (f.ramp) for (let z = f.box[1] + 0.5; z < f.box[3]; z += 1) out.push(`<path d="M${n(f.box[0] + 0.3)} ${n(z)}H${n(f.box[2] - 0.3)}" stroke="#0b2f36" stroke-width="1.5" opacity=".4"/>`);
  }
  for (const w of h.walls) out.push(`<polyline points="${P(w)}" fill="none" stroke="#6e3f25" stroke-width="7" stroke-linecap="round"/>`);
  for (const g of h.gates ?? []) out.push(`<circle cx="${n(g[0])}" cy="${n(g[1])}" r="9" fill="${part.colour}" stroke="#ffd166" stroke-width="2"/>`);
  const bends = corners(h);
  for (const { face: [a, b, c, d] } of bends) out.push(`<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="#0b2f36" stroke-width="11" opacity=".5"/><path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="#5ff0f5" stroke-width="7"/>`);
  for (const [a, b, c, d] of h.banks) out.push(`<path d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}" stroke="#ff7a2f" stroke-width="7" stroke-linecap="round"/>`);
  for (const [, s] of h.set) out.push(shape(s, 'fill="#2f5f86" stroke="#f4f0ff" stroke-width="1.5" fill-opacity=".78"'));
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
    out.push(`<path d="${d}" fill="none" stroke="#0b2f36" stroke-width="9" opacity=".5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ffd166" stroke-width="${kind === "ride" ? 6 : 5}" ${dash} stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  out.push(`<polyline points="${P(way(h))}" fill="none" stroke="#0b2f36" stroke-width="5" opacity=".35" stroke-linejoin="round"/><polyline points="${P(way(h))}" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="9 7" stroke-linejoin="round"/>`);
  for (const [what, at] of h.crates ?? []) out.push(`<rect x="${n(at[0]) - 10}" y="${n(at[1]) - 10}" width="20" height="20" rx="3" fill="#ff7a2f" stroke="#fff" stroke-width="2"/>${h.n === 13 ? `<text x="${n(at[0]) - 40}" y="${n(at[1]) - 8}" text-anchor="end" class="w">${what}</text>` : `<text x="${n(at[0])}" y="${n(at[1]) - 16}" text-anchor="middle" class="w">${what}</text>`}`);
  // Tee and cup.
  const beside = h.n !== 13 && [h.ace[0][1][1], h.route[1], ...h.marks].some(([x, z]) => Math.abs(x - h.tee[0]) < 0.6 && z >= h.tee[1]);
  const [tx, tz] = h.tee.map(n), [cx, cz] = h.cup.map(n);
  out.push(`<circle cx="${tx}" cy="${tz}" r="7" fill="#fff" stroke="#0b2f36" stroke-width="2"/>${beside ? `<text x="${tx - 13}" y="${tz + 5}" text-anchor="end" class="w">Tee</text>` : `<text x="${tx + (h.n === 13 ? 24 : 0)}" y="${tz + (h.n === 13 ? 5 : 24)}" text-anchor="middle" class="w">Tee</text>`}`);
  out.push(`<circle cx="${cx}" cy="${cz}" r="8" fill="#0b2f36" stroke="#fff" stroke-width="2"/><path d="M${cx} ${cz}v-34l20 8l-20 8" fill="#f0654a" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`);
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
    out.push(`<path d="M${n(x)} ${n(z)}L${n(best[0])} ${n(best[1])}" stroke="#ffd166" stroke-width="2"/><circle cx="${n(best[0])}" cy="${n(best[1])}" r="12" fill="#ffd166" stroke="#0b2f36" stroke-width="2"/><text x="${n(best[0])}" y="${n(best[1]) + 6}" text-anchor="middle" class="m">${i + 1}</text>`);
  });
  // The size of it.
  const [w, l] = size(h);
  const by = n(z2 + 1.7), rx = n(x2 + 1.5);
  out.push(`<g stroke="#fff" stroke-width="1.5" fill="none"><path d="M${n(x1)} ${by}H${n(x2)}M${n(x1)} ${by - 6}v12M${n(x2)} ${by - 6}v12"/><path d="M${rx} ${n(z1)}V${n(z2)}M${rx - 6} ${n(z1)}h12M${rx - 6} ${n(z2)}h12"/></g>`);
  const mx = n((x1 + x2) / 2), mz = n((z1 + z2) / 2);
  out.push(`<rect x="${mx - 26}" y="${by - 11}" width="52" height="22" fill="#0b2f36"/><text x="${mx}" y="${by + 6}" text-anchor="middle" class="w">${w} ft</text><g transform="translate(${rx} ${mz}) rotate(90)"><rect x="-26" y="-11" width="52" height="22" fill="#0b2f36"/><text y="6" text-anchor="middle" class="w">${l} ft</text></g>`);
  return `<svg viewBox="${vb.map(n).join(" ")}" role="img" aria-label="Hole ${h.n}, ${esc(h.name)}, from above: ${w} by ${l} feet, with the usual way round and the ace." style="aspect-ratio:${vb[2].toFixed(1)}/${vb[3].toFixed(1)}">${out.join("")}</svg>`;
}

const heights = (h) => {
  const ys = h.floors.map((f) => f.y);
  const up = Math.max(...ys) - Math.min(...ys);
  return up >= 1 ? `${+up.toFixed(1)} ft between top and bottom` : "level";
};

/** What it's worth, next to what it risks. */
const stakes = (h) => {
  const o = ODDS[h.n];
  return `<div class="stakes"><p><b>${o.usual.toFixed(1)}</b>strokes the usual way, on average</p><p><b>1 in ${Math.round(1 / o.careful)}</b>aces for a careful player</p><p><b>${pc(o.sharp)}%</b>once you've practised it</p><p class="long"><b>${COST(h)}</b>is what a miss costs</p></div>`;
};

function hole(h, part) {
  const [w, l] = size(h);
  const keys = h.set.filter(([, , t]) => t).map(([k, , t]) => `<li><b>${k}</b>${esc(t)}</li>`).join("");
  return `<article id="hole-${h.n}"><header><span class="no">${h.n}</span><div><h3>${esc(h.name)}</h3><p class="intro">${esc(h.intro)}</p></div><p class="dims"><b>Par ${h.par}</b><span>Key at ${h.stars} stars</span><span>${w} × ${l} ft</span><span>${Math.round(length(way(h)))} ft the usual way</span><span>${heights(h)}</span>${h.built ? "<b>Built</b>" : ""}</p></header>
<div class="two"><figure><div class="scroll" tabindex="0" aria-label="Drawing of hole ${h.n}">${draw(h, part)}</div><ul class="keys">${keys}</ul></figure>
<div class="words"><p>${esc(h.place)}</p><h4>The usual way</h4><p>${esc(h.way)}</p>
<div class="ace"><h4>The ace: ${esc(h.aceName)}</h4><ol>${h.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="needs">${h.needs.map((x) => `<span>${esc(x)}</span>`).join("")}</p></div>
${stakes(h)}
<dl><dt>If you miss</dt><dd>${esc(h.miss)}</dd><dt>Messing with the others</dt><dd>${esc(h.mess)}</dd><dt>What you can see from it</dt><dd>${esc(h.view)}</dd></dl></div></div></article>`;
}

/** The hotel from the front, cut open: which floor each hole's on. */
function cutaway() {
  const at = { 1: [120, 492], 2: [250, 512], 3: [370, 512], 4: [330, 432], 5: [215, 432], 6: [445, 432], 7: [250, 357], 8: [345, 357], 9: [440, 357], 10: [640, 452], 11: [440, 304], 12: [300, 304], 13: [345, 257], 14: [517, 214], 15: [212, 214], 16: [345, 152], 17: [345, 82], 18: [160, 330] };
  const win = (x, y, on) => `<rect x="${x}" y="${y}" width="16" height="24" rx="8" fill="${on ? "#ffd166" : "#0e4d55"}"/>`;
  const row = (y, x1, x2, seed) => Array.from({ length: Math.floor((x2 - x1) / 30) }, (_, i) => win(x1 + i * 30, y, (i * 7 + seed) % 3 !== 0)).join("");
  return `<svg viewBox="0 0 760 560" role="img" aria-label="The hotel on the seafront, cut open to show where each of the 18 holes is: 1 to 3 below ground, 4 to 6 in the lobby, 7 to 9 in the bedrooms, 10 at the pool outside, 11 to 15 on the upper floors, 16 in the penthouse, 17 on the roof, and 18 all the way down.">
<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0654a"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient></defs>
<rect width="760" height="560" fill="url(#sky)"/><circle cx="640" cy="250" r="66" fill="#fff1cf"/>
<path d="M0 332H760V470H0Z" fill="#3a98a0"/><path d="M590 346h100M560 362h150M604 378h70M20 352h70M40 372h60" stroke="#fff1cf" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<path d="M0 462H760V560H0Z" fill="#8a4b32"/><path d="M0 462H760V472H0Z" fill="#f6dcae"/>
<path d="M180 462V236H214V190H268V118H424V190H476V236H510V462Z" fill="#fff6e3"/><path d="M424 118V190H476V236H510V462H478V244H448V198H398V118Z" fill="#efcfa8"/>
<path d="M172 236H214M476 236H518M206 190H268M424 190H484M260 118H432" stroke="#0e4d55" stroke-width="8" stroke-linecap="round"/>
${row(130, 282, 330, 1)}${row(130, 372, 420, 2)}${row(201, 232, 470, 4)}${row(291, 200, 270, 5)}${row(291, 340, 420, 3)}${row(291, 470, 505, 1)}${row(345, 200, 235, 3)}${row(345, 282, 330, 4)}${row(345, 376, 420, 5)}${row(345, 470, 505, 6)}
<path d="M186 246H504V270H186Z" fill="#c9793f"/><path d="M186 254H504M186 262H504M200 246v8M230 246v8M260 246v8M290 246v8M320 246v8M380 246v8M410 246v8M440 246v8M470 246v8M215 254v8M245 254v8M275 254v8M305 254v8M385 254v8M415 254v8M445 254v8M475 254v8M200 262v8M230 262v8M260 262v8M290 262v8M320 262v8M380 262v8M410 262v8M440 262v8M470 262v8" stroke="#a65d2c" stroke-width="2"/>
<path d="M180 398H510V462H180Z" fill="#0e4d55"/><path d="M186 404H504V462H186Z" fill="#ffe3a6"/><path d="M194 462v-52h42v52z" fill="#8a4b32"/><path d="M215 410v52" stroke="#ffd166" stroke-width="3"/><path d="M300 462v-18h62v18z" fill="#f0654a"/><path d="M408 462v-14h76v14z" fill="#3a98a0"/>
<path d="M168 398h176l-10 16H178z" fill="#f0654a"/>
<text x="345" y="393" text-anchor="middle" style="font-family:Righteous,sans-serif;font-size:17px;fill:#0e4d55">The Grand Bogey</text>
<path d="M190 480H440V544H190Z" fill="#fff6e3"/><path d="M310 480v64" stroke="#8a4b32" stroke-width="5"/><circle cx="286" cy="516" r="17" fill="#3a98a0" stroke="#0e4d55" stroke-width="4"/><path d="M398 500h32v36h-32z" fill="#c9793f"/><path d="M60 478h118v46H60z" fill="#d7a77f"/><path d="M76 500h26v18H76z" fill="#fff6e3"/>
<path d="M164 124L160 176L150 214L166 252L150 290L166 330L150 370L166 410L174 446" fill="none" stroke="#0e4d55" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/><path d="M164 124L160 176L150 214L166 252L150 290L166 330L150 370L166 410L174 446" fill="none" stroke="#c7dfe0" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><path d="M164 124L262 122" stroke="#0e4d55" stroke-width="6"/>
<path d="M518 170v48M542 170v48" stroke="#0e4d55" stroke-width="2"/><path d="M510 218h42v8h-42z" fill="#f0654a"/>
<path d="M560 462h168v26q-84 16-168 0z" fill="#58c7c9"/><path d="M578 474q14-6 28 0t28 0t28 0t28 0" fill="none" stroke="#fff6e3" stroke-width="3"/><path d="M716 462v-62l-34 14l30 14l-34 14l26 20" fill="none" stroke="#ffd166" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M296 116h98" stroke="#ffd166" stroke-width="6"/><path d="M302 60q0-22 40-22t44 20l44 4v7l-46 5q-6 14-44 14t-38-28z" fill="#0e4d55"/><path d="M308 58q4-13 28-13v15z" fill="#c7dfe0"/><path d="M262 30H422M342 30v10M426 54v24" stroke="#0e4d55" stroke-width="4" stroke-linecap="round"/><path d="M312 100h66M326 86l-6 14M364 86l6 14" stroke="#0e4d55" stroke-width="4" stroke-linecap="round"/>
${Object.entries(at).map(([k, [x, y]]) => `<a href="#hole-${k}" aria-label="Hole ${k}"><circle cx="${x}" cy="${y}" r="15" fill="#ffd166" stroke="#0b2f36" stroke-width="2.5"/><text x="${x}" y="${y + 6}" text-anchor="middle" class="m">${k}</text></a>`).join("")}
</svg>`;
}

const problems = HOLES.flatMap((h) => [...check(h), ...ODDS[h.n].bad].map((b) => `${h.n}: ${b}`));
if (problems.length) throw new Error(problems.join("\n"));
const par = HOLES.reduce((a, h) => a + h.par, 0);
const sum = (f) => HOLES.reduce((a, h) => a + f(h), 0);
const pars = [["The Pub", 61], ["Wild West", 62], ["Haunted Mansion", 70], ["Mulligan's Island", 73], ["One Small Putt", 74], ["The Grand Bogey", par], ["The Royal Albatross", 87]];
const bends = sum((h) => corners(h).length);
const usual = sum((h) => ODDS[h.n].usual);
const range = (k, f) => { const v = HOLES.map((h) => f(ODDS[h.n][k])); return [Math.min(...v), Math.max(...v)]; };
const [s1, s2] = range("sharp", pc), [c1, c2] = range("careful", pc);

const QUESTIONS = [
  ["Is 240 stars right for the last key?", "There are 324 on the other six courses and 54 here. Getting par on every hole everywhere is about a third of the total, so the last few keys need some clean rounds and birdies too. If you'd like more people to see the end of it, I'd make it 200."],
  ["Are the aces hard enough?", `A careful player gets one of these about ${c1} to ${c2}% of the time, and a practised one ${s1} to ${s2}%. The ones further up are harder. I can make them all meaner, but much below a third with practice and they stop being worth going for.`],
  ["Is one really costly miss all right?", "Falling off the ledge on 14 always costs a penalty. The pool on 10 and the minibar on 9 often do. Everywhere else a miss costs you the putt and that's all."],
  ["Can one player's key let everybody in?", "In a game with friends, I'd let anyone's key open the hole for the whole group, so nobody's left in the corridor. The stars you earn there would still be your own."],
];

const bar = (h) => { const o = ODDS[h.n]; return `<a href="#hole-${h.n}"><b>${h.n}</b><span class="nm">${esc(h.name)}</span><span class="tr"><i class="s" style="width:${pc(o.sharp) * 1.75}%"></i><i class="c" style="width:${pc(o.careful) * 1.75}%"></i><em style="left:${pc(o.sharp) * 1.75}%">${pc(o.sharp)}%</em></span><span class="ct">${COST(h)}</span></a>`; };
const legend = `<p class="key"><span><svg viewBox="0 0 34 12"><path d="M2 6H32" stroke="#fff" stroke-width="3" stroke-dasharray="7 4"/></svg>Usual way</span><span><svg viewBox="0 0 34 12"><path d="M2 6H32" stroke="#ffd166" stroke-width="4"/></svg>Ace, your putt</span><span><svg viewBox="0 0 34 12"><path d="M4 6H32" stroke="#ffd166" stroke-width="5" stroke-dasharray="1 8" stroke-linecap="round"/></svg>Ace, carried</span><span><svg viewBox="0 0 34 12"><path d="M4 6H30" stroke="#ff7a2f" stroke-width="6" stroke-linecap="round"/></svg>Bank for the ace</span><span><svg viewBox="0 0 34 12"><path d="M4 6H30" stroke="#5ff0f5" stroke-width="6"/></svg>Bank round a bend</span></p>`;

writeFileSync(new URL("./index.html", import.meta.url), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>The Grand Bogey plan</title>
<meta name="claude:search" content="A design plan for an unlockable 18-hole fantasy minigolf course set in a seaside grand hotel, where stars earned elsewhere open each hole. Every hole has a top-down drawing with dimensions, the usual way round, the hole-in-one trick with its measured odds, and what a miss costs. Teal, coral and brass art deco look, with a cutaway of the hotel; a game level design document.">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link href="https://fonts.googleapis.com/css2?family=Righteous&family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#08262c);--ink:light-dark(#0b2f36,#eaf6f5);--soft:light-dark(#dff0ee,#123d45);--hot:light-dark(#b93a20,#ff9a80);--rule:light-dark(#a9cfcc,#2b5a62)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:16px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Rubik,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3,.no{font-family:Righteous,Rubik,sans-serif;font-weight:400;line-height:1.08;margin:0;text-wrap:balance}
h1{font-size:clamp(34px,6vw,52px)}h2{font-size:clamp(28px,4vw,40px)}h3{font-size:clamp(24px,3vw,32px)}
h4{margin:20px 0 4px;font-size:16px;color:var(--hot)}p{margin:0 0 10px;max-width:68ch}
.band{padding:clamp(28px,4vw,56px) max(5vw,16px)}.in{max-width:1240px;margin:auto}.scroll{overflow-x:auto}
.top{background:#0e4d55;color:#fff}.top .in{display:grid;gap:28px;grid-template-columns:minmax(0,2fr) minmax(0,3fr);align-items:center}.top p{font-size:17px}.top svg{display:block;width:100%;height:auto;border-radius:12px}
a{color:inherit}a:focus-visible,.scroll:focus-visible{outline:3px solid #f0654a;outline-offset:2px}
svg text{font-family:Rubik,system-ui,sans-serif}.w{fill:#fff;font-size:15px;font-weight:500;paint-order:stroke;stroke:#0b2f36;stroke-width:4px}
.k{fill:#fff;font-size:17px;font-weight:700;paint-order:stroke;stroke:#0b2f36;stroke-width:4px}.m{fill:#0b2f36;font-size:16px;font-weight:700}
.rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr));gap:8px 40px}.rules h4{font-size:18px;margin-top:12px}
.hooks{background:#7a4128;color:#fff}.hooks p{max-width:75ch}
.rack{list-style:none;margin:24px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:22px 10px}.rack a{display:block;text-align:center;text-decoration:none;font-size:13px;line-height:1.25}.rack svg{display:block;width:44px;height:78px;margin:0 auto 4px}.rack b{display:block;font-size:20px;color:#ffd166}
.odds{display:grid;gap:2px;margin:18px 0 0}.odds a{display:grid;grid-template-columns:28px minmax(0,13em) minmax(0,1fr) minmax(0,13em);gap:4px 14px;align-items:center;text-decoration:none;padding:5px 0}.odds a:hover .nm{text-decoration:underline}
.tr{position:relative;height:24px;background:var(--soft)}.tr i{position:absolute;inset:0 auto 0 0}.tr .s{background:#f0a48f}.tr .c{background:#c2412a}.tr em{position:absolute;font-style:normal;font-weight:700;font-size:14px;line-height:24px;padding-left:6px}.ct{font-size:14px}.odds a.dear .ct{font-weight:700;color:var(--hot)}
.how{display:flex;flex-wrap:wrap;gap:4px 20px;font-size:14px;margin:12px 0 0}.how i{display:inline-block;width:14px;height:14px;margin-right:6px;vertical-align:-2px}
.bars{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;align-items:center;margin:14px 0 0;max-width:760px}.bars i{display:block;height:28px;background:var(--rule);font-style:normal;font-weight:700;padding:2px 10px;text-align:right}.bars i.me{background:#b93a20;color:#fff}
.part{color:#0b2f36}.part.band{padding-block:20px}.part .in{display:flex;flex-wrap:wrap;gap:6px 24px;align-items:center;justify-content:space-between}
.key{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0;font-size:14px;font-weight:500;max-width:none}.key svg{width:34px;height:12px;margin-right:6px;vertical-align:-1px;background:#0b2f36;border-radius:3px}
article{padding-block:clamp(26px,4vw,48px)}article+article{border-top:2px solid var(--rule)}
article header{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:4px 18px;align-items:center;margin-bottom:18px}
.no{font-size:clamp(44px,7vw,72px);color:var(--hot);min-width:1.1em}.intro{margin:4px 0 0;font-size:17px;font-style:italic}
.dims{display:flex;flex-direction:column;align-items:flex-end;margin:0;font-size:15px}.dims b{font-size:20px}
.two{display:grid;grid-template-columns:minmax(0,11fr) minmax(0,9fr);gap:28px 36px;align-items:start}
figure{margin:0}figure svg{display:block;width:100%;max-height:820px;border-radius:8px;background:#0b2f36}
.keys{list-style:none;margin:12px 0 0;padding:0;columns:2;column-gap:24px;font-size:14px;line-height:1.4}.keys li{break-inside:avoid;padding:3px 0 3px 24px;position:relative}.keys b{position:absolute;left:0;color:var(--hot)}
.ace{background:#ffd166;color:#0b2f36;padding:14px 18px;margin:18px 0 0;border-radius:8px 8px 0 0}.ace h4{margin:0 0 6px;color:#0b2f36;font-size:18px}.ace ol{margin:0;padding-left:1.3em}.ace li{margin-bottom:6px}.ace li::marker{font-weight:700}
.needs{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}.needs span{background:#0b2f36;color:#fff;border-radius:4px;padding:2px 9px;font-size:13px}
.stakes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 16px;background:#0e4d55;color:#fff;padding:14px 18px;border-radius:0 0 8px 8px}.stakes p{margin:0;font-size:14px;line-height:1.3}.stakes b{display:block;font-size:22px;color:#ffd166}.stakes .long{grid-column:1/-1}.stakes .long b{display:inline;font-size:16px;margin-right:5px}
dl{margin:0}dt{font-weight:700;color:var(--hot);margin-top:10px}dd{margin:0}
.ask{background:#b93a20;color:#fff}.ask ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:18px 40px;padding:0 0 0 1.2em;margin:20px 0 0}.ask b{font-size:18px}.ask li::marker{font-weight:700}
@media(max-width:860px){.top .in,.two{grid-template-columns:minmax(0,1fr)}article header{grid-template-columns:auto minmax(0,1fr)}.dims{grid-column:1/-1;flex-flow:row wrap;gap:2px 16px;align-items:baseline}}
@media(max-width:640px){.keys{columns:1}figure svg{min-width:500px}.odds a{grid-template-columns:28px minmax(0,1fr) auto}.odds .tr{grid-column:1/-1}.ct{grid-column:3;grid-row:1;text-align:right;font-size:13px;max-width:9em}}
</style></head><body>
<header class="band top"><div class="in"><div><h1>The Grand Bogey</h1><p style="margin-top:14px">A seventh course, and a prize in itself: a grand hotel on the seafront with eighteen locked doors. All eighteen are open for business, if you've got the key. Every star you earn, on any course, counts towards the next key. You start at the bins and finish on the roof.</p><p>18 holes, par ${par}. Every number on the drawing is a hole.</p></div>${cutaway()}</div></header>
<section class="band"><div class="in"><h2>The usual way is for everyone. The ace is for the good.</h2><div class="rules" style="margin-top:14px">
<div><h4>Anybody can get round</h4><p>Some holes are lanes, and all ${bends} of their bends have a bank in the outside corner, with room to go past it. Others are rooms, to cross however you like. There's a wall, a rail or a kerb round all of it but the front of one balcony (14), which you'd have to be trying to go off. Tested with a careful player, it takes about ${Math.round(usual)} strokes against a par of ${par}. Somebody twice as wild still finished every hole.</p></div>
<div><h4>An ace is always worth having</h4><p>There isn't a par 2 on the course, so one saves at least two strokes, and six on the last. It gets you all three of the hole's stars at once as well, since an ace always counts as clean.</p></div>
<div><h4>But only if you can do it</h4><p>Going for the ace costs a careful player strokes on average, and saves them for one who's practised it. That's the test for each one. (4 is about even for a careful player, since its queue got longer.) Several were changed because they didn't.</p></div>
<div><h4>No going round the banks in one</h4><p>On the first three as they were drawn, one hard putt round the banks could have gone in, or nearly. Now there's something to get past on each. Every hole is checked for it: the first bend is tried about 170 ways at 17 strengths, and none of the eighteen gives it away.</p></div>
<div><h4>Nothing is dropped in the cup for you</h4><p>Lifts, dryers and slides let go of the ball short of the cup, and it has to roll the rest. How you went in decides how you come out. That help is only there for a first putt, as on the other courses.</p></div>
</div></div></section>
<section class="band" style="padding-top:0"><div class="in"><h2>Risk and reward, hole by hole</h2><p style="margin-top:8px">How often the ace goes in, and what a miss costs.</p><p class="how"><span><i style="background:#c2412a"></i>Careful player</span><span><i style="background:#f0a48f"></i>Practised player, half as far out each time</span></p><div class="odds">${HOLES.map((h) => bar(h).replace("<a ", h.cost > 1.05 ? '<a class="dear" ' : "<a ")).join("")}</div></div></section>
<section class="band hooks"><div class="in"><h2>Eighteen keys</h2><p style="margin-top:8px">The first comes after a handful of holes, and the last at 240 stars, out of 324 on the other courses and 54 here. Anybody who's played already walks in with the keys they've earned. A locked hole shows its name and how many stars to go. Hook 13 is just empty, until it isn't.</p><ol class="rack">${HOLES.map((h) => `<li><a href="#hole-${h.n}"><svg viewBox="0 0 44 78" aria-hidden="true"><path d="M22 0v10" stroke="#ffd166" stroke-width="3"/>${h.n === 13 ? '<path d="M22 10q8 0 8 7t-8 7" fill="none" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>' : `<circle cx="22" cy="24" r="12" fill="none" stroke="#ffd166" stroke-width="6"/><path d="M22 38v36M22 62h11M22 71h14" stroke="#ffd166" stroke-width="6"/>`}</svg><b>${h.stars}</b>${h.n === 13 ? "&nbsp;" : esc(h.name)}</a></li>`).join("")}</ol></div></section>
${PARTS.map((p) => `<section><div class="band part" style="background:${p.colour}"><div class="in"><h2>${esc(p.name)}</h2><p style="margin:0;font-weight:500">${p.rating ? `${p.rating}-star` : "No stars yet"}</p>${legend}</div></div>
<div class="band" style="padding-block:0"><div class="in">${p.holes.map((k) => hole(HOLES[k - 1], p)).join("")}</div></div></section>`).join("")}
<section class="band ask" id="questions"><div class="in"><h2>Questions for you</h2><ol>${QUESTIONS.map(([q, t]) => `<li><b>${esc(q)}</b><p>${esc(t)}</p></li>`).join("")}</ol></div></section>
<section class="band"><div class="in"><h2>How it was tested</h2><div class="rules">
<div><h4>On paper</h4><p>Each ace putt was rolled 3,200 times, and each usual way played 80 times, with the same mis-hits the game's own ace audit uses. It's a flat model: moving obstacles and slopes are left out, so what they add on the thirteen holes that were rebuilt is put in from what the game's own computer players take.</p></div>
<div><h4>In the game</h4><p>All eighteen are built, and have been through the game's own audits: a careful player aces them about one time in six and a practised one between a third and a half. (Twin Beds and Towels Down were too fussy about pace, and have been made kinder: about one in four, and two in three.) The numbers here have been set to agree with that.</p></div>
<div><h4>What changed on the way</h4><p>From 7 on, nothing waits for a count of three any more. The ball sets things off: it's caught by a bellhop (13), a window cleaner (14) or a helicopter (17), it starts the guards marching (16) and the lift racing (18).</p></div>
<div><h4>Not all the same hole</h4><p>The aces were all different, but most of the usual ways were a lane, a bank and another lane. Thirteen have been rebuilt round the same aces: rooms to cross (2, 4, 5, 8, 11, 12, 15), levels (14, 17), and something new to get past on 6, 7, 13 and 18.</p></div>
<div><h4>Closest to what you have</h4><p>3 is a lift, like the chandelier. 10 lands you on something, like Skipping Stones. 15 uses Fire, though to set off an alarm. If any feels too close, those are the ones to change.</p></div>
</div><h4 style="margin-top:26px">Par, next to the other courses</h4><div class="bars">${pars.map(([k, v]) => `<span>${esc(k)}</span><i class="${k === "The Grand Bogey" ? "me" : ""}" style="width:${Math.round((v / 87) * 100)}%">${v}</i>`).join("")}</div></div></section>
</body></html>
`);
console.log("index.html written");
