// The Grand Bogey: the plan for a seventh course, one that's unlocked a hole at a time, as data.
//
// Laid out like docs/royal-albatross/holes.mjs (x = east, z = south, a unit is a foot, y is up,
// each hole with its own 0,0), and drawn and checked by the same rules. What's new here:
//
//   stars   how many it takes to get this hole's key
//   solid   things on the usual way that a ball has to go round (what moves can be waited for)
//   block   what's right across the last stretch, so one hard putt round the banks doesn't run on into the cup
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
  const tee = [4, 19.5], door = [13, 17], cup = [6, 3.5], p = offZ(tee, door, 22);
  H.push({
    n: 2, name: "Hot Wash", par: 3, stars: 20, tee, cup, cost: 0.8, arrive: 6,
    intro: "Do not overload the machine. Do not climb in the machine.",
    place: "The hotel laundry: tiled walls, sheets like sails, and a tumble dryer with a glass door as big as a garage.",
    floors: [R(1, 17, 24, 22), R(18.5, 1, 24, 22), R(1, 1, 24, 6), R(10.4, 6, 14.8, 7.4, 0, risky)],
    walls: [], banks: [[p[0] - 1.1, 22, p[0] + 1.1, 22]],
    route: [tee, [21.25, 19.5], [21.25, 3.5], cup],
    ace: [["roll", [tee, p, door]], ["ride", [door, [13, 14.5], [15.6, 12], [13, 9.4], [10.4, 12], [13, 14.5], [15.6, 12], [13, 7]]], ["roll", [[13, 7], cup]]],
    marks: [p, door, [13, 7]],
    tests: [{ at: door, half: 0.13, speed: [5.58, 6.42], t: 0.17 }],
    set: [["A", c(13, 12, 3.6), "The dryer. It turns for 8 seconds, pings, and throws out whatever's in it"], ["B", l([16.2, 16.4], [18, 16.4]), "The dial, counting down to the ping"], ["C", b(16, 17.5, 17.2, 18.7), "Laundry basket on wheels"], ["D", c(19.5, 11, 0.62), "A pile of pillows"], ["E", b(15.35, 2.95, 15.85, 5.8), "Ironing board, across most of the way to the cup"]],
    solid: ["C", "D", "E"], block: ["E"], built: true,
    way: "Along past the basket, up between the shelves and back under the sheets, with a bank at both corners.",
    aceName: "Ping!",
    steps: ["Off the bottom skirting and in at the glass door, with enough pace to get up over the lip. Too much and it comes straight back off the drum.", "Get in for the last turn and a half. Any sooner and it's been round too often: it's thrown out dizzy, back into the lane.", "On the ping it's thrown out of the back, and still has to roll across to the cup. How fast you went in is how fast it comes out."],
    needs: ["Bank", "Pace", "Timing"],
    miss: "It rattles round and drops out of the door you went in by. It costs the putt.",
    mess: "Hit the soap powder and suds fill the last lane: everybody else's next putt there slides on further than they meant.",
    view: "Out to the yard (1), and the hatch where the dumb waiter (3) comes down.",
  });
}
{
  const tee = [4, 4], hatch = [6, 13], cup = [13, 6.5], p = offX(tee, hatch, 1);
  H.push({
    n: 3, name: "The Dumb Waiter", par: 4, stars: 30, tee, cup, cost: 0.9, arrive: 3.8,
    intro: "Three floors, one lift, and it's for the soup.",
    place: "The kitchens in the middle of dinner: copper pans like bathtubs, a very loud chef, and a little lift going up and down with the plates.",
    floors: [R(1, 1, 6, 23), R(1, 17.5, 23, 23), R(17.5, 9.5, 23, 17.5, 0.75, { ramp: "N" }), R(9, 3.5, 23, 9.5, 1.5)],
    walls: [], banks: [[1, p[1] - 1.1, 1, p[1] + 1.1]],
    route: [tee, [3.5, 20.25], [20.25, 20.25], [20.25, 6.5], cup],
    ace: [["roll", [tee, p, hatch]], ["ride", [hatch, [8, 13], [8, 8.2], [9.6, 8.2]]], ["roll", [[9.6, 8.2], cup]]],
    marks: [p, hatch, [9.6, 8.2]],
    tests: [{ at: hatch, half: 0.13, speed: [3.3, 4.23], t: 0.17 }],
    set: [["A", b(6.3, 11.7, 9.4, 14.3), "The dumb waiter. Its hatch is open for a moment every 7 seconds"], ["B", b(6.4, 8.9, 8.6, 9.7), "The bell board. The lamp shows which floor it's going to next: soup, fish or pudding"], ["C", c(11, 18.7, 0.75), "Stockpot, bubbling"], ["D", b(16.35, 5.4, 16.85, 9.3), "Pepper mills, across most of the way to the cup"]],
    solid: ["C", "D"], block: ["D"], built: true,
    way: "Down past the hatch, along between the ranges, and up the ramp to the pass. It's a gentle ramp, with sides.",
    aceName: "Going up",
    steps: ["Off the left-hand tiles, gently, across to the hatch.", "Only one trip in three goes to the pass, where the cup is. The bell board shows the next one: go when the fish lamp's lit.", "It has to roll in and stay in, under the plates. At the top the hatch tips it out, and it rolls the last few feet by itself."],
    needs: ["Observation", "Bank", "Soft pace"],
    miss: "Shut hatch: you're on the kitchen floor. Wrong floor: the soup comes back, with your ball in it, to the bottom of the shaft.",
    mess: "Ring the chef's bell and he shouts \"Service!\": the next trip goes to a different floor from the one on the board.",
    view: "The laundry (2) through the steam. Up the shaft there's a glimpse of the lobby (4).",
  });
}
{
  const tee = [4, 25], inlet = [13, 22], cup = [15.5, 3.75], p = offZ(tee, inlet, 27.75);
  H.push({
    n: 4, name: "Please Ring for Service", par: 5, stars: 42, tee, cup, cost: 0.9, arrive: 2.6,
    intro: "Somebody will be with you shortly. They won't.",
    place: "Reception: marble, brass, potted palms, and miles of glass message tube looping over the desk with notes flying round it.",
    floors: [R(1, 22, 28, 28), R(22, 12, 28, 28), R(1, 12, 28, 17.5), R(1, 1, 6.5, 17.5), R(1, 1, 21, 6.5)],
    walls: [], banks: [[p[0] - 1.1, 27.75, p[0] + 1.1, 27.75]],
    route: [tee, [25, 25], [25, 14.75], [3.75, 14.75], [3.75, 3.75], cup],
    ace: [["roll", [tee, p, inlet]], ["ride", [inlet, [13, 19.7], [20.6, 19.7], [20.6, 9.4], [24.4, 9.4], [24.4, 3.75], [20.4, 3.75]]], ["roll", [[20.4, 3.75], cup]]],
    marks: [p, inlet, [20.4, 3.75]],
    tests: [{ at: inlet, half: 0.19, speed: [1.91, 3.2], t: 0.17 }],
    set: [["A", b(12.2, 20.6, 13.8, 22), "The tube's brass flap. It opens for a moment on the third ding, to take a message"], ["B", c(17.6, 20.4, 0.7), "The desk bell, and a guest who won't stop ringing it"], ["C", c(18.5, 23.7, 0.7), "Luggage trolley"], ["D", c(13.9, 13.6, 0.62), "Potted palms"], ["D", c(9.3, 16.4, 0.62), ""], ["E", c(10.1, 2, 0.7), "Suitcases nobody's claimed"]],
    solid: ["C", "D", "E"], built: true,
    way: "Along the front of the desk, back between the palms, and up behind to the key rack. Four easy bends, all with banks.",
    aceName: "By return of post",
    steps: ["Off the front skirting, and let it die as it gets back to the desk. The tube only sucks in what's nearly stopped.", "The guest dings three times, a second apart, and has a sulk. The flap opens on the third.", "Round the ceiling through the glass, for everyone to see, and out behind the desk. It comes out at a walk and has to roll in."],
    needs: ["Rhythm", "Dead weight", "Bank"],
    miss: "It rolls on by, or stops in front of a shut flap. You've still got the long way to go.",
    mess: "Hit the bell yourself and the porter comes: he puts the ball nearest the cup on his trolley and wheels it back round the corner.",
    view: "The revolving door (5) and breakfast (6). Up the stairwell to the first bedroom doors (7).",
  });
}
{
  const tee = [4, 24], mouth = [10, 19.4], cup = [3, 4], p = offZ(tee, mouth, 27.25);
  H.push({
    n: 5, name: "Going Round Again", par: 4, stars: 54, tee, cup, cost: 0.9, arrive: 4,
    intro: "In, round, out. In theory.",
    place: "The front steps and the revolving door: four mahogany leaves on a brass post, and a family who've been in it since Tuesday.",
    floors: [R(1, 20, 28, 27.5), { ring: [10, 16, 3.4], y: 0, risky: true }, R(8.6, 18, 11.4, 20, 0, risky), R(22, 1, 28, 27.5), R(1, 1, 28, 7), R(1, 14.6, 7.4, 17.4, 0, risky), R(1, 7, 5, 17.4, 0, risky)],
    walls: [], banks: [[p[0] - 1.1, 27.25, p[0] + 1.1, 27.25], face([6.6, 16], [3, 16], [3, 4])],
    route: [tee, [25, 23.75], [25, 4], cup],
    ace: [["roll", [tee, p, mouth]], ["ride", [mouth, [12.1, 18.1], [12.9, 16], [12.1, 13.9], [10, 13.1], [7.9, 13.9], [6.8, 16]]], ["roll", [[6.8, 16], [3, 16], [3, 4]]]],
    marks: [p, mouth, [3, 16]],
    tests: [{ at: mouth, half: 0.15, speed: [3.54, 4.39], t: 0.17 }],
    set: [["A", c(10, 16, 0.4), "The revolving door: four leaves, once round every 5 seconds"], ["B", c(15.5, 21.6, 0.5), "The doorman"], ["C", c(23.5, 12.4, 0.6), "Umbrella stand"], ["D", c(15.1, 2.1, 0.65), "Newspaper racks"], ["D", c(10.4, 5.5, 0.65), ""], ["E", b(8.4, 20, 8.8, 21.1), "A rope across, so nobody goes straight in off the tee"]],
    solid: ["B", "C", "D"], built: true,
    way: "Past the doorman, in at the side entrance, and back along the lobby to the welcome mat.",
    aceName: "Three quarters of the way",
    steps: ["Off the kerb and into the door just after a leaf has gone by.", "At a walk, the next leaf catches you up and sweeps you round. Quicker than that and you hit the leaf in front and come out where you went in.", "The way out you want is the third, not the second. It flings you out, faster the quicker you went in, off the brass kick plate and down the side to the mat."],
    needs: ["Timing", "Pace", "Bank"],
    miss: "Out you come on the pavement again, facing the wrong way.",
    mess: "Hit the brass push plate and the door goes round at double speed for everybody else's next turn.",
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
    route: [tee, [4.25, 24.1], [25, 24.1], [25, 11.75], cup],
    ace: [["roll", [tee, turn, slot]], ["ride", [slot, [16.6, 22.5], [18.6, 20.4], [18.6, 19], [12, 19], [12, 21.9], [16.6, 21.9], [16.2, 18.6], [13.5, 18.4], [13.5, 17.4]]], ["roll", [[13.5, 17.4], cup]]],
    marks: [turn, slot, [13.5, 15]],
    tests: [{ at: slot, half: 0.27, speed: [3.73, 6.27], t: 0.17 }],
    set: [["A", b(13.5, 20, 18.4, 23.6), "The conveyor toaster. There's a slice every second and a half, and a ball fits in between"], ["B", l([12.3, 14.7], [14.7, 14.7]), "A wall of butter. Cold balls stop. Hot ones melt through"], ["C", c(20.4, 21, 0.62), "Cereal dispenser, leaking"], ["D", c(23.4, 17.6, 0.45), "A man with four plates"], ["E", c(18.6, 10.1, 0.66), "Marmalade pots"]],
    solid: ["C", "D", "E"], built: true,
    way: "Down past the juice, along below the toaster, round the man with the plates and back along the hot counter.",
    aceName: "Round twice, for luck",
    steps: ["Off the bank at the first bend, the same one everybody uses, but nearer the inside.", "Into the toaster between two slices, at the belt's pace or a little more. It comes out warm, down the rack, and in again on its own. Now it's red hot.", "It rolls off the end at the butter, melts straight through and carries on to the cup. Only a ball that went in cleanly comes out facing the right way."],
    needs: ["Bank", "Timing", "Pace"],
    miss: "It bumps a slice and drops off the side of the belt, back in the lane. You can carry on from there.",
    mess: "Turn the toaster's dial with a ball and it fills the room with smoke: nobody else can see their aim line on their next turn.",
    view: "Through the arch to the lobby (4), with the revolving door (5) beyond.",
  });
}
{
  const tee = [25, 3.75], cup = [19, 22.75], p = offZ(tee, cup, 1.25), at = (z) => atZ(p, cup, z);
  H.push({
    n: 7, name: "Do Not Disturb", par: 4, stars: 78, tee, cup, cost: 1, arrive: 2,
    intro: "Sssh.",
    place: "A second floor corridor at two in the morning: worn carpet, humming lights, a row of shoes out to be cleaned, and a lot of snoring.",
    floors: [R(1, 1, 28, 6.5), R(1, 1, 6.5, 25.5), R(1, 20, 28, 25.5), alongZ(p, cup, 6.5, 20, 1)],
    walls: [], banks: [[p[0] - 1.1, 1.25, p[0] + 1.1, 1.25]],
    route: [tee, [3.75, 3.75], [3.75, 22.75], cup],
    ace: [["roll", [tee, p, cup]]], marks: [p, at(7), at(13.5)],
    tests: [{ at: at(7), half: 0.31, t: 0.27 }, { at: at(13.5), half: 0.45, speed: [0, 8.1] }, { at: cup, half: 0.18, speed: [0, 4.61] }],
    set: [["A", b(at(7)[0] - 1.2, 6.5, at(7)[0] + 1.2, 7.3), "The door of number 7. The boot boy opens it every 8 seconds to put a pair of shoes back"], ["B", b(23.4, 10.6, 27.4, 14.6), "The guest, asleep. The lamp by the bed flickers if you're nearly too loud"], ["C", c(14, 1.85, 0.6), "Shoes, in pairs"], ["C", c(9.4, 4.7, 0.6), ""], ["D", c(4.7, 13.1, 0.66), "Breakfast tray on the floor"], ["E", c(11.7, 24.65, 0.5), "A guest looking for the ice machine"], ["F", c(16.2, 21.5, 0.8), "Somebody's luggage"]],
    solid: ["C", "D", "E", "F"], built: true,
    way: "Along the corridor between the shoes, round two corners, and back past the ice machine. Bump what you like: only the guest in 7 minds.",
    aceName: "On tiptoe",
    steps: ["Off the top skirting and in at number 7 while the boot boy has it open.", "Past the bed at no more than a jog. Any faster and the floorboards creak.", "Out of the far door, which is only on the latch, and across the other corridor to the cup. Quiet enough not to wake him is only just hard enough to get there."],
    needs: ["Pace", "Timing", "Bank"],
    miss: "He wakes up, and puts you out of the door you came in by. Too soft and you're left on his rug, with a putt out.",
    mess: "Kick a pair of shoes down the corridor and every other ball lying in it gets a door opened on it, and is knocked 7 feet back.",
    view: "Down the stairwell to the lobby (4). Next door, somebody's bouncing on the beds (8).",
  });
}
{
  const tee = [4, 25], ramp = [7, 14], cup = [22, 13], p = offX(tee, ramp, 1.25);
  H.push({
    n: 8, name: "Twin Beds", par: 3, stars: 90, tee, cup, cost: 0.8, arrive: 9,
    intro: "You did ask for a double.",
    place: "A family room seen from the carpet: two sprung beds like hillsides, a dropped teddy, and somebody rolling over.",
    floors: [R(1, 1, 7, 28), R(1, 1, 25, 6.5), R(19, 1, 25, 17)],
    walls: [], banks: [[1.25, p[1] - 1.1, 1.25, p[1] + 1.1]],
    route: [tee, [4, 3.75], [22, 3.75], cup],
    ace: [["roll", [tee, p, ramp]], ["air", [ramp, [8.8, 12.8], [10.4, 11.8]]], ["air", [[10.4, 11.8], [12.8, 10.6], [15.6, 9.8]]], ["air", [[15.6, 9.8], [17.8, 9.8], [19.6, 10.8]]], ["roll", [[19.6, 10.8], cup]]],
    marks: [p, [10.4, 11.8], [15.6, 9.8]],
    // (A shade tighter than it was built, so that this flat model comes out where the game's own audit does.)
    tests: [{ at: ramp, half: 0.17, speed: [8.55, 9.4], t: 0.21 }],
    set: [["A", b(7.9, 7.9, 12.3, 16), "The first bed. The turned-down corner makes a ramp"], ["B", b(13.7, 7.9, 18.5, 16), "The second bed. Dad rolls over in it every 6 seconds, and the middle's only free for one of them"], ["C", c(4.6, 11.4, 0.7), "Teddy"], ["D", c(12, 3.5, 0.7), "Open suitcase"], ["E", c(16.4, 5.2, 0.55), "Slippers"]],
    solid: ["C", "D", "E"], built: true,
    way: "Round the outside of the beds: past the teddy, between the suitcase and the wall, and down to the bedside rug.",
    aceName: "No jumping on the beds",
    steps: ["Off the left-hand skirting and up the turned-down blanket, quick enough to take off.", "The first mattress throws you as far as you came. A narrow range of pace lands in the middle of the second; short, and you go down the gap between them.", "Bounce there while dad's over on his own side, off the headboard, and down on to the rug with a few feet still to roll."],
    needs: ["Pace", "Accuracy", "Timing"],
    miss: "Down between the beds. It rolls out at the foot, back in the first lane.",
    mess: "Hit the alarm clock and dad sits bolt upright: there's no room in his bed on anybody else's next turn.",
    view: "The corridor (7) under the door, and the minibar (9) glowing through the wall.",
  });
}
{
  const tee = [23, 23], cup = [17, 3.75], p = offZ(tee, cup, 25.75), at = (z) => atZ(p, cup, z);
  H.push({
    n: 9, name: "The Minibar", par: 4, stars: 105, tee, cup, cost: 1.1, arrive: 3,
    intro: "It's only a small bottle of water. It's nine pounds.",
    place: "Midnight, by the light of the minibar: tiny bottles standing like skittles on a glass shelf, and a price list as long as the hole.",
    floors: [R(1, 20, 26, 26), R(1, 11.5, 6.5, 26), R(1, 11.5, 13, 16.5), R(7.5, 1, 13, 16.5), R(7.5, 1, 26, 6.5), alongZ(p, cup, 6.5, 20, 1.3)],
    walls: [], banks: [[p[0] - 1.1, 25.75, p[0] + 1.1, 25.75]],
    route: [tee, [3.75, 23], [3.75, 14], [10.25, 14], [10.25, 3.75], cup],
    ace: [["roll", [tee, p, cup]]], marks: [p, at(18.4), at(11)],
    tests: [{ at: at(19), half: 0.37, t: 0.34 }, { at: at(16), half: 0.26 }, { at: at(12.5), half: 0.26 }, { at: at(9), half: 0.26 }, { at: cup, half: 0.15, speed: [0, 4.44] }],
    set: [["A", b(at(19)[0] - 1.4, 18.8, at(19)[0] + 1.4, 19.7), "The fridge door. The night porter helps himself every 9 seconds"], ["B", c(at(16)[0] - 0.92, 16, 0.4), "Miniatures. The gaps are under a foot wide, and staggered"], ["B", c(at(12.5)[0] + 0.92, 12.5, 0.4), ""], ["B", c(at(9)[0] - 0.92, 9, 0.4), ""], ["C", c(14, 24.7, 0.7), "Champagne bucket"], ["D", c(4.6, 18.4, 0.55), "Room service tray"], ["E", c(14.4, 2.3, 0.5), "Old bills, on a spike"]],
    solid: ["C", "D", "E"], built: true,
    way: "Along the carpet, up round the wardrobe in two short bends, and back along the desk. Nothing on it costs extra.",
    aceName: "Just looking",
    steps: ["Off the skirting, square through the fridge while the porter's got the door open.", "Between three miniatures, left, right and left. It's one dead straight line, and there's a hand's width to spare on each side.", "Touch nothing and you roll out over the lip at the cup. The shelf's cold and slick, so it's an easy putt to hit too hard."],
    needs: ["Dead straight line", "Bank", "Timing", "Pace"],
    miss: "Each miniature you knock over goes on your bill: a penalty stroke, once a putt. About half of a careful player's misses hit one. The rest roll through and leave you near the cup.",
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
    tests: [{ at: mouth, half: 0.18, speed: [6.79, 8.01], t: 0.18 }],
    set: [["A", c(16, 12.8, 3.8), "The water slide, one and a half times round and out over the pool"], ["B", b(8.7, 16.4, 13.3, 23), "The pool cover, wound out and back every 10 seconds"], ["C", c(18.7, 5.75, 0.8), "Sunloungers, with towels on"], ["C", c(22.8, 2, 0.8), ""], ["H", b(1.2, 21.6, 4.1, 22.4), "A stack of loungers, across the way"], ["D", c(28.1, 20.6, 0.75), "Lifeguard's chair"], ["E", c(15, 25.8, 0.8), "A lounger with a man on it"], ["G", c(8.6, 4.35, 0.55), "Cocktails"], ["F", b(7.6, 8, 24.4, 23.4), "The pool"]],
    solid: ["C", "D", "E", "G", "H"], block: ["H"], built: true,
    way: "Along the deck, down the ramp and round the pool past the lifeguard. There's a raised edge all the way, so nothing on the usual way goes in the water.",
    aceName: "Head first",
    steps: ["Off the top rail, off the end one, and into the mouth of the slide.", "Slow, and you stick half way down; fast, and you're over the side.", "It shoots you out across the pool, so the cover has to be out to land on. It sets off on the lifeguard's third whistle, and it's out by the time you get there. Then a few feet of tiles to the cup."],
    needs: ["Two banks", "Pace", "Timing"],
    miss: "In the pool, for a penalty. Too slow, and you're carried back up to the deck.",
    mess: "Put a towel on it: hit the towel bin and a lounger shuffles across the last stretch for everybody else's next turn.",
    view: "Up the whole front of the hotel to the window cleaner (14) and the helicopter (17). Steam from the spa (11).",
  });
}
{
  const tee = [4, 3.75], cup = [9.5, 21.5], p = offX(tee, cup, 1), at = (z) => atZ(p, cup, z);
  H.push({
    n: 11, name: "Deep Tissue", par: 4, stars: 135, tee, cup, cost: 1, arrive: 3,
    intro: "You may feel a little pressure.",
    place: "The spa: whale music, warm stone, thick steam, and a very keen masseur with hands like shovels.",
    floors: [R(1, 1, 28, 6.5), R(1, 1, 6.5, 12), R(22.5, 1, 28, 24.5), R(6.5, 18.5, 28, 24.5), alongZ(p, cup, 12, 18.5, 1)],
    walls: [], banks: [[1, p[1] - 1.1, 1, p[1] + 1.1]],
    route: [tee, [25.25, 3.75], [25.25, 21.5], cup],
    ace: [["roll", [tee, p, cup]]], marks: [p, at(13.4), at(17)],
    tests: [{ at: at(13.4), half: 0.18, t: 0.17 }, { at: at(17), half: 0.18, t: 0.17 }, { at: cup, half: 0.13, speed: [0, 3.75] }],
    set: [["A", b(at(13.4)[0] - 1.1, 12.9, at(13.4)[0] + 1.1, 13.9), "His left hand. Chop, chop, chop, then a rest"], ["B", b(at(17)[0] - 1.1, 16.5, at(17)[0] + 1.1, 17.5), "His right, just under a second behind"], ["C", c(13, 2, 0.8), "Hot stones (bouncy)"], ["C", c(18, 4.8, 0.8), ""], ["D", c(25.2, 12.4, 0.8), "A lady with cucumber on her eyes"], ["E", b(16.8, 22.3, 17.6, 24.3), "Pile of warm towels"]],
    solid: ["C", "D", "E"], block: ["E"], built: true,
    way: "Along between the hot stones, past the lady with the cucumber and back by the towels. The steam's only over the massage table.",
    aceName: "Between the chops",
    steps: ["Off the wall of the plunge pool and on to the massage table.", "Two hands, chopping in turn. There's one pace that gets you under the left and then under the right, and it has to be there just after his third chop.", "Off the end of the table with just enough left to die at the cup."],
    needs: ["Rhythm", "Pace", "Bank"],
    miss: "Chopped back into the corner by the tee, feeling wonderful.",
    mess: "Hit the oil bottle and, on everybody else's next turn, a ball that stops near the cup is rolled out to eight feet from it.",
    view: "The pool (10) through the steamed-up glass. Bass from the ballroom (12) in the walls.",
  });
}
{
  const tee = [4, 26], star = [14.4, 18], out = [17.6, 12], cup = [13, 4], p = offZ(tee, star, 29);
  H.push({
    n: 12, name: "Double Booked", par: 4, stars: 150, tee, cup, cost: 0.8, arrive: 0,
    intro: "Mr and Mrs Pringle, meet Regional Sales.",
    place: "The ballroom, booked twice: a wedding on one half of a turning dance floor and a sales conference on the other. The staff keep swapping them round.",
    floors: [R(1, 23, 32, 29), R(26, 12.2, 32, 29), { ring: [16, 15, 5.5], y: 0, risky: true }, alongZ(p, star, 19, 23, 1), R(22.5, 1, 32, 6.5), R(26.5, 1, 32, 18), R(1, 1, 32, 6.5), alongZ(cup, out, 6.5, 11, 1)],
    walls: [], banks: [[p[0] - 1.1, 29, p[0] + 1.1, 29]],
    route: [tee, [29, 26], [29, 3.75], cup],
    ace: [["roll", [tee, p, star]], ["ride", [star, [12.6, 15.6], [13.8, 12.4], out]], ["roll", [out, cup]]],
    marks: [p, star, out],
    tests: [{ at: star, stop: 0.5, t: 0.55 }],
    set: [["A", c(14.4, 18, 0.7), "The star inlaid in the dance floor"], ["B", l([10.6, 15], [21.4, 15]), "The dividing wall. Every 12 seconds the whole floor turns half way round"], ["C", c(15.2, 25, 0.85), "The top table"], ["D", c(28.6, 13, 0.8), "Flip chart"], ["E", c(20.6, 2.2, 0.8), "Wedding cake, four tiers"], ["F", c(23.4, 28.1, 0.7), "Conga line"]],
    solid: ["C", "D", "E", "F"], built: true,
    way: "Past the top table, up behind the conference and round the cake. Wide lanes, and only two bends.",
    aceName: "Change partners",
    steps: ["Off the bottom skirting and out on to the dance floor.", "Stop dead on the star, during the band's drum roll. Five bulbs count you in to it. There's nothing to stop you but your own pace.", "The floor swings you round through the wall to the other party, and stops with a jerk that sends the ball on. From the star that's at the cup."],
    needs: ["Dead weight", "Bank", "Timing"],
    miss: "You're not on the list. Stop anywhere else, or at any other time, and you're shown back to the door by the tee.",
    mess: "Hit the band's cymbal and the conga gets hold of everybody else: their aim sways about for their next turn.",
    view: "The spa (11) through the glass, and the lift doors, whose dial goes from 12 to 14.",
  });
}
{
  const tee = [27, 26.75], cup = [21.5, 3.75], p = offZ(tee, cup, 29.5), at = (z) => atZ(p, cup, z);
  H.push({
    n: 13, name: "There Is No Thirteen", par: 4, stars: 165, tee, cup, cost: 1, arrive: 3,
    intro: "Twelve, fourteen. We've never had any complaints.",
    place: "The landing between 12 and 14. Same carpet, same lamps, but the wallpaper doesn't quite join up. Behind it is a floor that was closed in 1931, with the breakfast things still out.",
    floors: [R(1, 24, 30, 29.5), R(1, 14.5, 6.5, 29.5), R(1, 14.5, 15, 20), R(9.5, 1, 15, 20), R(9.5, 1, 30, 6.5), alongZ(p, cup, 6.5, 24, 1.4)],
    walls: [[[15, 24], [30, 24]], [[15, 6.5], [30, 6.5]]],
    gates: [at(24), at(6.5)],
    banks: [[p[0] - 1.1, 29.5, p[0] + 1.1, 29.5]],
    route: [tee, [3.75, 26.75], [3.75, 17.25], [12.25, 17.25], [12.25, 3.75], cup],
    ace: [["roll", [tee, p, cup]]], marks: [at(26.4), at(24), at(14)],
    crates: [["Ghost", at(26.8)]],
    tests: [{ at: at(26.8), half: 0.35 }, { at: at(24), half: 0.29, t: 0.4 }, { at: at(14), half: 0.27, t: 0.18 }, { at: cup, half: 0.14, speed: [0, 4.33] }],
    set: [["A", b(at(24)[0] - 1.3, 23.5, at(24)[0] + 1.3, 24.5), "Where the pattern's upside down. It's one of three panels, a different one each round"], ["B", c(at(14)[0] - 1.1, 14, 0.7), "A bellhop, still on duty. You only see him from the other side"], ["C", c(14.6, 25.6, 0.7), "Aspidistra"], ["D", c(3.7, 21.8, 0.7), "Fire bucket"], ["E", c(13.5, 11.3, 0.7), "Grandfather clock, stopped"], ["F", b(16, 4.2, 17.2, 5.4), "Lost luggage"]],
    solid: ["C", "D", "E", "F"],
    way: "Round the landing: along, up, across and up again to the lift. Four bends with banks and nothing that moves.",
    aceName: "The missing floor",
    steps: ["Find the join in the wallpaper before you putt. Each of the three panels has its own bank shot.", "Off the skirting, over the Ghost crate, and use it before you reach the wall. A ghost goes straight through. A ball doesn't.", "On the other side the bellhop's walking up and down, and he can touch ghosts. Go by behind him, out through the far wall, and you're at the lift on 14."],
    needs: ["Observation", "Ghost", "Bank", "Timing"],
    miss: "The wrong panel's solid brick. If the bellhop gets you, he shows you politely back to the landing.",
    mess: "Ring for the lift and everybody else's next putt on this hole starts with the lights out.",
    view: "Nothing. There aren't any windows. Through the wall you can hear the ballroom (12).",
  });
}
{
  const tee = [4, 25.2], turn = [24, 25.2], cup = [24, 3.75];
  H.push({
    n: 14, name: "Room With a View", par: 5, stars: 180, tee, cup, cost: 2, arrive: 3,
    intro: "Mind the pigeons. Mind the gap. Mind out.",
    place: "Fourteen floors up with the window open: a stone ledge along the front of the hotel, a window cleaner's cradle, and the whole seafront underneath.",
    floors: [R(1, 23.5, 20, 30), R(14.5, 12, 20, 30), R(1, 12, 20, 17.5), R(1, 1, 6.5, 17.5), R(1, 1, 27, 6.5), R(20, 23.6, 26, 26.8, 0, risky), R(23.5, 6.5, 24.5, 25.2, 0, risky)],
    walls: [], banks: [face(tee, turn, cup, 1.3)],
    route: [tee, [17.25, 26.75], [17.25, 14.75], [3.75, 14.75], [3.75, 3.75], cup],
    ace: [["roll", [tee, turn, cup]]], marks: [turn, [24, 15], [24, 7.4]],
    tests: [{ at: [20, 25.2], half: 0.49 }, { at: [24, 15.5], half: 0.35, t: 0.29 }, { at: [24, 6.5], half: 0.35 }, { at: cup, half: 0.23, speed: [0, 5.08] }],
    set: [["A", b(22.6, 13.6, 25.4, 17.4), "The window cleaner's cradle. It goes up and down past a gap in the ledge, and it's level for under a second"], ["B", l([20, 23.8], [20, 26.6]), "The open window"], ["C", c(24, 10.4, 0.35), "A pigeon, that flies off when the cradle comes level"], ["D", c(10, 28.2, 0.8), "Trouser press"], ["E", c(9.6, 13.6, 0.8), "Tea and biscuits"], ["F", b(12, 4.4, 14, 5.6), "Somebody's hat box"]],
    solid: ["D", "E", "F"],
    way: "All indoors: round the suite, through the sitting room and along to the balcony door. You can see the drop. You can't fall in it.",
    aceName: "Out on the ledge",
    steps: ["Out of the open window and off the stone gargoyle at the corner. It's a long putt, over 40 feet, so it's a big one.", "The ledge is one foot wide. It's dead straight or it's the seafront.", "Half way along there's a gap, and the cradle's only level with it for a moment. The cleaner whistles on the way up. Over that, past where the pigeon was, and in at the balcony."],
    needs: ["Dead straight line", "Power", "Timing", "Bank"],
    miss: "All the way down to the pool. That's the putt and a penalty: the dearest miss in the hotel, so the shot's a touch kinder than its neighbours.",
    mess: "Bang on the window and the pigeons all take off at once. The next player's aim line wobbles.",
    view: "The best in the hotel: the pool (10), the front door (5), the pier, and the helicopter (17) coming in.",
  });
}
{
  const tee = [14, 3.4], t1 = [3, 3.4], t2 = [3, 24.4], cup = [15, 24.4];
  H.push({
    n: 15, name: "Fire Drill", par: 5, stars: 195, tee, cup, cost: 1, arrive: 3.5,
    intro: "Do not stop to collect your belongings. Or your ball.",
    place: "A smart corridor and the concrete back stairs beside it. The fire exit's locked, as it always is, unless the alarm's going.",
    floors: [R(6, 1, 31, 6.5), R(25.5, 1, 31, 18), R(6, 12.5, 31, 18), R(6, 12.5, 11.5, 29), R(6, 22.5, 24, 29), R(1, 1, 6, 6.5, 0, risky), R(1, 1, 5, 27, -0.4, risky), R(1, 22.5, 6, 27, -0.4, risky)],
    walls: [], banks: [face(tee, t1, t2, 1.4), face(t1, t2, cup, 1.4)],
    route: [tee, [28.25, 3.75], [28.25, 15.25], [8.75, 15.25], [8.75, 25.75], cup],
    ace: [["roll", [tee, t1, t2, cup]]], marks: [t1, [3, 12], [6, 24.4]],
    crates: [["Fire", [8.6, 3.4]]],
    tests: [{ at: [8.6, 3.4], half: 0.36 }, { at: [3, 12], half: 0.3 }, { at: [6, 24.4], half: 0.3, speed: [7.4, 30] }, { at: cup, half: 0.2, speed: [0, 5.22] }],
    set: [["A", c(3, 12, 0.7), "The smoke detector, low on the stairs. A ball on fire sets it off"], ["B", l([6, 22.8], [6, 26.8]), "The fire exit. It unlocks when the alarm goes, for just over a second"], ["C", c(20.4, 4.8, 0.7), "Fire extinguisher"], ["D", c(28.2, 9.4, 0.8), "Guests in dressing gowns, counting each other"], ["E", b(17.2, 13.3, 18.8, 14.7), "Housekeeping trolley"], ["F", c(8.6, 20.6, 0.6), "Sand bucket"]],
    solid: ["C", "D", "E", "F"],
    way: "The proper evacuation route, following the green arrows: round four corners and out to the assembly point.",
    aceName: "This is not a drill",
    steps: ["Away from the arrows, over the Fire crate and light it. Off the corner and down the back stairs.", "Straight under the detector: a burning ball sets off the alarm, and that unlocks the fire exit at the bottom.", "The sprinklers come on behind you and the lock drops again in a moment, so you can't dawdle. But the cup's only nine feet past the door."],
    needs: ["Working it out", "Fire", "Two banks", "Pace"],
    miss: "Doused, in front of a locked door at the bottom of the stairs. The door's opened for you, so it's cost you the putt and no more.",
    mess: "Break the glass and the sprinklers go off over the last lane: everybody else's next putt there runs on.",
    view: "Out of the stair windows: the ledge (14). Up the stairwell: men in dark glasses (16).",
  });
}
{
  const tee = [4, 28], cup = [16, 13], p = offZ(tee, cup, 31), at = (z) => atZ(p, cup, z);
  const gate = (r) => { const d = Math.hypot(p[0] - cup[0], p[1] - cup[1]); return [cup[0] + ((p[0] - cup[0]) * r) / d, cup[1] + ((p[1] - cup[1]) * r) / d]; };
  H.push({
    n: 16, name: "The Presidential Suite", par: 4, stars: 210, tee, cup, cost: 1, arrive: 3,
    intro: "Nothing to see here, sir. Keep moving, sir.",
    place: "The penthouse: a white carpet you're afraid to walk on, a President having a biscuit, and twelve large men with something in their ears.",
    floors: [R(1, 25, 31, 31), R(25.5, 1, 31, 31), R(13.2, 1, 31, 6.5), R(13.2, 1, 18.8, 15), { ring: [16, 13, 8.4], y: 0, risky: true }, alongZ(p, cup, 19, 25, 1.2)],
    walls: [], banks: [[p[0] - 1.1, 31, p[0] + 1.1, 31]],
    route: [tee, [28.25, 28], [28.25, 3.75], [16, 3.75], cup],
    ace: [["roll", [tee, p, cup]]], marks: [p, gate(7.4), gate(3)],
    tests: [{ at: gate(7.4), half: 0.35, t: 0.23 }, { at: gate(5.2), half: 0.32, t: 0.21 }, { at: gate(3), half: 0.29, t: 0.2 }, { at: cup, half: 0.14, speed: [0, 4.45] }],
    set: [["A", l([10.8, 18.2], [8.9, 15.2], [8.6, 12], [10, 8.6]), "The outside ring of guards, walking round him one way"], ["B", l([19.7, 16.7], [21, 14.4], [21, 11.4]), "The middle ring, walking the other"], ["C", l([13.4, 14.6], [13, 12.6]), "The inside pair, who hardly move"], ["D", b(17, 26.2, 19, 27.8), "Metal detector"], ["E", c(28.1, 15, 0.9), "Grand piano"], ["F", c(22, 3.7, 0.7), "Fruit basket from the management"]],
    solid: ["D", "E", "F"],
    way: "Through the detector, round by the piano, and down the red carpet from the back. That's the way you're supposed to come, and they stand aside for it.",
    aceName: "A gap in security",
    steps: ["Off the bottom skirting, straight at the President.", "Three rings of bodyguards, each with one gap, going round at different speeds. Once every 15 seconds all three gaps come round to face you.", "They stay lined up for less than a second, so you have to set off before it looks right, at a pace that meets each gap in turn and still stops at his feet."],
    needs: ["Timing", "Pace", "Working it out", "Bank"],
    miss: "Wrestled to the floor and shown back to the detector.",
    mess: "Set off the metal detector and all twelve of them pat down the ball nearest the cup: it's moved back up the carpet.",
    view: "Fire engines on the seafront (15). Through the ceiling, rotor blades (17).",
  });
}
{
  const eye = [14, 17], cup = [17, 3.75], p = [14 - (16 * 3) / 13.25, 33], tee = [p[0] - (3 * 3) / 13.25, 30], at = (z) => atZ(p, cup, z);
  H.push({
    n: 17, name: "Helipad", par: 5, stars: 225, tee, cup, cost: 1, arrive: 3.2,
    intro: "Please hold on to your hat. And your ball.",
    place: "The roof at night: a big painted H, landing lights, and the President's helicopter coming down, going up, and coming down again.",
    floors: [R(1, 27, 35, 33), R(29, 14.5, 35, 33), R(22, 14.5, 35, 20), R(22, 1, 27.5, 20), R(14, 1, 27.5, 6.5), { ring: [14, 17, 6.6], y: 0.4, risky: true }, alongZ(p, cup, 23, 27, 0.9, 0.2), alongZ(p, cup, 6.5, 11, 0.7, 0.2)],
    walls: [], banks: [[p[0] - 1.1, 33, p[0] + 1.1, 33]],
    route: [tee, [32, 30], [32, 17.25], [24.75, 17.25], [24.75, 3.75], cup],
    ace: [["roll", [tee, p, cup]]], marks: [p, eye, at(9)],
    tests: [{ at: eye, half: 0.15, t: 0.2 }, { at: at(9), half: 0.26, speed: [5.44, 8.42] }, { at: cup, half: 0.17, speed: [0, 4.92] }],
    set: [["A", c(14, 17, 1), "The eye of the downdraught, right in the middle of the H. It's the only still air on the pad"], ["B", l([8.6, 13.6], [19.4, 20.4]), "Rotor blades. The wind's too strong for anything while it's low; it climbs away every 9 seconds"], ["C", b(18, 28.2, 20, 29.8), "Air conditioning"], ["D", c(32.2, 23.6, 0.8), "Man with two table tennis bats"], ["E", c(25.8, 11, 0.7), "Chimney pots"], ["F", c(21.4, 5, 0.6), "Television aerial"]],
    solid: ["C", "D", "E", "F"],
    way: "Behind the parapet all the way, past the air conditioning and up between the chimneys. The wind doesn't reach it.",
    aceName: "The eye of the storm",
    steps: ["Off the parapet and out across the pad as the helicopter lifts.", "The wind blows outwards from the middle of the H, so it makes any mistake bigger. Go through the very centre and it cancels itself out. A few inches to one side and you're blown off the pad.", "Then up the slope over the gap to the lift tower. That needs some pace, and the cup's a yard and a half beyond."],
    needs: ["Accuracy", "Bank", "Timing", "Pace"],
    miss: "Off the edge. Helipads have a safety net, so it only costs the putt: a man with a torch hands your ball back at the tee.",
    mess: "Wave the table tennis bats and the helicopter comes down lower: every ball out on the roof is blown back round a corner.",
    view: "All of it: the town, the pier, the pool (10) like a stamp, and the open hatch of the laundry chute (18).",
  });
}
{
  const tee = [14, 3.75], mouth = [9, 6.5], cup = [20, 36.25], p = [7, 1], q = [1, 3.357];
  H.push({
    n: 18, name: "Checking Out", par: 7, stars: 240, tee, cup, cost: 1, arrive: 6,
    intro: "We do hope you enjoyed your stay. Taxi's waiting.",
    place: "The whole hotel, top to bottom: from the roof down past every floor you've played, to the front desk, with everybody you've met on the way out too.",
    floors: [R(1, 1, 37, 6.5, 12), R(31.5, 1, 37, 17, 10, {}), R(9.5, 11.5, 37, 17, 8), R(9.5, 11.5, 15, 28, 6), R(9.5, 22.5, 37, 28, 4), R(31.5, 22.5, 37, 39, 2), R(17, 33.5, 37, 39, 0), R(10, 34.8, 17, 37.7, 0, risky)],
    walls: [], banks: [[5.9, 1, 8.1, 1], [1, 2.257, 1, 4.457]],
    extent: [1, 1, 37, 39],
    route: [tee, [34.25, 3.75], [34.25, 14.25], [12.25, 14.25], [12.25, 25.25], [34.25, 25.25], [34.25, 36.25], cup],
    ace: [["roll", [tee, p, q, mouth]], ["ride", [mouth, [7.4, 9.4], [3.2, 12], [7, 15.4], [3.2, 19], [7, 22.6], [3.2, 26.4], [6, 30.6], [7.4, 34.6], [10.6, 36.25]]], ["roll", [[10.6, 36.25], cup]]],
    marks: [q, mouth, [10.6, 36.25]],
    tests: [{ at: mouth, half: 0.17, speed: [5.49, 6.51], t: 0.17 }],
    set: [["A", l([8, 9.4], [3.2, 12], [7, 15.4], [3.2, 19], [7, 22.6], [3.2, 26.4], [6, 30.6], [7.4, 34.6]), "The laundry chute, with a flap at every floor"], ["B", b(1.2, 8.6, 2.2, 34), "The lift. Each flap shuts behind it as it goes by"], ["C", b(19, 1.5, 21, 2.9), "The window cleaner, having his sandwiches"], ["D", c(23.4, 15.5, 0.8), "The boot boy, with everybody's shoes"], ["E", c(13, 20, 0.7), "Dad, with the suitcases"], ["F", c(22, 24, 0.9), "The wedding cake, what's left of it"], ["G", c(34.2, 31, 0.8), "Bodyguard"], ["H", b(26, 37.3, 27.6, 38.5), "The desk bell"]],
    solid: ["C", "D", "E", "F", "G", "H"],
    way: "Down the grand staircase, floor by floor, with one of your fellow guests in the way on each. The longest hole in the hotel, and the easiest to follow.",
    aceName: "Express check-out",
    steps: ["Off the roof rail twice, round the corner of it, and into the laundry chute just as the lift sets off down.", "There's a flap at every floor, and each one's open till the lift goes by. Drop in right behind the lift and they shut under you, one after the next, and make a slide of it. Go early and you're out at the ninth floor with the sheets.", "It drops you on the end of the front desk, going as fast as you went in. Then it's ten feet along the marble, past the visitors' book, to the cup. Ding!"],
    needs: ["Timing", "Two banks", "Pace"],
    miss: "Out at one of the floors you've been past, back on the stairs. How far down is luck. It's never worse than where you started.",
    mess: "Hit the desk bell and every guest on the stairs hurries for the taxi, sweeping the balls down there back a floor.",
    view: "Every floor of it, all the way down. The lights go off behind you as you leave.",
  });
}
export const HOLES = H;
