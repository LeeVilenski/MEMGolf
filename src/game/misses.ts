// What's said when a ball's lost. Falling in a hole that's there to be fallen
// in gets a headline of its own; anywhere else is plain out of bounds.
const LOST: Record<string, string> = {
  "ww-01": "Off the plank!",
  "ww-03": "Off the mesa!",
  "ww-07": "Into the canyon!",
  "pub-04": "Off the bar!",
  "pub-05": "Off the bar!",
  "pub-06": "Off the bar!",
  "pub-02": "Into the ashes!",
  "pub-12": "In the pit!",
  "pub-13": "Down the drain!",
  "pub-16": "Off the lawn!",
  "island-3": "Off the sandbar!",
  "island-4": "Off the jetty!",
  "island-6": "Man overboard!",
  "island-13": "Off the rocks!",
  "island-14": "Off the cliff!",
  "island-16": "Into the gorge!",
  "island-18": "Down the mountain!",
  "theatre-2": "Over the counter!",
  "theatre-5": "Over the balcony!",
  "theatre-8": "Man overboard!",
  "theatre-9": "Off the platform!",
  "space-3": "Lost in space!",
  "space-7": "Off the wing!",
  "space-8": "Lost in space!",
  "space-10": "Into the crater!",
  "haunted-10": "Over the banisters!",
  "haunted-16": "Down the tower!",
  "haunted-17": "Into the works!",
  "haunted-18": "Off the roof!",
};
/** Out of bounds, plain and simple. */
export const OOB = "OOB!";
export const lostText = (hole: string) => LOST[hole] ?? OOB;
