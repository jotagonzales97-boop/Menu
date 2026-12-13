import { useEffect, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { assets, productImage } from '@/config/assets';
import { S } from '@/config/strings';
import { menu } from '../state';
import { Cart } from './Cart';
import { Checkout } from './Checkout';
import type { OrderSummary, PanelId } from './menuSheet';
import type { StageState, World } from './world';
import '@fontsource/lato/latin-400.css';
import '@fontsource/lato/latin-700.css';
import '@fontsource/lato/latin-900.css';
import './stage.css';

export type StageStatus = 'ready' | 'failed';

/** Line icons for the bottom bar (drawn with the text colour): the list, an "i" in a circle, a shopping bag. */
function NavIcon({ id }: { id: 'index' | 'centre' | 'order' }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {id === 'index' && <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />}
      {id === 'centre' && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.5M12 7.6h.01" />
        </>
      )}
      {id === 'order' && (
        <>
          <path d="M5.5 8.5h13l-1 11h-11z" />
          <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
        </>
      )}
    </svg>
  );
}

/**
 * The 3D table with the pop-up card. The heavy part (three.js + the scene) is a separate chunk
 * that loads after the first paint; until it is ready the caller keeps showing the still image.
 */
export function Stage({ onStatus }: { onStatus: (s: StageStatus) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const ready = useSignal(false);
  const state = useSignal<StageState>('closed');
  const paying = useSignal<OrderSummary | null>(null);
  const focus = useSignal<PanelId | null>(null);
  const glow = useSignal<PanelId | null>(null);
  const count = useSignal(0);
  const order = useSignal<OrderSummary | null>(null);
  const cartOpen = useSignal(false);
  const orderGlow = useSignal(false);
  const fly = useRef<HTMLDivElement>(null);
  const glowTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    let dead = false;
    let w: World | null = null;
    (async () => {
      try {
        const mod = await import('./world');
        const el = canvas.current;
        if (dead || !el) return;
        w = await mod.createWorld(el, {
          onState: (s) => (state.value = s),
          onPay: (o) => (paying.value = o),
          onOrder: (n) => {
            count.value = n;
            if (w) order.value = w.summary();
          },
          onAdd: (id, x, y) => flyToOrder(id, x, y),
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
      } catch {
        if (!dead) onStatus('failed');
      }
    })();
    return () => {
      dead = true;
      w?.dispose();
    };
  }, []);

  // the visitor lands on the table for a moment, then the card opens by itself and the camera takes over
  useEffect(() => {
    if (!ready.value) return;
    const t = setTimeout(() => world.current?.setOpen(true), 2200);
    return () => clearTimeout(t);
  }, [ready.value]);

  /** A little copy of the product flies from where it was tapped to the "Mi pedido" button, which then glows. */
  function flyToOrder(id: string, x0: number, y0: number): void {
    const p = menu.value.products.find((x) => x.id === id);
    const target = document.querySelector('[data-nav="centre"]');
    const layer = fly.current;
    if (p && target && layer) {
      const to = target.getBoundingClientRect();
      const from = layer.getBoundingClientRect();
      const img = document.createElement('img');
      img.src = productImage(p.image);
      img.className = 'stage__fly';
      img.style.left = `${x0}px`;
      img.style.top = `${y0}px`;
      layer.appendChild(img);
      const x = to.left + to.width / 2 - from.left - x0;
      const y = to.top + to.height / 2 - from.top - y0;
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

  return (
    <div class="stage" data-ready={ready.value ? '' : undefined}>
      <canvas ref={canvas} class="stage__canvas" role="img" aria-label={S.stage.canvasLabel} />
      {ready.value && (
        <>
          <div class="stage__fly-layer" ref={fly} aria-hidden="true" />
          <nav class="stage__bar" aria-label={S.stage.nav.label} style={{ borderImageSource: `url(${assets.stage.chalkboard})` }}>
            {(['index', 'centre', 'order'] as const).map((id) => {
              const active = id === 'order' ? cartOpen.value : focus.value === id;
              return (
                <button
                  key={id}
                  type="button"
                  class="stage__tab"
                  data-nav={id}
                  disabled={!isOpen}
                  aria-label={id === 'centre' ? S.stage.nav.info : S.stage.nav[id]}
                  aria-pressed={active}
                  data-glow={id === 'centre' && orderGlow.value ? '' : undefined}
                  onClick={() => {
                    if (id === 'order') cartOpen.value = !cartOpen.value;
                    else {
                      cartOpen.value = false;
                      world.current?.focusPanel(id);
                    }
                  }}
                >
                  <NavIcon id={id} />
                  {id === 'centre' && count.value > 0 && <span class="stage__badge">{count.value}</span>}
                </button>
              );
            })}
          </nav>
          {cartOpen.value && order.value && (
            <Cart
              summary={order.value}
              onChange={(id, delta) => world.current?.changeOrder(id, delta)}
              onPay={() => world.current?.requestPay()}
              onClose={() => (cartOpen.value = false)}
            />
          )}
        </>
      )}
      {paying.value && (
        <Checkout
          order={paying.value}
          onClose={() => (paying.value = null)}
          onDone={() => {
            paying.value = null;
            world.current?.clearOrder();
          }}
        />
      )}
    </div>
  );
}
