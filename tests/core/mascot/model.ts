import fs from 'node:fs';
import { parseModel } from '@/core/intro/model';

const file = fs.readFileSync('src/assets/intro/chinchilla.bin');
export const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
/** The mascot the site really ships. */
export const model = parseModel(buffer)!;
