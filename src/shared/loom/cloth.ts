import { assets } from '@/config/assets';
import { figures, loom, type ClothId } from '@/config/loom';
import { picture as draw, rings, row, stitches, type Figure, type Thread } from '@/core/loom/cloth';

/**
 * Names every cloth of config/loom.ts as a CSS background, `var(--scene-red)` and so on: drawn once, when the first
 * page of the site is loaded, and repeated by the browser from then on. How each is used: docs/DISENO.md.
 */
const picture = (cols: number, rows: number, cell: number, threads: readonly Thread[]) => draw(loom.ns, cols, rows, cell, threads);
const herd = loom.herd.map((id) => figures[id]);
const middle = (figure: Figure, size: number): string => {
  const x = Math.round((size - figure[0]!.length) / 2);
  return stitches([{ figure, x, y: Math.round((size - figure.length) / 2) }]);
};

/** The twist of the thread: a thin shade under each row and a light on every other stitch, over any colour. */
const twist = picture(6, 3, 1, [
  { color: 'black', opacity: 0.09, d: 'M0 2h6v1h-6z' },
  { color: 'white', opacity: 0.05, d: 'M0 0h3v1h-3z' },
]);

const names: string[] = [];
const name = (id: string, value: string) => names.push(`--scene-${id}:${value}`);

const line = row(herd, loom.gap, 12);
const wide = row([...herd].reverse(), loom.gap, 12);
for (const id of Object.keys(loom.cloths) as ClothId[]) {
  const { ground, thread: color, opacity } = loom.cloths[id];
  const thread = (d: string): Thread => ({ color, opacity, d });
  // one row of creatures, for a button; rows of them, for a panel; rhombuses, for a small square
  name(id, `${twist} 0 0,${picture(line.width, 12, loom.cell, [thread(stitches(line.placed))])} 0 50% repeat-x,${ground}`);
  const rows = [...line.placed, ...wide.placed.map((p) => ({ ...p, y: p.y + 20 }))].map((p) => ({ ...p, y: p.y + 4 }));
  name(`${id}-wide`, `${twist} 0 0,${picture(line.width, 40, 4, [thread(stitches(rows))])} 0 0,${ground}`);
  name(`${id}-knot`, `${twist} 0 0,${picture(23, 23, loom.cell, [thread(stitches([{ figure: rings(23), x: 0, y: 0 }]))])} 50% 50% no-repeat,${ground}`);
}

const { brandWhite, brandDeep, brand, brandBlush } = { brandWhite: loom.cloths.white.ground, brandDeep: loom.cloths.red.thread, brand: loom.cloths.red.ground, brandBlush: loom.cloths.blush.ground };
/** The signs of more and less, woven in thick thread. */
const less: Figure = ['#########', '#########', '#########'];
const more: Figure = ['...###...', '...###...', '...###...', '#########', '#########', '#########', '...###...', '...###...', '...###...'];
for (const [id, sign] of [['less', less], ['more', more]] as const) {
  name(id, `${twist} 0 0,${picture(17, 17, loom.cell, [{ color: brandWhite, d: middle(sign, 17) }, { color: brandDeep, opacity: 0.62, d: stitches([{ figure: rings(17, 6, 2), x: 0, y: 0 }]) }].reverse())} 50% 50% no-repeat,${brand}`);
}
/** The great condor on red, for the card that is kept; a border of rhombuses; the edge of a folded cloth. */
name('condor', `${twist} 0 0,${picture(44, 44, loom.big, [{ color: brandWhite, d: middle(figures.condor, 44) }])} 50% 45% no-repeat,${brand}`);
const border = row([figures.rhombus, figures.star], 3, 9);
name('border', `${twist} 0 0,${picture(border.width, 9, loom.cell, [{ color: brandBlush, d: stitches(border.placed) }])} 0 50% repeat-x,${brand}`);
// the ribbon things hang from: it leaves the rest of its box free
name('ribbon', `${picture(border.width, 9, loom.cell, [{ color: brand, d: `M0 0h${border.width}v9h-${border.width}z` }, { color: brandBlush, d: stitches(border.placed) }])} 0 0 repeat-x`);
name('edge', `${twist} 0 0,${picture(6, 10, loom.cell, [{ color: brandBlush, d: 'M0 0h1v1h1v1h1v1h1v1h1v2h-1v1h-1v1h-1v1h-1v1h-1v-2h1v-1h1v-1h1v-2h-1v-1h-1v-1h-1z' }])} 0 0 repeat-y,${brand}`);
for (const id of ['heart', 'check', 'moon', 'pot', 'wings', 'rhombus', 'star'] as const) {
  name(`sign-${id}`, picture(11, 11, 2, [{ color: brandWhite, d: middle(figures[id], 11) }]));
}
name('lines', `url(${assets.loom.chinchilla})`);

const style = document.createElement('style');
style.textContent = `:root{${names.join(';')}}`;
document.head.append(style);
