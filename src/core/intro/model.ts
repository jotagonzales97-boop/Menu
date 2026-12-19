/**
 * Reader of the mascot's light model (written by design/chinchilla/web.py): a JSON header and, per part,
 * positions (int16), two bone indices and the weight of the first (bytes), and triangle indices.
 */
export type PartKind = 'ink' | 'hull' | 'core';

export interface Bone {
  name: string;
  /** Index of the parent bone, -1 for the root. */
  parent: number;
  head: [number, number, number];
}

export interface Part {
  name: string;
  kind: PartKind;
  position: Float32Array;
  /** Four per vertex, as skinning wants them; weights sum 255. */
  skinIndex: Uint8Array;
  skinWeight: Uint8Array;
  index: Uint16Array | Uint32Array;
}

export interface Model {
  bones: Bone[];
  parts: Part[];
}

interface Header {
  unit: number;
  bones: Bone[];
  parts: { name: string; kind: PartKind; verts: number; tris: number; wide: boolean }[];
}

const align = (n: number): number => Math.ceil(n / 4) * 4;

/** Returns null for anything that is not a whole model file. */
export function parseModel(buffer: ArrayBuffer): Model | null {
  try {
    const length = new DataView(buffer).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length))) as Header;
    let at = 4 + length;
    const take = <T>(make: (offset: number) => T, bytes: number): T => {
      const view = make(at);
      at += align(bytes);
      return view;
    };
    const parts = head.parts.map(({ name, kind, verts, tris, wide }): Part => {
      const raw = take((o) => new Int16Array(buffer, o, verts * 3), verts * 6);
      const pair = take((o) => new Uint8Array(buffer, o, verts * 2), verts * 2);
      const first = take((o) => new Uint8Array(buffer, o, verts), verts);
      const index = wide ? take((o) => new Uint32Array(buffer, o, tris * 3), tris * 12) : take((o) => new Uint16Array(buffer, o, tris * 3), tris * 6);
      const position = Float32Array.from(raw, (v) => v * head.unit);
      const skinIndex = new Uint8Array(verts * 4);
      const skinWeight = new Uint8Array(verts * 4);
      for (let v = 0; v < verts; v++) {
        skinIndex.set([pair[v * 2]!, pair[v * 2 + 1]!], v * 4);
        skinWeight.set([first[v]!, 255 - first[v]!], v * 4);
      }
      return { name, kind, position, skinIndex, skinWeight, index };
    });
    return { bones: head.bones, parts };
  } catch {
    return null;
  }
}
