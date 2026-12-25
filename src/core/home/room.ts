/**
 * Reader of the lodging living room (written by tools/blender/bake_room.py): how many points and indices, the box
 * they fit in and, 16 bit each, positions, places in the picture with its light, and triangles.
 */
export interface RoomMesh {
  /** Metres, Y up, the window wall at z = 0 and the viewer towards +z. */
  position: Float32Array;
  uv: Float32Array;
  index: Uint16Array | Uint32Array;
}

const HEAD = 32;

/** Returns null for anything that is not a whole file. */
export function parseRoom(buffer: ArrayBuffer): RoomMesh | null {
  if (buffer.byteLength < HEAD) return null;
  const head = new DataView(buffer);
  const points = head.getUint32(0, true);
  const count = head.getUint32(4, true);
  const wide = points > 65535 ? 4 : 2;
  if (!points || !count || count % 3 || buffer.byteLength !== HEAD + points * 10 + count * wide) return null;
  const box = Array.from({ length: 6 }, (_, i) => head.getFloat32(8 + i * 4, true));
  const position = new Float32Array(points * 3);
  const uv = new Float32Array(points * 2);
  const at = (axis: number, i: number): number => box[axis]! + (head.getUint16(HEAD + (i * 3 + axis) * 2, true) / 65535) * (box[3 + axis]! - box[axis]!);
  for (let i = 0; i < points; i++) {
    position.set([at(0, i), at(2, i), -at(1, i)], i * 3);
    for (const k of [0, 1]) uv[i * 2 + k] = head.getUint16(HEAD + points * 6 + (i * 2 + k) * 2, true) / 65535;
  }
  const from = buffer.slice(HEAD + points * 10);
  const index = wide === 4 ? new Uint32Array(from) : new Uint16Array(from);
  return index.every((i) => i < points) ? { position, uv, index } : null;
}
