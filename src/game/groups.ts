import { interactionGroups } from "@react-three/rapier";

// Collision groups. Floors keep the default (collide with everything).
// 1 = walls & obstacles, 2 = balls. A Ghost ball skips group 1.
export const OBSTACLE_GROUPS = interactionGroups(1);
export const BALL_GROUPS = interactionGroups(2);
export const GHOST_BALL_GROUPS = interactionGroups(2, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
