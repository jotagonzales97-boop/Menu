import { useEffect, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { S } from '@/config/strings';
import { menu } from '../state';
import { Checkout } from './Checkout';
import type { OrderSummary, PanelId } from './menuSheet';
import type { StageState, World } from './world';
import './stage.css';

export type StageStatus = 'ready' | 'failed';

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
          onOrder: (n) => (count.value = n),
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
          <div class="stage__dock">
            {isOpen ? (
              <>
                {count.value > 0 && (
                  <button type="button" class="stage__cta stage__cta--pay" onClick={() => world.current?.requestPay()}>
                    {S.stage.payCount(count.value)}
                  </button>
                )}
                <div class="stage__nav">
                  {(['index', 'centre', 'order'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      class="stage__pill stage__pill--nav"
                      aria-pressed={focus.value === id}
                      data-glow={glow.value === id ? '' : undefined}
                      onClick={() => world.current?.focusPanel(focus.value === id ? null : id)}
                    >
                      {id === 'centre' ? S.stage.nav.info : S.stage.nav[id]}
                    </button>
                  ))}
                </div>
                <button type="button" class="stage__pill" onClick={() => world.current?.setOpen(false)}>
                  {S.stage.closeCard}
                </button>
              </>
            ) : (
              <button type="button" class="stage__cta" disabled={state.value === 'closing'} onClick={() => world.current?.setOpen(true)}>
                {S.stage.openCard}
              </button>
            )}
          </div>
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
