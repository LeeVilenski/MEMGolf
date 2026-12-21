import * as THREE from 'three';
import { AvatarRig, type ArmJoints, type RigOptions } from './rig';
import { FORE, HIP, SEAT_DROP, SHIN, SHOULDER_Y, THIGH, UPPER } from './dimensions';
import { HELD, batGrip } from './hand';

/**
 * MEMGolf: the table tennis characters' skeleton posed for golf. Not part of the cue sports
 * or table tennis code: the table tennis rig solves its arm to a bat and steps about the
 * floor; this one is given a whole pose each frame (a Puppet, see golfPoses.ts) and puts
 * the joints there: the knees and hips, the upper body's lean and twist, the feet planted
 * where they're told, the head and eyes on the gaze point, the bat hand holding the putter
 * where it's told and the free hand either on the putter's grip too or posed by angles.
 *
 * Poses are written for a right-handed golfer in the character's frame (metres, facing −z,
 * right hand at +x, so the target of a putt is at −x) and mirrored for a left-hander.
 */

/** Where the wrist is in the bat's (here the putter's) frame, for a right hand (hand.ts). */
const WRIST_IN_BAT = batGrip().wrist;
/** Ankle height above the floor when standing (m). */
const ANKLE_Y = HIP - THIGH - SHIN;
const Y_AXIS = new THREE.Vector3(0, 1, 0);
const NEG_Y = new THREE.Vector3(0, -1, 0);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The free arm posed by angles (as the table tennis rig poses it): forward, out and the elbow (rad). */
export interface FreeAngles {
  x: number;
  z: number;
  elbow: number;
}
/** The free hand on the putter's grip: where (the middle of the hand's hold) and which way the shaft runs down. */
export interface FreeOnGrip {
  grip: THREE.Vector3;
  down: THREE.Vector3;
}

export interface Puppet {
  /** Knee bend (rad): lowers the hips. */
  bend: number;
  /** Off the floor (m): hips and feet together. */
  jump: number;
  /** The hips over the feet (m). */
  shift: THREE.Vector3;
  /** Upper body at the hips: forward lean, twist (+ turns left), and sideways (+ tips toward −x) (rad). */
  lean: number;
  twist: number;
  side: number;
  /** Feet, left then right: floor points under the ankles, y how high a foot is lifted (m). */
  feet: [THREE.Vector3, THREE.Vector3];
  /** The bat hand: the middle of the putter's grip under it, and the putter's turn (x across, y down the shaft to the head, z the face's direction). */
  bat: { at: THREE.Vector3; q: THREE.Quaternion };
  free: FreeAngles | FreeOnGrip;
  /** Look at this (world), or ahead when null. */
  gaze: THREE.Vector3 | null;
  /** Seated: turn the wheelchair (and the legs in it) under the upper body (rad, + toward −x, the target). */
  chairYaw?: number;
}

/** Mirror a rotation across the character's x (a right-handed pose for a left-hander). */
const mirrorQ = (q: THREE.Quaternion) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);

export class GolfRig extends AvatarRig {
  constructor(o: RigOptions) {
    super(o);
    this.relaxed = true;
  }

  /** Put the joints in a pose (see Puppet). dt: seconds since the last pose (for the gaze springs). */
  pose(p: Puppet, dt: number) {
    const s = this.batHand;
    const m = (v: THREE.Vector3) => new THREE.Vector3(s * v.x, v.y, v.z);
    const drop = this.seated ? SEAT_DROP : (THIGH + SHIN) * (1 - Math.cos(p.bend));
    const jump = this.seated ? 0 : p.jump;
    const hipY = HIP - drop + jump;
    const shift = this.seated ? new THREE.Vector3() : m(p.shift);
    this.upper.position.set(shift.x, hipY, shift.z);
    this.upper.rotation.set(-p.lean, s * p.twist, s * p.side, 'YXZ');
    if (this.seated) this.chair.rotation.y = s * (p.chairYaw ?? 0);
    if (!this.seated) {
      const hipYaw = s * p.twist * 0.4;
      this.pelvis.position.set(shift.x, -drop + jump, shift.z);
      this.pelvis.rotation.set(0, hipYaw, 0);
      const c = Math.cos(hipYaw);
      const sn = Math.sin(hipYaw);
      // A left-hander's left foot does what a right-hander's right foot does.
      const feet = s > 0 ? p.feet : [p.feet[1], p.feet[0]];
      this.legs.forEach((leg, i) => {
        const side = i === 0 ? -1 : 1;
        const x = side * this.hipX;
        leg.hip.position.set(shift.x + x * c, hipY, shift.z - x * sn);
        const f = m(feet[i]);
        this.solveLeg(leg, new THREE.Vector3(f.x, ANKLE_Y + f.y + jump, f.z), side, f.y > 0.01 ? 0.5 : 0);
      });
    }
    this.group.updateMatrixWorld(true);
    this.look(dt, p.gaze);
    this.swingTail(dt);

    // The bat hand on the putter: the wrist where the putter's frame puts it, the hand turned to the putter.
    const groupQ = this.group.getWorldQuaternion(new THREE.Quaternion());
    const batQ = s > 0 ? p.bat.q.clone() : mirrorQ(p.bat.q);
    const at = m(p.bat.at);
    const wrist = new THREE.Vector3(s * WRIST_IN_BAT.x, WRIST_IN_BAT.y, WRIST_IN_BAT.z).applyQuaternion(batQ).add(at);
    // Elbows bend back and out (toward the hips), as in a putting stroke.
    this.reach(this.arm, s, wrist, 1, new THREE.Vector3(s * 0.6, -0.2, 1));
    this.arm.fore.updateWorldMatrix(true, false);
    const foreQ = this.arm.fore.getWorldQuaternion(new THREE.Quaternion());
    this.arm.hand.quaternion.copy(foreQ.invert().multiply(groupQ).multiply(batQ));
    this.shapeArm();

    // The free arm: on the grip, or posed.
    const fs = -s;
    const fr = this.free;
    if ('grip' in p.free) {
      const down = m(p.free.down).normalize();
      // The hand's frame (the free hand hangs from its joint: see body.ts): the thumb (−z)
      // down the shaft, the palm toward +x·s... which works out as the joint's x along +x.
      const Z = down.clone().negate();
      const X = new THREE.Vector3(1, 0, 0).addScaledVector(Z, -Z.x).normalize();
      const Y = new THREE.Vector3().crossVectors(Z, X);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      // Where the hand holds things (hand.ts HELD), in the joint's frame.
      const held = new THREE.Vector3(fs * -HELD.z, -HELD.y, -HELD.x);
      const w = m(p.free.grip).sub(held.applyQuaternion(q));
      this.reach(fr, fs, w, -1, new THREE.Vector3(fs * 0.6, -0.2, 1));
      fr.fore.updateWorldMatrix(true, false);
      const fq = fr.fore.getWorldQuaternion(new THREE.Quaternion());
      fr.hand.quaternion.copy(fq.invert().multiply(groupQ).multiply(q));
    } else {
      fr.upper.position.set(fs * this.shoulderX, SHOULDER_Y, 0);
      fr.upper.rotation.set(p.free.x, 0, fs * p.free.z, 'XYZ');
      fr.fore.position.set(0, -UPPER, 0);
      fr.fore.rotation.set(p.free.elbow, 0, 0);
      fr.hand.position.set(0, -FORE, 0);
      fr.hand.quaternion.identity();
    }
    this.shareTwist(fr);
  }

  /**
   * Two-bone reach: the shoulder on `side`, the elbow bent toward `pole` (character frame),
   * the wrist at `wrist` (character frame) or as near as the arm reaches. `along`: +1 for the
   * bat arm (its bones point along +y), −1 for the free arm (along −y).
   */
  private reach(a: ArmJoints, side: number, wrist: THREE.Vector3, along: 1 | -1, pole: THREE.Vector3) {
    const shoulder = new THREE.Vector3(side * this.shoulderX, SHOULDER_Y, 0);
    a.upper.position.copy(shoulder);
    const t = this.upperAbs.worldToLocal(this.group.localToWorld(wrist.clone()));
    const d = t.sub(shoulder);
    const dist = clamp(d.length(), 0.08, UPPER + FORE - 1e-4);
    const dir = d.normalize();
    // The pole, from the character's frame into the upper body's.
    const toUpper = this.group.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(this.upperAbs.getWorldQuaternion(new THREE.Quaternion())).invert();
    const pl = pole.clone().applyQuaternion(toUpper);
    pl.addScaledVector(dir, -pl.dot(dir));
    if (pl.lengthSq() < 1e-6) pl.set(side, 0, 0);
    pl.normalize();
    const cosA = clamp((UPPER * UPPER + dist * dist - FORE * FORE) / (2 * UPPER * dist), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    const elbow = shoulder.clone().addScaledVector(dir, cosA * UPPER).addScaledVector(pl, sinA * UPPER);
    const hand = shoulder.clone().addScaledVector(dir, dist);
    const axis = along > 0 ? Y_AXIS : NEG_Y;
    a.upper.quaternion.setFromUnitVectors(axis, elbow.clone().sub(shoulder).normalize());
    a.fore.position.set(0, along * UPPER, 0);
    const foreDir = hand.clone().sub(elbow).normalize().applyQuaternion(a.upper.quaternion.clone().invert());
    a.fore.quaternion.setFromUnitVectors(axis, foreDir);
    a.hand.position.set(0, along * hand.distanceTo(elbow), 0);
  }

  /** The free arm's forearm shares its hand's turn (as shapeArm does for the bat arm), so the wrist doesn't pinch. */
  private shareTwist(a: ArmJoints) {
    const r = a.hand.quaternion;
    const tw = clamp(2 * Math.atan2(r.y, r.w), -2.6, 2.6);
    a.twist.forEach((b, i) => b.rotation.set(0, (tw * (i + 1)) / a.twist.length, 0));
  }
}
