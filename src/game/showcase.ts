import { createContext } from "react";

/**
 * True inside a neighbouring hole drawn as scenery: nothing in it reacts to
 * the ball or registers itself with the game.
 */
export const ShowcaseContext = createContext(false);

/** Which course the hole being drawn belongs to (so shared pieces can dress for it: oak sides in the pub, sandstone in the desert). */
export const ThemeContext = createContext<"wild-west" | "pub" | "haunted" | "island" | "theatre" | "space" | "hotel">("wild-west");
