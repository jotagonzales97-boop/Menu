// Dev-only page (never part of the build): draws one sheet of the menu flat, with real data and an empty
// order, on a transparent background, so it can be photographed for the unfolding animation.
//   /tools/shots/shots.html?p=index|centre|order&w=373&h=746
import { render } from 'preact';
import '@/shared/styles/base.css';
import '@fontsource/lato/latin-400.css';
import '@fontsource/lato/latin-700.css';
import '@fontsource/lato/latin-900.css';
import '@/modules/menu/stage/stage.css';
import menuJson from '@/content/menu.json';
import { emptyOrder } from '@/core/menu/order';
import { parseMenu } from '@/core/menu/parse';
import { CartPanel, MenuPanel, PayPanel, type CartCtl } from '@/modules/menu/stage/Panels';

const q = new URLSearchParams(location.search);
const which = q.get('p') ?? 'index';
const w = Number(q.get('w') ?? 373);
const h = Number(q.get('h') ?? 746);
const menu = parseMenu(menuJson);
const summary = { menu, order: emptyOrder };
const noop = (): void => {};
const ctl: CartCtl = { customs: new Map() as never, note: '', editing: null, change: noop, edit: noop, extra: noop, layer: noop, productNote: noop, orderNote: noop, more: noop } as CartCtl;

render(
  <div style={{ width: `${w}px`, height: `${h}px`, position: 'relative' }}>
    {which === 'index' && <MenuPanel summary={summary} onChange={noop} onFly={noop} />}
    {which === 'centre' && <CartPanel summary={summary} ctl={ctl} />}
    {which === 'order' && <PayPanel summary={summary} customs={new Map() as never} note="" method={null} onMethod={noop} />}
  </div>,
  document.getElementById('root')!,
);
