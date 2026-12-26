import * as THREE from "three";

/** Something that lights up: its own colour, whatever the light. */
export const lamp = (c = "#3a4250") => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
