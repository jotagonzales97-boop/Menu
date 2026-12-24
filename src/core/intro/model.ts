/**
 * Reader of the mascot's model (written by design/chinchilla/solid.py): a JSON header with her bones and the
 * drawings on her skin and, per part, positions (int16), two bone indices and the weight of the first (bytes),
 * and triangle indices. Parts that come in pairs are stored once and mirrored here.
 */
export interface Bone {
  name: string;
  /** Index of the parent bone, -1 for the root. */
  parent: number;
  head: [number, number, number];
}

/** The ink on a part seen from its side: outlines (x, y, x, y...) filled with the even-odd rule, inside a box (x0, y0, x1, y1). */
export interface Skin {
  box: [number, number, number, number];
  shapes: number[][];
}

export interface Part {
  name: string;
  /** Name of its drawing; one that is not in the list is all ink. */
  skin: string;
  /** Width of the ink line around it. */
  rim: number;
  position: Float32Array;
  /** Four per vertex, as skinning wants them; weights sum 255. */
  skinIndex: Uint8Array;
  skinWeight: Uint8Array;
  index: Uint16Array;
}

export interface Model {
  bones: Bone[];
  skins: Record<string, Skin>;
  parts: Part[];
}

interface Header {
  unit: number;
  bones: Bone[];
  skins: Record<string, Skin>;
  parts: { name: string; skin: string; rim: number; mirror: boolean; verts: number; tris: number }[];
}

const align = (n: number): number => Math.ceil(n / 4) * 4;

/** The other one of a pair: the depth and the winding turned over, and the bones of the other side. */
function mirrored(part: Part, bones: Bone[]): Part {
  const other = bones.map((b) => Math.max(0, bones.findIndex((o) => o.name === b.name.replace(/_L$/, '_R'))));
  return {
    ...part,
    name: `${part.name}_R`,
    position: part.position.map((v, i) => (i % 3 === 2 ? -v : v)),
    skinIndex: part.skinIndex.map((b, i) => (i % 4 < 2 ? other[b]! : b)),
    index: part.index.map((_, i, all) => all[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]!),
  };
}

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
    const parts = head.parts.flatMap(({ name, skin, rim, mirror, verts, tris }): Part[] => {
      const raw = take((o) => new Int16Array(buffer, o, verts * 3), verts * 6);
      const pair = take((o) => new Uint8Array(buffer, o, verts * 2), verts * 2);
      const first = take((o) => new Uint8Array(buffer, o, verts), verts);
      const index = take((o) => new Uint16Array(buffer, o, tris * 3), tris * 6);
      const position = Float32Array.from(raw, (v) => v * head.unit);
      const skinIndex = new Uint8Array(verts * 4);
      const skinWeight = new Uint8Array(verts * 4);
      for (let v = 0; v < verts; v++) {
        skinIndex.set([pair[v * 2]!, pair[v * 2 + 1]!], v * 4);
        skinWeight.set([first[v]!, 255 - first[v]!], v * 4);
      }
      const part = { name, skin, rim, position, skinIndex, skinWeight, index };
      return mirror ? [{ ...part, name: `${name}_L` }, mirrored(part, head.bones)] : [part];
    });
    return { bones: head.bones, skins: head.skins, parts };
  } catch {
    return null;
  }
}
