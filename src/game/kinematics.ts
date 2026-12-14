import { useEffect, useRef } from "react";
import type { RapierRigidBody } from "@react-three/rapier";
import { gameRefs, type KinematicTrack } from "./refs";

/** Let CPU practice runs know how this moving obstacle moves. */
export function useKinematicTrack(
  body: React.RefObject<RapierRigidBody | null>,
  time: React.RefObject<number>,
  pose: KinematicTrack["pose"],
) {
  const poseRef = useRef(pose);
  poseRef.current = pose;
  useEffect(() => {
    const b = body.current;
    if (!b) return;
    const handle = b.handle;
    gameRefs.kinematics.set(handle, { now: () => time.current ?? 0, pose: (t) => poseRef.current(t) });
    return () => void gameRefs.kinematics.delete(handle);
  }, [body, time]);
}

