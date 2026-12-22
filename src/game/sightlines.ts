// Quick "what's between here and there?" checks for the camera. Asking the whole
// scene is far too slow to do as the game runs (every triangle of every prop,
// golfer included), so the meshes worth asking about are listed once in a while,
// and detailed ones get a bounding volume tree to find a hit in a few steps.
import * as THREE from "three";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";

/** Triangles in a mesh before it's worth building a tree for. */
const DETAILED = 300;

function speedUp(m: THREE.Mesh) {
  const g = m.geometry as THREE.BufferGeometry & { boundsTree?: MeshBVH };
  const pos = g.attributes.position as THREE.BufferAttribute | undefined;
  if (!pos || (pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return;
  // Shapes that are rewritten as they move (flowing water) can't keep a tree.
  if (pos.usage !== THREE.StaticDrawUsage || (g.index?.count ?? pos.count) / 3 < DETAILED) return;
  // `indirect`: leave the geometry's own triangle order alone.
  g.boundsTree ??= new MeshBVH(g, { indirect: true } as ConstructorParameters<typeof MeshBVH>[1]);
  m.raycast = acceleratedRaycast;
}

/** A list of the scene's meshes that pass `want`, made again when `stale` seconds old or `key` changes. */
export class MeshList {
  private list: THREE.Mesh[] = [];
  private key: unknown = undefined;
  private at = -Infinity;
  constructor(
    private want: (m: THREE.Mesh) => boolean,
    private stale: number,
  ) {}
  get(scene: THREE.Object3D, key: unknown, now: number) {
    if (key === this.key && now - this.at < this.stale) return this.list;
    this.key = key;
    this.at = now;
    this.list = [];
    scene.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || (m.material as THREE.Material).userData?.decal || !this.want(m)) return;
      speedUp(m);
      this.list.push(m);
    });
    return this.list;
  }
}
