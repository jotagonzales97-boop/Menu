import { useEffect, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { appConfig } from '@/config/app';
import { assets, productImage } from '@/config/assets';
import { S } from '@/config/strings';
import { buildLevel, cartTotal, changeExtra, customOf, dropCustom, emptyCustoms, levelImage, setNote, toggleLayer, type Customs } from '@/core/menu/custom';
import { checkPlace, recordPlace } from '@/core/menu/guard';
import { MAX_ITEMS, orderCount } from '@/core/menu/order';
import { buildReceipt, type PayMethod, type Receipt } from '@/core/menu/receipt';
import { checkAccess } from '@/shared/place';
import { money as formatMoney } from '@/shared/money';
import { menu } from '../state';
import { Invoice } from './Invoice';
import { CartPanel, MenuPanel, PayPanel, type CartCtl } from './Panels';
import type { OrderSummary, PanelId } from './menuSheet';
import type { StageState, World } from './world';
import '@fontsource/lato/latin-400.css';
import '@fontsource/lato/latin-700.css';
import '@fontsource/lato/latin-900.css';
import './stage.css';

export type StageStatus = 'ready' | 'failed';

const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

/**
 * The 3D table with the pop-up card. The heavy part (three.js + the scene) is a separate chunk
 * that loads after the first paint; until it is ready the caller keeps showing the still image.
 */
const PANELS = ['index', 'centre', 'order'] as const;

const ordersKey = `${appConfig.storagePrefix}orders`;

/** When this phone placed its recent orders (ms), kept so a reload does not reset the brakes. */
function orderHistory(): number[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(ordersKey) ?? '[]');
    return Array.isArray(raw) ? raw.filter((t): t is number => typeof t === 'number' && Number.isFinite(t)) : [];
  } catch {
    return [];
  }
}

function saveOrderHistory(h: number[]): void {
  try {
    localStorage.setItem(ordersKey, JSON.stringify(h));
  } catch {
    /* private mode: the brakes still work for this visit */
  }
}

export function Stage({ onStatus, started, canOrder }: { onStatus: (s: StageStatus) => void; started: boolean; canOrder: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const ready = useSignal(false);
  const state = useSignal<StageState>('closed');
  const focus = useSignal<PanelId | null>(null);
  const glow = useSignal<PanelId | null>(null);
  const count = useSignal(0);
  const order = useSignal<OrderSummary | null>(null);
  const mats = useSignal<Partial<Record<PanelId, string>>>({});
  const settled = useSignal<PanelId | null>(null);
  const orderGlow = useSignal(false);
  const customs = useSignal<Customs>(emptyCustoms);
  const orderNote = useSignal('');
  const editing = useSignal<string | null>(null);
  /** While a built drink's edit opens: how many of its layers are showing so far (null = as chosen). */
  const reveal = useSignal<number | null>(null);
  const method = useSignal<PayMethod | null>(null);
  const invoice = useSignal<Receipt | null>(null);
  const notice = useSignal<string | null>(null);
  const paying = useSignal(false);
  const fly = useRef<HTMLDivElement>(null);
  const glowTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let dead = false;
    let w: World | null = null;
    // creating the 3D world can fail now and then (a texture that did not arrive, a busy GPU): try again before giving up
    (async () => {
      for (let attempt = 0; attempt < 4 && !dead; attempt++) {
        try {
          const mod = await import('./world');
          const el = canvas.current;
          if (dead || !el) return;
          w = await mod.createWorld(el, {
            onState: (s) => (state.value = s),
            onOrder: (n) => {
              count.value = n;
              if (w) order.value = w.summary();
            },
            onGuide: (f, g) => {
              focus.value = f;
              glow.value = g;
            },
          });
          if (dead) {
            w.dispose();
            return;
          }
          world.current = w;
          w.setMenu(menu.value);
          order.value = w.summary();
          ready.value = true;
          onStatus('ready');
          return;
        } catch (err) {
          console.warn('3D stage failed to start', attempt, err);
          w = null;
          await new Promise((r) => setTimeout(r, 900));
        }
      }
      if (!dead) onStatus('failed');
    })();
    return () => {
      dead = true;
      w?.dispose();
    };
  }, []);

  // once the visitor has entered the menu they land on the table for a moment, then the card opens by itself and the camera takes over
  useEffect(() => {
    if (!ready.value || !started) return;
    const t = setTimeout(() => world.current?.setOpen(true), 2200);
    return () => clearTimeout(t);
  }, [ready.value, started]);

  // the three sheets carry their real HTML from the moment the card is open (never repainted or swapped when the camera moves between them);
  // each one follows the camera every frame, and only the one the camera has landed on takes taps
  useEffect(() => {
    const w = world.current;
    if (state.value !== 'open' || !w) {
      mats.value = {};
      settled.value = null;
      w?.setCovered(false);
      return;
    }
    settled.value = null;
    let raf = 0;
    let still = 0;
    let prev = '';
    const tick = (): void => {
      const next: Partial<Record<PanelId, string>> = {};
      for (const id of PANELS) {
        const m = w.panelMatrix(id);
        if (m) next[id] = m;
      }
      const key = PANELS.map((id) => next[id]).join('|');
      if (key !== prev) {
        prev = key;
        still = 0;
        mats.value = next;
      } else still++;
      if (still > 10 && focus.value) settled.value = focus.value;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // the photo of each sheet underneath goes once the real layers are on them
    const cover = setTimeout(() => w.setCovered(true), 160);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(cover);
    };
  }, [focus.value, state.value]);

  /** A little copy of the product flies from the + that was tapped to the View cart button of the bar, which then glows. */
  function flyToOrder(id: string, source: HTMLElement): void {
    const sr = source.getBoundingClientRect();
    const x0 = sr.left + sr.width / 2;
    const y0 = sr.top + sr.height / 2;
    const p = menu.value.products.find((x) => x.id === id);
    const target = document.querySelector('[data-nav="cart"]');
    const layer = fly.current;
    if (p && target && layer) {
      const to = target.getBoundingClientRect();
      const from = layer.getBoundingClientRect();
      const img = document.createElement('img');
      img.src = productImage(p.image);
      img.className = 'stage__fly';
      img.style.left = `${x0 - from.left}px`;
      img.style.top = `${y0 - from.top}px`;
      layer.appendChild(img);
      const x = to.left + to.width / 2 - x0;
      const y = to.top + to.height / 2 - y0;
      const anim = img.animate(
        [
          { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
          { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(0.2)`, opacity: 0.4 },
        ],
        { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)' },
      );
      anim.onfinish = () => img.remove();
    }
    orderGlow.value = true;
    clearTimeout(glowTimer.current);
    glowTimer.current = setTimeout(() => (orderGlow.value = false), 3200);
  }

  // a newer menu (the one background refresh) updates the sheet and the photo
  useEffect(() => {
    world.current?.setMenu(menu.value);
  }, [menu.value]);

  const isOpen = state.value === 'open' || state.value === 'opening';

  // the cart sheet is the only place with an edit view; leaving it closes the edit
  useEffect(() => {
    if (focus.value !== 'centre') editing.value = null;
  }, [focus.value]);

  // the standing page of the card shows the photos of what is in the cart (only the product being edited while editing)
  useEffect(() => {
    const s = order.value;
    if (!ready.value || !s?.menu) return;
    const picked = s.menu.products.filter((p) => s.order.has(p.id) && (!editing.value || p.id === editing.value));
    // a built drink shows the glass as the visitor configured it; while its edit opens it is built up layer by layer
    world.current?.showProducts(
      picked.map((p) => {
        if (!p.build) return p.image;
        const building = editing.value === p.id && reveal.value !== null;
        return levelImage(p, building ? (reveal.value ?? 0) : buildLevel(p, customOf(customs.value, p.id)));
      }),
    );
  }, [ready.value, order.value, editing.value, customs.value, reveal.value]);

  // opening the edit of a built drink: the empty glass first, then each layer is added in turn up to what is chosen
  useEffect(() => {
    const p = editing.value ? order.value?.menu?.products.find((x) => x.id === editing.value) : undefined;
    if (!p?.build) {
      reveal.value = null;
      return undefined;
    }
    const target = buildLevel(p, customOf(customs.value, p.id));
    reveal.value = 0;
    if (target === 0) {
      reveal.value = null;
      return undefined;
    }
    let n = 0;
    const t = window.setInterval(() => {
      n += 1;
      reveal.value = n >= target ? null : n;
      if (n >= target) window.clearInterval(t);
    }, 700);
    return () => window.clearInterval(t);
  }, [editing.value]);

  const change = (id: string, delta: number): void => {
    const w = world.current;
    if (!w) return;
    w.changeOrder(id, delta);
    if (!w.summary().order.has(id)) {
      customs.value = dropCustom(customs.value, id);
      if (editing.value === id) editing.value = null;
    }
  };

  const cart: CartCtl = {
    get customs() {
      return customs.value;
    },
    get note() {
      return orderNote.value;
    },
    get editing() {
      return editing.value;
    },
    change,
    edit: (id) => (editing.value = id),
    extra: (id, name, d) => (customs.value = changeExtra(customs.value, id, name, d)),
    layer: (id, name) => (customs.value = toggleLayer(customs.value, id, name)),
    productNote: (id, text) => (customs.value = setNote(customs.value, id, text)),
    orderNote: (text) => (orderNote.value = text),
    more: () => world.current?.focusPanel('index'),
  };

  const pay = async (): Promise<void> => {
    const s = order.value;
    if (paying.value || !s?.menu || !method.value || orderCount(s.order) === 0) return;
    paying.value = true;
    try {
      // the position is read again now (not the one from the welcome screen): ordering is for people who are there
      const where = await checkAccess();
      if (where !== 'allowed') {
        notice.value = S.stage.notice[where];
        return;
      }
      if (orderCount(s.order) > MAX_ITEMS) {
        notice.value = S.stage.notice.full(MAX_ITEMS);
        return;
      }
      const now = Date.now();
      const history = orderHistory();
      const turn = checkPlace(history, now, appConfig.orderLimits);
      if (!turn.ok) {
        notice.value = turn.reason === 'cooldown' ? S.stage.notice.cooldown(turn.waitSec) : S.stage.notice.hourly(Math.ceil(turn.waitSec / 60));
        return;
      }
      invoice.value = buildReceipt(s.menu, s.order, method.value, now, customs.value, orderNote.value, appConfig.orderLimits.maxNoteChars);
      saveOrderHistory(recordPlace(history, now));
    } finally {
      paying.value = false;
    }
  };

  const newOrder = (): void => {
    invoice.value = null;
    customs.value = emptyCustoms;
    orderNote.value = '';
    method.value = null;
    editing.value = null;
    world.current?.clearOrder();
    world.current?.focusPanel('index');
  };

  // the bar at the bottom follows the step: menu (price, count, View cart), cart (subtotal, Go pay), pay (total, Pay)
  const step = focus.value === 'centre' ? 'cart' : focus.value === 'order' ? 'pay' : 'menu';
  const sum = order.value;
  const total = sum?.menu ? cartTotal(sum.menu, sum.order, customs.value) : 0;
  const price = sum?.menu ? formatMoney(total, sum.menu.currency) : '';
  const empty = count.value === 0;
  const action =
    step === 'menu'
      ? { label: S.stage.bar.viewCart, off: empty, run: () => world.current?.focusPanel('centre'), nav: 'cart' }
      : step === 'cart'
        ? editing.value
          ? { label: S.stage.bar.done, off: false, run: () => (editing.value = null), nav: 'done' }
          : { label: S.stage.bar.goPay, off: empty, run: () => world.current?.focusPanel('order'), nav: 'pay' }
        : { label: S.stage.bar.pay, off: empty || !method.value || paying.value, run: () => void pay(), nav: 'confirm' };
  const small = step === 'menu' ? S.stage.menu.in(count.value) : step === 'cart' ? S.stage.bar.subtotal : S.stage.bar.total;

  return (
    <div class="stage" data-ready={ready.value ? '' : undefined}>
      <canvas ref={canvas} class="stage__canvas" role="img" aria-label={S.stage.canvasLabel} />
      {ready.value && (
        <>
          <div class="stage__fly-layer" ref={fly} aria-hidden="true" />
          <nav class="stage__bar" aria-label={S.stage.nav.label} style={{ borderImageSource: `url(${assets.stage.chalkboard})` }}>
            {step === 'pay' && (
              <button type="button" class="stage__back" aria-label={S.stage.bar.back} onClick={() => world.current?.focusPanel('centre')}>
                <BackIcon />
              </button>
            )}
            <div class="stage__sum">
              {step === 'menu' && empty ? (
                <span class="stage__hint">{canOrder ? S.stage.bar.pickHint : S.stage.bar.browseOnly}</span>
              ) : (
                <>
                  <strong>{price}</strong>
                  <small>{small}</small>
                </>
              )}
            </div>
            <button
              type="button"
              class="stage__go"
              style={{ backgroundImage: `url(${assets.stage.chalkButton})` }}
              data-nav={action.nav}
              disabled={!isOpen || action.off}
              data-glow={step === 'menu' && orderGlow.value ? '' : undefined}
              onClick={action.run}
            >
              {action.label}
            </button>
          </nav>
          {state.value === 'open' &&
            sum &&
            PANELS.map((id) => {
              const m = mats.value[id];
              const box = world.current?.panelBox(id);
              if (!m || !box) return null;
              return (
                <div key={id} class="stage__panel" data-on={settled.value === id ? '' : undefined} style={{ width: `${box.w}px`, height: `${box.h}px`, transform: m }}>
                  {id === 'index' && <MenuPanel summary={sum} canOrder={canOrder} onChange={change} onFly={flyToOrder} />}
                  {id === 'centre' && <CartPanel summary={sum} ctl={cart} />}
                  {id === 'order' && <PayPanel summary={sum} customs={customs.value} note={orderNote.value} method={method.value} onMethod={(mm) => (method.value = mm)} />}
                </div>
              );
            })}
        </>
      )}
      {notice.value && (
        <div class="stage__notice" role="alertdialog" aria-modal="true" aria-label={notice.value}>
          <div class="stage__notice-box">
            <p>{notice.value}</p>
            <button type="button" class="stage__cta" onClick={() => (notice.value = null)}>
              {S.stage.notice.ok}
            </button>
          </div>
        </div>
      )}
      {invoice.value && <Invoice receipt={invoice.value} onDone={newOrder} />}
    </div>
  );
}
