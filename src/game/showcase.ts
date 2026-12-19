import { createContext } from "react";

/**
 * True inside a neighbouring hole drawn as scenery: nothing in it reacts to
 * the ball or registers itself with the game.
 */
export const ShowcaseContext = createContext(false);
