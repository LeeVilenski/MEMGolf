// The Grand Bogey: the plan for a seventh course, one that's unlocked a hole at a time, as data.
//
// Laid out like docs/royal-albatross/holes.mjs (x = east, z = south, a unit is a foot, y is up,
// each hole with its own 0,0), and drawn and checked by the same rules. What's new here:
//
//   stars   how many it takes to get this hole's key
//   solid   things on the usual way that a ball has to go round (what moves can be waited for)
//   block   what's right across the last stretch, so one hard putt round the banks doesn't run on into the cup
//   open    bends of the usual way (by their place in `route`) with no bank: it's open floor, or something else turns the ball
//   wait    strokes that slopes and moving things add to the usual way, on average, in the game (odds.mjs is flat, and nothing moves)
//   built   it's in the game (and that's where to look for the last word on it)
//   arrive  how fast the ace putt should still be going (ft/s) at the end of its first leg: 0 to stop there
//   tests   what the ace putt has to get right on that leg, in order:
//           at (where), half (how far off line it can be, ft), speed ([least, most], ft/s),
//           t (how early or late, seconds), stop (come to rest within this many feet)
//   cost    what a missed ace costs on average, in strokes: 1 is a wasted putt, 2 is that and a penalty
const R = (x1, z1, x2, z2, y = 0, more = {}) => ({ box: [x1, z1, x2, z2], y, ...more });
const c = (x, z, r) => ({ c: [x, z, r] });
const b = (x1, z1, x2, z2) => ({ b: [x1, z1, x2, z2] });
const l = (...pts) => ({ l: pts });
const risky = { risky: true };

/** Where a ball from a to b comes off the wall z = w, or x = w. */
const offZ = (a, to, w) => [a[0] + ((to[0] - a[0]) * Math.abs(w - a[1])) / (Math.abs(w - a[1]) + Math.abs(w - to[1])), w];
const offX = (a, to, w) => [w, a[1] + ((to[1] - a[1]) * Math.abs(w - a[0])) / (Math.abs(w - a[0]) + Math.abs(w - to[0]))];
/** A bank at p that sends a ball from a on to b. */
const face = (a, p, to, half = 1.1) => {
  const unit = (q, r) => { const d = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / d, (r[1] - q[1]) / d]; };
  const [u, w] = [unit(a, p), unit(p, to)];
  const k = Math.hypot(u[0] + w[0], u[1] + w[1]);
  const t = [(u[0] + w[0]) / k, (u[1] + w[1]) / k];
  return [p[0] - t[0] * half, p[1] - t[1] * half, p[0] + t[0] * half, p[1] + t[1] * half];
};
/** The point on a line where it crosses z, or x. */
const atZ = (p, q, z) => [p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]), z];
const atX = (p, q, x) => [x, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])];
/** A strip of floor from z1 to z2 (north to south) along the line p to q. */
const alongZ = (p, q, z1, z2, half, y = 0) => ({ pts: [[atZ(p, q, z1)[0] - half, z1], [atZ(p, q, z1)[0] + half, z1], [atZ(p, q, z2)[0] + half, z2], [atZ(p, q, z2)[0] - half, z2]], y, risky: true });

export const PARTS = [
  { name: "Below stairs", rating: 0, holes: [1, 2, 3], colour: "#c98f6b" },
  { name: "The lobby", rating: 1, holes: [4, 5, 6], colour: "#e2a93b" },
  { name: "The cheap rooms", rating: 2, holes: [7, 8, 9], colour: "#d97f92" },
  { name: "Leisure", rating: 3, holes: [10, 11, 12], colour: "#58b3ad" },
  { name: "The upper floors", rating: 4, holes: [13, 14, 15], colour: "#7f9fd0" },
  { name: "The top", rating: 5, holes: [16, 17, 18], colour: "#ef7f5a" },
];

/** An edge all the way round something, for `walls`; and where the line from p to q crosses it, for `gates`. */
const rim = (x, z, r) => Array.from({ length: 49 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 24), z + r * Math.sin((i * Math.PI) / 24)]);
const edgeOf = (x, z, r, p, q) => { let [a, b] = [p, q]; for (let i = 0; i < 40; i++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (Math.hypot(m[0] - x, m[1] - z) > r) a = m; else b = m; } return a; };

const H = [];
{
  const tee = [3, 16.5], cup = [8, 2.7], p = offZ(tee, cup, 19.75), at = (z) => atZ(p, cup, z);
  H.push({
    n: 1, name: "Tradesman's Entrance", par: 3, stars: 10, tee, cup, cost: 0.8, arrive: 3,
    intro: "Round the back, please. Deliveries only.",
    place: "The service yard at dawn: bins, milk crates, a cat somewhere, and a bread van that can't seem to park.",
    floors: [R(1, 14.5, 23, 20), R(17.5, 1, 23, 20), R(1, 1, 23, 6), alongZ(p, cup, 6, 14.5, 0.8)],
    walls: [], banks: [[p[0] - 1.1, 19.75, p[0] + 1.1, 19.75]],
    route: [tee, [20.25, 17.25], [20.25, 3.5], cup],
    ace: [["roll", [tee, p, cup]]], marks: [p, at(13.6), at(5)],
    tests: [{ at: at(13.6), half: 0.2, t: 0.3 }, { at: cup, half: 0.13, speed: [0, 3.98] }],
    set: [["A", b(at(13.6)[0] - 1.3, 13.1, at(13.6)[0] + 1.3, 14.1), "The loading bay shutter. It goes up each time the van backs in, and down again when the driver gives up"], ["B", b(9.4, 8, 15.6, 12.4), "The bread van, backing and stopping every 7 seconds. Three beeps, then the shutter"], ["C", c(12.5, 15.5, 0.6), "Dustbins"], ["D", c(18.4, 10.5, 0.45), "The porter, with too many parcels"], ["E", b(11.35, 1, 11.85, 4.35), "Milk crates, across most of the way to the cup"]],
    solid: ["C", "D", "E"], block: ["E"], built: true,
    way: "Along the yard past the bins, off the bank and up the path round the porter, then off the next to the kitchen door. Then past the crates: there's room below them.",
    aceName: "Beep, beep, beep",
    steps: ["Off the bottom kerb and up at the loading bay. The shutter's shut for nearly all of the time.", "Count the van's three beeps: the shutter's only up for a moment after the last. Putt on the second.", "It has to be firm to get there, but a hard one runs over the hole and out along the lane."],
    needs: ["Bank", "Timing", "Pace"],
    miss: "Off the shutter and back into the yard, near where you started. It costs the putt.",
    mess: "Hit the cat's saucer and she lies down in front of the shutter for the next player's putt.",
    view: "Steam from the laundry (2) and the kitchen windows (3). Eighteen floors of lit windows above.",
  });
}
{
  const tee = [4, 19.5], door = [13, 17], cup = [19.2, 3.5], p = offZ(tee, door, 22);
  H.push({
    n: 2, name: "Hot Wash", par: 3, stars: 20, tee, cup, cost: 0.8, arrive: 6,
    intro: "Do not overload the machine. Do not climb in the machine.",
    place: "The hotel laundry: tiled walls, sheets like sails, and a tumble dryer with a glass door as big as a garage.",
    floors: [R(1, 1, 8.5, 22), R(17.5, 1, 24, 22), R(1, 1, 24, 6), R(1, 17, 24, 22), R(10.4, 6, 14.8, 7.4, 0, risky)],
    walls: [], banks: [[p[0] - 1.1, 22, p[0] + 1.1, 22]],
    route: [tee, [4.75, 14], [4.75, 3.6], cup], open: [1, 2],
    ace: [["roll", [tee, p, door]], ["ride", [door, [13, 14.5], [15.6, 12], [13, 9.4], [10.4, 12], [13, 14.5], [15.6, 12], [13, 7]]], ["roll", [[13, 7], cup]]],
    marks: [p, door, [13, 7]],
    tests: [{ at: door, half: 0.13, speed: [5.58, 6.42], t: 0.6 }],
    set: [["A", c(13, 12, 3.6), "The dryer. It turns for 8 seconds, pings, and throws out whatever's in it"], ["B", l([16.2, 16.4], [18, 16.4]), "The dial, counting down to the ping"], ["C", c(20.4, 18.4, 0.6), "Laundry basket on wheels"], ["D", c(22.4, 6.6, 0.62), "A pile of pillows"], ["E", b(15.35, 2.95, 15.85, 5.8), "Ironing board, across most of the way to the cup"]],
    solid: ["C", "D", "F"], wait: 0.8, built: true,
    way: "Either way round the machine, there's nothing in it. Both sides have sheets going across on a line, bunching up as they go round the pulley, so it's a matter of when.",
    aceName: "Ping!",
    steps: ["Off the bottom skirting and in at the glass door, with enough pace to get up over the lip. Too much and it comes straight back off the drum.", "It ticks three times before it pings. Putt on the second tick, to get in for the last second. Any sooner and it's been round too often: it's thrown out dizzy, back into the lane.", "On the ping it's thrown out of the back, and still has to roll across to the cup. How fast you went in is how fast it comes out."],
    needs: ["Bank", "Pace", "Timing"],
    miss: "It rattles round and drops out of the door you went in by. It costs the putt.",
    mess: "Hit the soap powder and suds fill the stretch behind the machine: everybody else's next putt there slides on further than they meant.",
    view: "Out to the yard (1), and the hatch where the dumb waiter (3) comes down.",
  });
}
{
  const tee = [6.2, 2.7], fish = [7.2, 12.8], cup = [13, 6.5];
  H.push({
    n: 3, name: "The Dumb Waiter", par: 4, stars: 30, tee, cup, cost: 0.9,
    intro: "Three plates, one hoist, and table four's still waiting for the fish.",
    place: "The kitchens in the middle of dinner: copper pans like bathtubs, a very loud chef, and a hoist for the plates.",
    floors: [R(1, 1, 6, 23), R(6, 1, 8.4, 7.8), R(6, 7.8, 8.4, 15.5, 0, risky), R(1, 17.5, 23, 23), R(17.5, 9.5, 23, 17.5, 0.75, { ramp: "N" }), R(9, 3.5, 23, 9.5, 1.5)],
    walls: [], banks: [],
    route: [tee, [3.5, 20.25], [20.25, 20.25], [20.25, 6.5], cup],
    ace: [["roll", [tee, fish]], ["ride", [fish, [9.75, 7.9]]], ["roll", [[9.75, 7.9], cup]]],
    marks: [fish, [9.75, 7.9]],
    tests: [{ at: fish, stop: 0.37 }],
    set: [["A", b(6.2, 10.4, 8.2, 15.2), "The dumb waiter: three plates on hoists, soup, fish and pudding, with flour sacks past the last"], ["B", b(6.4, 16.2, 8, 16.6), "The bell board. The fish lamp's flashing: they're waiting for it"], ["C", c(11, 18.7, 0.75), "Stockpot, bubbling"], ["D", b(16.35, 5.4, 16.85, 9.3), "Pepper mills, across most of the way to the cup"]],
    solid: ["C", "D"], block: ["D"], built: true,
    way: "Down past the plates, along between the ranges, and up the ramp to the pass. It's a gentle ramp, with sides.",
    aceName: "Going up",
    steps: ["Straight at the plates. No bank, and no waiting for anything.", "Let it stop on the middle one, without touching the sides. Whatever stops on a plate gets hoisted, and only the fish is wanted.", "At the top it's tipped out on to the pass. The nearer the middle of the plate it was, the straighter it rolls to the cup."],
    needs: ["Dead weight", "Line"],
    miss: "Soup, pudding or a splash over the side: up it goes, and back down it comes, to the front of the plates.",
    mess: "Ring the chef's bell and he muddles the orders: for everybody else's next turn it's the soup that goes to the pass.",
    view: "The laundry (2) through the steam. Up the shaft there's a glimpse of the lobby (4).",
  });
}
{
  const tee = [4, 24], ramp = [18.8, 23.2], cup = [15.5, 3.75];
  H.push({
    n: 4, name: "Please Ring for Service", par: 5, stars: 42, tee, cup, cost: 0.9, arrive: 16,
    intro: "Somebody will be with you shortly. They won't.",
    place: "Reception: marble, brass, potted palms, and miles of glass message tube looping over the desk with notes flying round it.",
    floors: [R(1, 22, 28, 28), R(22, 7.2, 28, 28), R(1, 7.2, 28, 17.5), R(1, 1, 21, 17.5)],
    walls: [[[5, 13.4], [9.3, 13.4]], [[11, 13.4], [20.7, 13.4]], [[22.3, 13.4], [28, 13.4]], [[1, 10.3], [6.8, 10.3]], [[8.4, 10.3], [13.4, 10.3]], [[15, 10.3], [18.8, 10.3]], [[20.4, 10.3], [24, 10.3]], [[5, 7.2], [11, 7.2]], [[12.6, 7.2], [16.9, 7.2]], [[18.5, 7.2], [21, 7.2]]], banks: [],
    route: [tee, [25, 25], [22.8, 15.5], cup], open: [2],
    ace: [["roll", [tee, ramp]], ["ride", [ramp, [23.4, 23.2], [10, 20.6], [10, 18.8], [20.6, 18.8], [20.6, 9.4], [24.4, 9.4], [24.4, 3.75], [20.4, 3.75]]], ["roll", [[20.4, 3.75], cup]]],
    marks: [ramp, [20.4, 3.75]],
    tests: [{ at: ramp, half: 0.068, speed: [11, 26] }],
    set: [["A", b(18.8, 22.6, 21.5, 23.8), "A ramp of suitcases, up to the mouth of the message tube"], ["B", c(17.6, 20.4, 0.7), "The desk bell, and a guest who won't stop ringing it"], ["C", c(9.4, 26.9, 0.7), "Luggage trolley"], ["D", c(8.4, 3.2, 0.62), "Potted palm"], ["E", c(5.6, 8.75, 0.7), "Suitcases nobody's claimed"], ["F", c(12.6, 11.85, 0.45), "Somebody who's been in the queue since Tuesday"], ["G", l([6.5, 15.5], [18.5, 15.5]), "A porter with a trolley, up and down the back of it"]],
    solid: ["C", "D", "E", "F"], wait: 1.1, built: true,
    way: "Along the front of the desk and off the bank, to the back of the queue. Follow the ropes up and down like everybody else, or thread the gaps where somebody's leaned on them: three in a line, if you can see it.",
    aceName: "By return of post",
    steps: ["Flat out and dead straight, down the front of the desk. No bank, and no waiting for the bell.", "Up the suitcases and off the end, into the mouth of the tube. Anything slower rolls back down.", "Round the ceiling through the glass, for everyone to see, and out behind the desk. The nearer the middle of the ramp it was, the straighter it rolls in."],
    needs: ["Full power", "Dead straight"],
    miss: "Off the side of the ramp, or back down it. You've still got the long way to go.",
    mess: "Hit the bell yourself and the porter comes: he puts the ball nearest the cup on his trolley and wheels it back round the corner.",
    view: "The revolving door (5) and breakfast (6). Up the stairwell to the first bedroom doors (7).",
  });
}
{
  const tee = [6.4, 25.6], mouth = [10, 19.4], cup = [3, 4];
  H.push({
    n: 5, name: "Going Round Again", par: 4, stars: 54, tee, cup, cost: 0.9, arrive: 7.2,
    intro: "In, round, out. In theory.",
    place: "The front steps and the revolving door: four mahogany leaves on a brass post, and a family who've been in it since Tuesday.",
    floors: [R(1, 20, 23, 27.5), { ring: [23, 19.5, 8], y: 0 }, R(25.5, 6.5, 31, 19.5), { ring: [25.5, 6.5, 5.5], y: 0 }, R(1, 1, 25.5, 7), { ring: [10, 16, 3.4], y: 0, risky: true }, R(8.6, 18, 11.4, 20, 0, risky), R(1, 14.6, 7.4, 17.4, 0, risky), R(1, 7, 5, 17.4, 0, risky)],
    walls: [], banks: [face([6.6, 16], [3, 16], [3, 4])],
    route: [tee, [19, 24.2], [26, 23.6], [28.2, 18], [28.2, 8], [25, 4], cup], open: [1, 2, 3, 4, 5],
    ace: [["roll", [tee, mouth]], ["ride", [mouth, [12.1, 18.1], [12.9, 16], [12.1, 13.9], [10, 13.1], [7.9, 13.9], [6.8, 16]]], ["roll", [[6.8, 16], [3, 16], [3, 4]]]],
    marks: [mouth, [3, 16]],
    tests: [{ at: mouth, half: 0.24, speed: [6.9, 7.45] }],
    set: [["A", c(10, 16, 0.4), "The revolving door: four leaves, and nobody to push it but you"], ["B", c(13.4, 21.2, 0.5), "The doorman"], ["C", c(26.7, 9.4, 0.6), "Umbrella stand"], ["D", c(15.1, 2.1, 0.65), "Newspaper racks"], ["D", c(10.4, 5.5, 0.65), ""], ["E", c(23, 19.5, 2.8), "The fountain"], ["F", c(28.4, 19.5, 0.62), "A taxi, going round and round it"]],
    solid: ["B", "C", "D", "E"], wait: 0.3, built: true,
    way: "Past the doorman and round the fountain, whichever way the taxi isn't. Then up the drive, which bends you round to the welcome mat. There isn't a corner on it.",
    aceName: "Three quarters of the way",
    steps: ["Straight in at the door. It stands still till your ball pushes it.", "How hard you hit it is how far it goes: a quarter of the way and back, three quarters, or all the way round and out where you came in.", "The way out you want is the third. It flings you out off the brass kick plate and down the side to the mat."],
    needs: ["Exact pace"],
    miss: "Out you come on the pavement again, facing the wrong way.",
    mess: "Hit the brass push plate and the door's greased for everybody else's next turn: it goes round at a touch, so the right push is a softer one.",
    view: "Across the lobby to the desk (4). Up the front of the hotel: the ledge (14) and somebody's laundry chute (18).",
  });
}
{
  const tee = [3, 4], turn = [3, 22.5], slot = [13.5, 22.5], cup = [13.5, 11.75];
  H.push({
    n: 6, name: "All You Can Eat", par: 4, stars: 66, tee, cup, cost: 0.9, arrive: 5,
    intro: "Breakfast finishes at ten. It's nine fifty-nine.",
    place: "The breakfast buffet: a hill of croissants, a lake of beans, and the toaster on a conveyor belt that never does it in one go.",
    floors: [R(1, 1, 6, 26.5), R(1, 20, 28, 26.5), R(22, 9, 28, 26.5), R(11, 9, 28, 14.5), R(12.3, 14.5, 14.7, 18, 0, risky)],
    walls: [], banks: [[1, 20.5, 7, 26.5]],
    route: [tee, [4.25, 24.1], [25, 24.1], [25, 11.75], cup], open: [2],
    ace: [["roll", [tee, turn, slot]], ["ride", [slot, [16.6, 22.5], [18.6, 20.4], [18.6, 19], [12, 19], [12, 21.9], [16.6, 21.9], [16.2, 18.6], [13.5, 18.4], [13.5, 17.4]]], ["roll", [[13.5, 17.4], cup]]],
    marks: [turn, slot, [13.5, 15]],
    tests: [{ at: slot, half: 0.18, speed: [3.73, 6.27], t: 0.9 }],
    set: [["A", b(13.5, 20, 18.4, 23.6), "The conveyor toaster. One slice at a time, every 3.8 seconds, and there's room for a ball for nearly two of them"], ["B", l([12.3, 14.7], [14.7, 14.7]), "A wall of butter. Cold balls stop. Hot ones melt through"], ["C", c(20.4, 21, 0.62), "Cereal dispenser, next to a big spill of maple syrup right across the lane"], ["D", c(23.4, 17.6, 0.45), "A man with four plates"], ["F", c(25.05, 23.5, 2.8), "A lazy Susan, turning: it carries a slow ball round the corner, and a fast one wide"], ["E", c(18.6, 11.75, 0.66), "Marmalade pots, in the way of a putt straight off the last bank"]],
    solid: ["C", "D", "E"], block: ["E"], wait: 0.4, built: true,
    way: "Down past the juice, along below the toaster and through the syrup (which stops nearly anything), round the corner on the lazy Susan, and back past the marmalade.",
    aceName: "Round twice, for luck",
    steps: ["Off the bank at the first bend, the same one everybody uses, but nearer the inside.", "Start when the egg timer by the tee pings, and it's into the toaster while there's no toast in the way, at the belt's pace or a little more. It comes out warm, down the rack, and in again on its own. Now it's red hot.", "It rolls off the end at the butter, melts straight through and carries on to the cup. Only a ball that went in cleanly comes out facing the right way."],
    needs: ["Bank", "Timing", "Pace"],
    miss: "It bumps a slice and drops off the side of the belt, back in the lane. You can carry on from there.",
    mess: "Turn the toaster's dial with a ball and it fills the room with smoke: nobody else can see their aim line on their next turn.",
    view: "Through the arch to the lobby (4), with the revolving door (5) beyond.",
  });
}
{
  const tee = [25, 3.75], cup = [19, 22.75], at = (z) => atZ(tee, cup, z);
  // So far along the line from the tee to the cup, and so far to the left of it.
  const far = Math.hypot(6, 19), room = (s, o) => [25 - (6 / far) * s + (19 / far) * o, 3.75 + (19 / far) * s + (6 / far) * o];
  const slipper = room(11.68, -0.48), pad = room((11.68 * 0.648) / (0.648 * 2 + 0.48), 0.648);
  H.push({
    n: 7, name: "Do Not Disturb", par: 4, stars: 78, tee, cup, cost: 1, arrive: 4.95,
    intro: "Sssh.",
    place: "A second floor corridor at two in the morning: worn carpet, humming lights, a row of shoes out to be cleaned, and a lot of snoring.",
    floors: [R(1, 1, 28, 6.5), R(1, 1, 6.5, 25.5), R(1, 20, 28, 25.5), alongZ(tee, cup, 6.5, 20, 1)],
    walls: [], banks: [[...room(3.6, 0.648), ...room(7.7, 0.648)]],
    route: [tee, [3.75, 3.75], [3.75, 22.75], cup],
    ace: [["roll", [tee, pad, slipper]], ["ride", [slipper, at(20.9)]], ["roll", [at(20.9), cup]]], marks: [pad, slipper, at(20.9)],
    // (Flat, so the speed's what it takes to get up the press and land in the slipper, and no further.)
    tests: [{ at: slipper, half: 0.1, speed: [4.45, 5.45] }],
    set: [["H", l(room(9.9, -0.78), room(9.9, 0.78), room(11, 0.78), room(11, -0.78), room(9.9, -0.78)), "His trouser press, left open, with his slippers at the top of it"], ["A", b(at(7)[0] - 1.2, 6.5, at(7)[0] + 1.2, 7.3), "The door of number 7, with the boot boy holding it"], ["B", b(24.1, 10.6, 28.1, 14.6), "The guest, asleep"], ["C", c(12.6, 1.85, 0.6), "Shoes, in pairs"], ["C", c(9.4, 4.7, 0.6), ""], ["D", c(5.3, 9.4, 0.66), "Breakfast tray on the floor"], ["E", c(14.4, 24.65, 0.5), "A guest looking for the ice machine"], ["F", c(16.2, 21.5, 0.8), "Somebody's luggage"], ["G", l([17.4, 6.4], [14.8, 6.4]), "Bedroom doors, opening out by turns"], ["G", l([1.1, 12.7], [1.1, 10.1]), ""], ["G", l([6.4, 15.8], [6.4, 18.4]), ""], ["G", l([9.8, 20.1], [12.4, 20.1]), ""]],
    solid: ["C", "D", "E", "F"], wait: 1.3, built: true,
    way: "Along the corridor between the shoes, round two corners, and back past the ice machine. Every so often one of the other guests opens a door right across the corridor to see who's making the noise. Wait for them to go back to bed, or use the other side.",
    aceName: "Room service",
    steps: ["In at number 7 while the boot boy's holding the door, and off the padded skirting on the left, to get round the loose board.", "Up the trouser press, with just enough on it to come off the end and drop into the right slipper.", "The guest gets up, still asleep, and shuffles out of the far door with your ball in his slipper. He tips it out at the cup and goes back to bed."],
    needs: ["Bank", "Pace"],
    miss: "In the left slipper, he wanders off along the corridor and leaves you a 5 ft putt. Rolled back off the press, over the top or between the two, it's a creaky board: he wakes up and puts you out of the door you came in by.",
    mess: "Kick a pair of shoes down the corridor and every other ball lying in it gets a door opened on it, and is knocked 7 feet back.",
    view: "Down the stairwell to the lobby (4). Next door, somebody's bouncing on the beds (8).",
  });
}
{
  const tee = [4, 25], ramp = [7, 14], cup = [22, 13], p = offX(tee, ramp, 1.25);
  H.push({
    n: 8, name: "Twin Beds", par: 3, stars: 90, tee, cup, cost: 0.8,
    intro: "You did ask for a double.",
    place: "A family room seen from the carpet: two sprung beds like hillsides, a dropped teddy, and somebody rolling over.",
    floors: [R(1, 1, 7.9, 28), R(7.9, 1, 25, 7.9), R(7.9, 16, 25, 28), R(12.3, 1, 13.9, 28), R(18.7, 1, 25, 28), R(7.9, 7.9, 12.3, 16, 0, risky), R(13.9, 7.9, 18.7, 16, 0, risky)],
    walls: [], banks: [[1.25, p[1] - 1.1, 1.25, p[1] + 1.1]],
    route: [tee, [9, 19.4], [20.4, 18.6], cup], open: [1, 2],
    ace: [["roll", [tee, p, ramp]], ["air", [ramp, [8.8, 12.8], [10.4, 11.8]]], ["air", [[10.4, 11.8], [12.8, 10.8], [15.8, 11.3]]], ["air", [[15.8, 11.3], [18, 9.6], [20, 9.6]]], ["roll", [[20, 9.6], cup]]],
    marks: [p, [10.4, 11.8], [15.8, 11.3]],
    // (A shade tighter than it was built, so that this flat model comes out where the game's own audit does. `kinder`: eased on purpose, once it had been played.)
    tests: [{ at: ramp, half: 0.17, speed: [8.5, 10] }], arrive: 9.4, kinder: true,
    set: [["A", b(7.9, 7.9, 12.3, 16), "The first bed. The turned-down corner makes a ramp"], ["B", b(13.9, 7.9, 18.7, 16), "The second bed, with dad flat on his back in the middle of it"], ["C", c(4.6, 11.4, 0.7), "Teddy"], ["D", c(20.6, 5, 0.7), "Open suitcase"], ["E", c(13.1, 4.6, 0.55), "Slippers"], ["F", l([6.9, 21.6], [9, 19], [13.4, 18.3], [18, 18.8], [20.6, 21.6], [18.6, 24.6], [13.4, 25.6], [8.6, 24.8], [6.9, 21.6]), "The train set, still going"], ["G", c(13.4, 21.8, 0.9), "Toy box"], ["H", c(9.8, 22.1, 0.72), "Beach ball"], ["I", c(17.4, 21.4, 0.66), "Bricks"]],
    solid: ["C", "D", "E", "G", "H", "I"], wait: 0.9, built: true,
    way: "Any way you like: it's an open floor. The short way's through the toys, with a train going round and round them. The long way's round the head of the beds, and there's just room to go between.",
    aceName: "No jumping on the beds",
    steps: ["Off the left-hand skirting and up the turned-down blanket, quick enough to take off.", "The first mattress throws you as far as you came. The right pace lands on dad's belly; short or long, and you go down the gap between the beds.", "Dad's the best trampoline in the hotel. Right up, down on to the rug, and tens from the children, with a few feet still to roll."],
    needs: ["Pace", "Bank"],
    miss: "Down between the beds. It rolls out at the foot, back in among the toys.",
    mess: "Hit the alarm clock and dad sits bolt upright: there's no room in his bed on anybody else's next turn.",
    view: "The corridor (7) under the door, and the minibar (9) glowing through the wall.",
  });
}
{
  const tee = [23, 23], cup = [17, 3.75], at = (z) => atZ(tee, cup, z);
  H.push({
    n: 9, name: "The Minibar", par: 4, stars: 105, tee, cup, cost: 1.1, arrive: 12,
    intro: "It's only a small bottle of water. It's nine pounds.",
    place: "Midnight, by the light of the minibar: a glass shelf with thirty tiny bottles stood along it like dominoes, and a price list as long as the hole.",
    floors: [R(1, 20, 26, 26), R(1, 11.5, 6.5, 26), R(1, 11.5, 13, 16.5), R(7.5, 1, 13, 16.5), R(7.5, 1, 26, 6.5), alongZ(tee, cup, 6.5, 20, 1.3)],
    walls: [], banks: [],
    route: [tee, [3.75, 23], [3.75, 14], [10.25, 14], [10.25, 3.75], cup],
    ace: [["roll", [tee, at(16.9)]], ["air", [at(16.9), at(6.9)]], ["roll", [at(6.9), cup]]], marks: [at(16.9), at(6.9)],
    tests: [{ at: at(16.9), half: 0.0301, speed: [8.5, 26] }],
    set: [["A", b(at(19)[0] - 1.4, 18.8, at(19)[0] + 1.4, 19.7), "The fridge door, and the night porter, who's only looking"], ["B", c(at(16.6)[0], 16.6, 0.24), "The first of the miniatures. The rest go down one side of the shelf, across the end and back up the other"], ["F", c(at(17.75)[0] + 0.92, 17.75, 0.35), "The champagne, last in the line"], ["C", c(14, 24.7, 0.7), "Champagne bucket"], ["D", c(4.6, 18.4, 0.55), "Room service tray"], ["E", c(14.4, 2.3, 0.5), "Old bills, on a spike"]],
    solid: ["C", "D", "E"], built: true,
    way: "Along the carpet, up round the wardrobe in two short bends, and back along the desk. Nothing on it costs extra.",
    aceName: "One of everything",
    steps: ["Straight in at the fridge, firmly. No bank and no waiting.", "Hit the first miniature dead in the middle. It knocks over the next, and that the next, all the way round the shelf.", "The last's the champagne. It goes off, and fires your ball over the lot of them, to roll the last few feet to the cup."],
    needs: ["Dead straight", "Firm"],
    miss: "Too soft and it only wobbles, and sends you back. Hit it hard but not square and it's a breakage: a penalty stroke, on your bill.",
    mess: "Hit the bill on the wall and everybody else is watched on their next turn: touch the champagne, the tray or the spike and it's a stroke.",
    view: "Twin beds (8) through the connecting door. Out of the window, the pool lights (10).",
  });
}
{
  const tee = [14, 4], mouth = [12, 7], cup = [4, 17.5], p = [6, 1], q = [1, 2.875];
  H.push({
    n: 10, name: "Towels Down", par: 5, stars: 120, tee, cup, cost: 1.6, arrive: 7.4,
    intro: "Every lounger's taken. Nobody's here.",
    place: "The pool at sunrise: a sun deck, a helter-skelter of a water slide, and forty loungers with towels on. They're never quite where they were.",
    floors: [R(1, 1, 31, 7, 3), R(25, 7, 31, 17, 1.5, { ramp: "S" }), R(25, 17, 31, 30), R(1, 24, 31, 30), R(1, 14, 7, 30)],
    walls: [], banks: [[4.9, 1, 7.1, 1], [1, 1.8, 1, 4]],
    route: [tee, [28, 4], [28, 27], [4, 27], cup],
    ace: [["roll", [tee, p, q, mouth]], ["ride", [mouth, [16, 9], [19.6, 12], [18.6, 15.6], [14.4, 15.6], [12, 13.2], [14, 10.8], [17, 12.6], [15.4, 17.6], [11, 18.6], [6.8, 18]]], ["roll", [[6.8, 18], cup]]],
    marks: [q, mouth, [11, 18.6]],
    tests: [{ at: mouth, half: 0.21, speed: [6.35, 8.65] }], kinder: true,
    set: [["A", c(16, 12.8, 3.8), "The water slide, one and a half times round and out over the pool"], ["B", b(8.2, 17.6, 11.6, 19), "The synchronised swimmers. Only their legs, till they're needed"], ["C", c(18.7, 5.75, 0.8), "Sunloungers, with towels on"], ["C", c(22.8, 2, 0.8), ""], ["H", b(1.2, 21.6, 4.1, 22.4), "A stack of loungers, across the way"], ["D", c(28.1, 20.6, 0.75), "Lifeguard's chair"], ["E", c(15, 25.8, 0.8), "A lounger with a man on it"], ["G", c(8.6, 4.35, 0.55), "Cocktails"], ["F", b(7.6, 8, 24.4, 23.4), "The pool"]],
    solid: ["C", "D", "E", "G", "H"], block: ["H"], built: true,
    way: "Along the deck, down the ramp and round the pool past the lifeguard. There's a raised edge all the way, so nothing on the usual way goes in the water.",
    aceName: "Synchronised",
    steps: ["Off the top rail, off the end one, and into the mouth of the slide.", "Slow, and you stick half way down; fast, and you're over the side.", "It shoots you into the pool, and that looks like that. Then three synchronised swimmers come up with your ball, pass it along over their heads, and drop it on the tiles a few feet from the cup."],
    needs: ["Two banks", "Pace"],
    miss: "Too fast and it's in the pool, for a penalty. Too slow, and you're carried back up to the deck.",
    mess: "Put a towel on it: hit the towel bin and a lounger shuffles across the last stretch for everybody else's next turn.",
    view: "Up the whole front of the hotel to the window cleaner (14) and the helicopter (17). Steam from the spa (11).",
  });
}
{
  const tee = [4, 3.75], cup = [9.5, 21.5], p = offX(tee, cup, 1), at = (z) => atZ(p, cup, z);
  H.push({
    n: 11, name: "Deep Tissue", par: 4, stars: 135, tee, cup, cost: 1, arrive: 8,
    intro: "You may feel a little pressure.",
    place: "The spa: whale music, warm stone, thick steam, and a very keen masseur with hands like shovels.",
    floors: [R(1, 1, 28, 6.5), R(1, 1, 6.5, 12), R(11.2, 1, 28, 24.5), R(6.5, 18.5, 28, 24.5), alongZ(p, cup, 12, 18.5, 1)],
    walls: [], banks: [[1, p[1] - 1.1, 1, p[1] + 1.1]],
    route: [tee, [17, 4], [22, 10], [20.6, 18], cup], open: [1, 2, 3],
    ace: [["roll", [tee, p, cup]]], marks: [p, at(13.4), at(17)],
    tests: [{ at: at(13.4), half: 0.07, speed: [11.6, 13.4] }],
    set: [["A", b(at(13.4)[0] - 1.1, 12.9, at(13.4)[0] + 1.1, 13.9), "His left hand, chopping"], ["B", b(at(17)[0] - 1.1, 16.5, at(17)[0] + 1.1, 17.5), "His right"], ["C", c(16.4, 2.4, 0.8), "Hot stones (bouncy)"], ["G", c(26.2, 3.4, 0.8), "Boulders"], ["G", c(24.8, 20.6, 0.8), ""], ["F", c(23.2, 15, 3), "Humps in the stone, up to 9 inches"], ["F", c(21.6, 6.6, 2.8), ""], ["F", c(18.4, 20.6, 1.8), ""], ["D", c(26.4, 11, 0.8), "A lady with cucumber on her eyes"], ["E", c(14.6, 12.6, 4.45), "The plunge pool"]],
    solid: ["C", "D", "E", "G"], wait: 0.6, built: true,
    way: "Round the plunge pool, over smooth warm stone that rises and falls like somebody's back. Nothing's flat and nothing's in a straight line, but the hollows are kind, and the cup's in one of them.",
    aceName: "You rang?",
    steps: ["Off the middle of the gong, by the plunge pool, and on to the massage table.", "Ring it nicely: firm, but not flat out. The masseur's chopping away, and only stops for that.", "He takes your ball in both hands, kneads it, cracks it, and rolls it off the end of the table to the cup, completely relaxed."],
    needs: ["Firm", "Bank"],
    miss: "Too soft and it only goes ting, and he doesn't hear. Too hard and he's got his fingers in his ears. Either way you're chopped back into the corner by the tee, feeling wonderful.",
    mess: "Hit the oil bottle and, on everybody else's next turn, a ball that stops near the cup is rolled out to eight feet from it.",
    view: "The pool (10) through the steamed-up glass. Bass from the ballroom (12) in the walls.",
  });
}
{
  const tee = [4, 26], star = [14.4, 18], out = [17.6, 12], cup = [28, 4];
  H.push({
    n: 12, name: "Double Booked", par: 4, stars: 150, tee, cup, cost: 0.8, arrive: 0,
    intro: "Mr and Mrs Pringle, meet Regional Sales.",
    place: "The ballroom, booked twice: a wedding on one half of a turning dance floor and a sales conference on the other. The staff keep swapping them round.",
    floors: [R(1, 1, 32, 29)],
    walls: [rim(16, 15, 5.5)], banks: [],
    gates: [[tee, star], [cup, out]].map(([p, q]) => edgeOf(16, 15, 5.5, p, q)),
    route: [tee, [20, 22.2], [26.2, 19], [26.2, 8], cup], open: [1, 2, 3],
    ace: [["roll", [tee, star]], ["ride", [star, [12.6, 15.6], [13.8, 12.4], out]], ["roll", [out, cup]]],
    marks: [star, out],
    tests: [{ at: star, stop: 0.45 }],
    set: [["A", c(14.4, 18, 0.7), "The star inlaid in the dance floor"], ["B", l([10.6, 15], [21.4, 15]), "The dividing wall. The whole floor turns, once somebody's on the star"], ...[[3.4, 18.4], [7.6, 13], [3.6, 8.4], [9.4, 5.2], [16.6, 25.4]].map(([x, z], i) => ["C", c(x, z, 1.25), i ? "" : "The wedding's tables"]), ...[[28.8, 11.4], [24.4, 17], [28.4, 21.6], [22.6, 24.6], [15.4, 4.4]].map(([x, z], i) => ["G", c(x, z, 1.25), i ? "" : "Regional Sales' tables"]), ["D", c(20.4, 7.6, 0.8), "Flip chart"], ["E", c(11.6, 22.2, 0.8), "Wedding cake, four tiers"], ["F", l([6.4, 9.2], [5, 15.6], [8.8, 23.8], [13.6, 23.4], [25.6, 20], [26, 11], [18.6, 1.9], [13, 2.4], [6.4, 9.2]), "Conga line, all the way round"]],
    solid: ["C", "D", "E", "G"], wait: 0.4, built: true,
    way: "In and out of the tables, round either side of the dance floor. There aren't any lanes: only gaps, and seven people doing the conga through them.",
    aceName: "The first dance",
    steps: ["Straight out from the tee on to the dance floor. No bank, and no waiting.", "Stop dead on the star. There's nothing to stop you but your own pace.", "That's what the band's been waiting for. A drum roll, a spotlight, and it's the first dance: everybody waltzes, the floor whirls you round one and a half times, and stops with a jerk that sends the ball on to the cup."],
    needs: ["Dead weight"],
    miss: "You're not on the list. Stop anywhere else and you're shown back to the door by the tee.",
    mess: "Hit the band's cymbal and the conga gets hold of everybody else: their aim sways about for their next turn.",
    view: "The spa (11) through the glass, and the lift doors, whose dial goes from 12 to 14.",
  });
}
{
  const tee = [27, 26.75], cup = [21.5, 3.75], p = offZ(tee, cup, 29.25), at = (z) => atZ(p, cup, z);
  H.push({
    n: 13, name: "There Is No Thirteen", par: 4, stars: 165, tee, cup, cost: 1, arrive: 3,
    intro: "Twelve, fourteen. We've never had any complaints.",
    place: "The landing between 12 and 14. Same carpet, same lamps, but the wallpaper doesn't quite join up. Behind it is a floor that was closed in 1931, with the breakfast things still out.",
    floors: [R(1, 24, 30, 29.5), R(1, 14.5, 6.5, 29.5), R(1, 14.5, 15, 20), R(9.5, 1, 15, 20), R(9.5, 1, 30, 6.5), alongZ(p, cup, 6.5, 24, 1.4)],
    walls: [[[15, 24], [30, 24]], [[15, 6.5], [30, 6.5]]],
    gates: [at(24), at(6.5)],
    banks: [[p[0] - 1.1, 29.25, p[0] + 1.1, 29.25]],
    route: [tee, [3.75, 26.75], [3.75, 17.25], [12.25, 17.25], [12.25, 3.75], cup],
    ace: [["roll", [tee, p, at(14)]], ["ride", [at(14), at(5.9)]], ["roll", [at(5.9), cup]]], marks: [at(26.6), at(24), at(14)],
    tests: [{ at: at(26.6), half: 0.4 }, { at: at(14), half: 0.105, speed: [0.5, 4.2] }],
    set: [["A", b(at(24)[0] - 1.3, 23.5, at(24)[0] + 1.3, 24.5), "Where the pattern's upside down. The middle one of three panels"], ["B", c(at(14)[0] - 1.1, 14, 0.7), "A bellhop, still on duty"], ["C", c(14.6, 25.6, 0.7), "Aspidistra"], ["D", c(3.7, 21.8, 0.7), "Fire bucket"], ["E", c(13.5, 11.3, 0.7), "Grandfather clock, stopped"], ["F", b(16, 4.2, 17.2, 5.4), "Lost luggage"]],
    solid: ["C", "D", "E", "F"], wait: 0.3, built: true,
    way: "Round the landing: along, up, across and up again to the lift. The whole thing's sinking towards the floor it hasn't got, five inches in 17 feet, so it's uphill to the first corner and everything wanders right after it. Four bends with banks.",
    aceName: "The missing floor",
    steps: ["Off the skirting and over the cold patch on the carpet, at the panel where the wallpaper's upside down. A ball that's gone cold goes straight through the wall.", "On the other side there's a bellhop who hasn't had a guest since 1931. Come to him dead straight, and slowly: any faster and it goes through him as well.", "He can't believe it. He picks your ball up, walks it to the lift, and up it goes to 14, and out to the cup."],
    needs: ["Observation", "Bank", "Straight line", "Soft touch"],
    miss: "He never sees it, or it's straight through him, and you're shown politely back to the landing. Any other panel's solid brick.",
    mess: "Ring for the lift and everybody else's next putt on this hole starts with the lights out.",
    view: "Nothing. There aren't any windows. Through the wall you can hear the ballroom (12).",
  });
}
{
  const tee = [4, 25.2], turn = [24, 25.2], cup = [24, 3.75];
  H.push({
    n: 14, name: "Room With a View", par: 5, stars: 180, tee, cup, cost: 1.5, arrive: 3,
    intro: "Mind the pigeons. Mind the gap. Mind out.",
    place: "Fourteen floors up with the window open: a stone ledge along the front of the hotel, a window cleaner's cradle, and the whole seafront underneath.",
    floors: [R(1, 23.5, 20, 30), R(14.5, 16.5, 20, 23.5, 0.8, { ramp: true }), R(9, 9.5, 20, 16.5, 1.6), R(1, 9.5, 9, 16.5, 0.8), R(1, 1, 9, 9.5), R(1, 1, 27, 6.5), R(20, 23.6, 26, 26.8, 0, risky), R(23.5, 6.5, 24.5, 25.2, 0, risky)],
    walls: [], banks: [face(tee, turn, cup, 1.3)],
    route: [tee, [17.25, 26.75], [17.25, 13], [5, 13.2], [4.2, 3.9], cup], open: [2, 3, 4],
    ace: [["roll", [tee, turn, [24, 16.9]]], ["ride", [[24, 16.9], [24, 15.5], [24, 5.9]]], ["roll", [[24, 5.9], cup]]], marks: [turn, [24, 15.5], [24, 5.9]],
    // (Set so that this flat model comes out where the game's own audit does.)
    tests: [{ at: [24, 17.4], half: 0.13, speed: [0.5, 6.6] }],
    set: [["A", b(22.6, 13.6, 25.4, 17.4), "The window cleaner's cradle. It hangs in a gap in the ledge"], ["B", l([20, 23.8], [20, 26.6]), "The open window"], ["C", c(25, 11.2, 0.35), "Pigeons"], ["D", c(10, 28.2, 0.8), "Trouser press"], ["E", c(12, 14.8, 0.75), "Tea and biscuits"], ["F", b(12, 4.4, 14, 5.6), "Somebody's hat box"], ["G", c(7, 11, 0.6), "Deckchair"], ["H", c(7.4, 7.4, 0.4), "The neighbours' gnome"]],
    solid: ["D", "E", "F", "G", "H"], wait: 0.5, built: true,
    way: "Up the steps from the bedroom and out: a big balcony, then the neighbours', a step down, then the next, and along to your own. There's no rail along the front of the top one, and it's only three feet across to the last. You needn't.",
    aceName: "Out on the ledge",
    steps: ["Out of the open window and off the stone gargoyle at the corner, then along a ledge a foot wide. It's dead straight or it's the seafront.", "The window cleaner's in his cradle, in the gap half way. Roll on to the middle of that, without going under the rail or shooting off the far end.", "He says good morning, gives your ball a polish, winches it across and tips it out on the balcony, a couple of feet from the cup."],
    needs: ["Dead straight line", "Pace", "Bank"],
    miss: "Off the ledge and it's all the way down to the beach: that's the putt and a penalty, the dearest miss in the hotel. Get as far as the cradle and slip off that, and you're bounced back up by the awning for nothing but the putt.",
    mess: "Bang on the window and the pigeons all take off at once. The next player's aim line wobbles.",
    view: "The best in the hotel: the pool (10), the front door (5), the pier, and the helicopter (17) coming in.",
  });
}
{
  const tee = [14, 3.4], t1 = [3, 3.4], t2 = [3, 24.4], cup = [13, 24.4];
  H.push({
    n: 15, name: "Fire Drill", par: 5, stars: 195, tee, cup, cost: 1, arrive: 3.5,
    intro: "Do not stop to collect your belongings. Or your ball.",
    place: "A smart corridor and the concrete back stairs beside it. The fire exit's locked, as it always is, unless the alarm's going.",
    floors: [R(6, 1, 31, 6.5), R(25.5, 1, 31, 18), R(6, 11.5, 31, 18), R(6, 11.5, 24, 29), R(1, 1, 6, 6.5, 0, risky), R(1, 1, 5, 27, -0.4, risky), R(1, 22.5, 6, 27, -0.4, risky)],
    walls: [[[6, 18.6], [9.3, 18.6]], [[12, 18.6], [18, 18.6]], [[20.5, 18.6], [24, 18.6]]], banks: [face(tee, t1, t2, 1.4), face(t1, t2, cup, 1.4)],
    route: [tee, [28.25, 3.75], [28.25, 14.75], [22, 15.8], [19.25, 18.6], cup], open: [3, 4],
    ace: [["roll", [tee, t1, t2, cup]]], marks: [t1, [3, 12], [6, 24.4]],
    tests: [{ at: [8.6, 3.4], half: 0.36 }, { at: [3, 12], half: 0.3 }, { at: [6, 24.4], half: 0.3, speed: [6.6, 30] }, { at: cup, half: 0.2, speed: [0, 5.22] }],
    set: [["A", c(3, 12, 0.7), "The smoke detector, low on the stairs. A ball on fire sets it off"], ["B", l([6, 22.8], [6, 26.8]), "The fire exit. It unlocks when the alarm goes, for just under two seconds"], ["C", c(20.4, 4.8, 0.7), "Fire extinguisher"], ["D", c(28.2, 9.4, 0.8), "Guests in dressing gowns, counting each other"], ["E", c(14, 14.6, 0.75), "Housekeeping trolley"], ["F", c(14.5, 22.3, 0.6), "Sand bucket"], ["G", l([32.6, 14.2], [25, 13.2], [21.5, 14.6], [19.25, 17.2], [19.25, 20], [21.6, 22.4], [23.4, 24.8], [26.2, 24.4]), "Everybody else, leaving in an orderly fashion"]],
    solid: ["C", "D", "E", "F"], block: ["F"], wait: 0.8, built: true,
    way: "The proper evacuation route: round two corners, and across the hall to the way out. There are two doorways: everybody else is filing through the near one in twos and threes, and there's always a gap coming, but they won't stop for you. The far one's clear, and further.",
    aceName: "This is not a drill",
    steps: ["Away from the arrows, through the flambé that the waiter's dropped, which sets light to the ball. Off the corner and down the back stairs.", "Straight under the detector: a burning ball sets off the alarm, and that unlocks the fire exit at the bottom.", "The sprinklers come on behind you and the lock drops again in a moment, so you can't dawdle. But the cup's only seven feet past the door."],
    needs: ["Working it out", "Two banks", "Pace"],
    miss: "Doused, in front of a locked door at the bottom of the stairs. The door's opened for you, so it's cost you the putt and no more.",
    mess: "Break the glass and the sprinklers go off over the last lane: everybody else's next putt there runs on.",
    view: "Out of the stair windows: the ledge (14). Up the stairwell: men in dark glasses (16).",
  });
}
{
  const cup = [16, 13], p = [9.6, 30.6], tee = atZ(p, cup, 28.4), at = (z) => atZ(p, cup, z);
  const gate = (r) => { const d = Math.hypot(p[0] - cup[0], p[1] - cup[1]); return [cup[0] + ((p[0] - cup[0]) * r) / d, cup[1] + ((p[1] - cup[1]) * r) / d]; };
  H.push({
    n: 16, name: "The Presidential Suite", par: 4, stars: 210, tee, cup, cost: 1, arrive: 3,
    intro: "Nothing to see here, sir. Keep moving, sir.",
    place: "The penthouse: a red carpet you're afraid to walk on, a President having a biscuit, and sixty large men with something in their ears.",
    floors: [R(1, 25, 31, 31), R(25.5, 1, 31, 31), R(13.2, 1, 31, 6.5), R(13.2, 1, 18.8, 15), { ring: [16, 13, 8.4], y: 0, risky: true }, alongZ(p, cup, 19, 25, 1.2)],
    walls: [], banks: [],
    route: [tee, [28.25, 28], [28.25, 3.75], [16, 3.75], cup],
    ace: [["roll", [tee, cup]]], marks: [gate(7.4), gate(5.2), gate(3)],
    // (Set so that this flat model comes out where the game's own audit does.)
    tests: [{ at: gate(3), half: 0.6, t: 0.13 }, { at: cup, half: 0.145, speed: [0.6, 3.6] }],
    set: [["A", l([10.8, 18.2], [8.9, 15.2], [8.6, 12], [10, 8.6]), "The outside ring of guards, which marches one way"], ["B", l([19.7, 16.7], [21, 14.4], [21, 11.4]), "The middle ring, the other"], ["C", l([13.4, 14.6], [13, 12.6]), "The inside ring, the quickest"], ["D", b(17, 26.2, 19, 27.8), "Metal detector"], ["E", c(28.1, 15, 0.9), "Grand piano"], ["F", c(22, 3.7, 0.7), "Fruit basket from the management"]],
    solid: ["D", "E", "F"], built: true,
    way: "Through the detector, round by the piano, and down the red carpet from the back. That's the way you're supposed to come, and they stand aside for it.",
    aceName: "A gap in security",
    steps: ["Straight at the President. No bank and no waiting.", "Three rings of bodyguards, each with one gap in it, and none of them facing you. As soon as you putt they're off at the double, round and round.", "One pace meets the first gap, and the second, and the third. It's the same one that stops at his feet."],
    needs: ["Exact pace", "Straight line"],
    miss: "Wrestled to the floor and shown back to the detector.",
    mess: "Set off the metal detector and they pat down the ball nearest the cup: it's moved back up the carpet.",
    view: "Fire engines on the seafront (15). Through the ceiling, rotor blades (17).",
  });
}
{
  const eye = [14, 17], cup = [17, 3.75], p = [14 - (15.75 * 3) / 13.25, 32.75], tee = atZ(p, cup, 30.4), at = (z) => atZ(p, cup, z);
  H.push({
    n: 17, name: "Helipad", par: 5, stars: 225, tee, cup, cost: 1, arrive: 3.2,
    intro: "Please hold on to your hat. And your ball.",
    place: "The roof: a big painted H, half the town's pigeons, and the President's helicopter hovering over the lot with its hook down.",
    floors: [R(1, 27, 36, 33), R(22, 20, 36, 27, -0.8), R(22, 12.5, 36, 20, -1.6), R(30.5, 6.5, 36, 12.5, -0.8, { ramp: true }), R(14, 1, 36, 6.5), { ring: [14, 17, 6.6], y: 0.4, risky: true }, alongZ(p, cup, 23, 27, 0.9, 0.2)],
    walls: [], banks: [],
    route: [tee, [30, 30], [31.4, 23.5], [33.25, 14], [33.25, 3.75], cup], open: [1, 2, 3],
    ace: [["roll", [tee, eye]], ["ride", [eye, at(5.9)]], ["roll", [at(5.9), cup]]], marks: [eye, at(5.9)],
    // (Set so that this flat model comes out where the game's own audit does.)
    tests: [{ at: eye, half: 0.09, speed: [2.8, 6.6] }],
    set: [["A", c(14, 17, 1), "The eye of the downdraught, right in the middle of the H. It's the only still air on the pad"], ["B", l([8.6, 13.6], [19.4, 20.4]), "The helicopter, and a gale blowing off the pad"], ["C", c(19, 29, 0.9), "Air conditioning"], ["D", c(34.4, 18.4, 0.7), "Man with two table tennis bats"], ["E", c(25.6, 23.6, 0.7), "Chimneys, and still air behind them"], ["E", c(26.2, 16.4, 0.7), ""], ["F", l([22, 23.5], [36, 23.5]), "Gusts off the blades, one roof and then the other"], ["F", l([22, 16.25], [36, 16.25]), ""], ["G", c(21.8, 3.7, 0.6), "Television aerial"]],
    solid: ["C", "D", "E", "G"], block: ["G"], wait: 0.4, built: true,
    way: "Down two steps on to the lower roofs, and back up a ramp. Each roof gets the draught off the helicopter's blades by turns, so go when it drops, or go behind a chimney, where it doesn't reach.",
    aceName: "The eye of the storm",
    steps: ["Straight out across the pad, under the helicopter. No bank and no waiting.", "The wind blows outwards from the middle of the H, so it makes any mistake bigger. The very centre's the only still place, and that's where the hook is.", "Dead centre, and slow enough to be caught, and up it goes: over the gap on the end of a rope, and down by the lift tower, a yard from the cup."],
    needs: ["Accuracy", "Pace"],
    miss: "Off the edge. Helipads have a safety net, so it only costs the putt: a man with a torch hands your ball back at the tee.",
    mess: "Wave the table tennis bats and the helicopter gives it everything: every other ball out on the roof is blown back round a corner.",
    view: "All of it: the town, the pier, the pool (10) like a stamp, and the open hatch of the laundry chute (18).",
  });
}
{
  const tee = [20.1, 2], mouth = [9, 6.5], cup = [20, 36.25], doors = [13.4, 4.716];
  H.push({
    n: 18, name: "Checking Out", par: 7, stars: 240, tee, cup, cost: 1, arrive: 6,
    intro: "We do hope you enjoyed your stay. Taxi's waiting.",
    place: "The whole hotel, top to bottom: from the roof down past every floor you've played, to the front desk, with everybody you've met on the way out too.",
    floors: [R(1, 1, 37, 6.5, 12), R(31.5, 1, 37, 17, 10, {}), R(9.5, 11.5, 37, 17, 8), R(9.5, 11.5, 15, 28, 6), R(9.5, 22.5, 37, 28, 4), R(31.5, 22.5, 37, 39, 2), R(17, 33.5, 37, 39, 0), R(10, 34.8, 17, 37.7, 0, risky)],
    walls: [], banks: [],
    extent: [1, 1, 37, 39],
    route: [tee, [34.25, 3.75], [34.25, 14.25], [12.25, 14.25], [12.25, 25.25], [34.25, 25.25], [34.25, 36.25], cup],
    ace: [["roll", [tee, mouth]], ["ride", [mouth, [7.4, 9.4], [3.2, 12], [7, 15.4], [3.2, 19], [7, 22.6], [3.2, 26.4], [6, 30.6], [7.4, 34.6], [10.6, 36.25]]], ["roll", [[10.6, 36.25], cup]]],
    marks: [doors, mouth, [10.6, 36.25]],
    // (Set so that this flat model comes out where the game's own audit does.)
    tests: [{ at: doors, half: 1.5, t: 0.6 }, { at: mouth, half: 0.1, speed: [5.4, 6.5] }],
    set: [["A", l([8, 9.4], [3.2, 12], [7, 15.4], [3.2, 19], [7, 22.6], [3.2, 26.4], [6, 30.6], [7.4, 34.6]), "The laundry chute, with a flap at every floor"], ["B", b(1.2, 8.6, 2.2, 34), "The lift. It shuts the flap at every floor it gets to before you"], ["C", c(26.6, 2.7, 0.7), "The window cleaner, having his sandwiches"], ["D", c(23.4, 15.5, 0.8), "The boot boy, with everybody's shoes"], ["E", c(13, 20, 0.7), "Dad, with the suitcases"], ["F", c(22, 24, 0.9), "The wedding cake, what's left of it"], ["G", c(34.2, 31, 0.8), "Bodyguard"], ["H", b(26, 37.3, 27.6, 38.5), "The desk bell"], ["I", l([13.4, 1], [13.4, 6.5]), "The lift doors. Open for a moment every 5 seconds"]],
    solid: ["C", "D", "E", "F", "G", "H"], block: ["C"], built: true,
    way: "Down the grand staircase, floor by floor, with one of your fellow guests in the way on each. The longest hole in the hotel, and the easiest to follow.",
    aceName: "Express check-out",
    steps: ["Wait for the ding. When the lift doors open there's a straight putt through them, slantwise, into the laundry chute.", "Then it's a race. The lift sets off as you go in, and shuts the flap at every floor it gets to first. Quick enough and you beat it all the way down; too quick and you burst out through the side.", "It drops you on the end of the front desk, going as fast as you went in. Then it's ten feet along the marble, past the visitors' book, to the cup. Ding!"],
    needs: ["Timing", "Straight line", "Pace"],
    miss: "Out at the ninth floor with the sheets, and carried back up to the top.",
    mess: "Hit the desk bell and every guest on the stairs hurries for the taxi, sweeping the balls down there back a floor.",
    view: "Every floor of it, all the way down. The lights go off behind you as you leave.",
  });
}
export const HOLES = H;
