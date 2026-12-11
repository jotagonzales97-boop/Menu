import { useEffect, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { S } from '@/config/strings';
import type { StageState, World } from './world';
import './stage.css';

export type StageStatus = 'ready' | 'failed';

/**
 * The 3D table with the pop-up card. The heavy part (three.js + the scene) is a separate chunk
 * that loads after the first paint; until it is ready the caller keeps showing the still image.
 */
export function Stage({ onStatus, onMenu }: { onStatus: (s: StageStatus) => void; onMenu: (from: DOMRect) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const ready = useSignal(false);
  const state = useSignal<StageState>('closed');

  useEffect(() => {
    let dead = false;
    let w: World | null = null;
    (async () => {
      try {
        const mod = await import('./world');
        const el = canvas.current;
        if (dead || !el) return;
        w = await mod.createWorld(el, {
          onTapCard: () => w?.setOpen(true),
          onState: (s) => (state.value = s),
        });
        if (dead) {
          w.dispose();
          return;
        }
        world.current = w;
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

  const isOpen = state.value === 'open' || state.value === 'opening';

  return (
    <div class="stage" data-ready={ready.value ? '' : undefined}>
      <canvas ref={canvas} class="stage__canvas" role="img" aria-label={S.stage.canvasLabel} />
      {ready.value && (
        <>
          <p class="stage__hint">{S.stage.hint}</p>
          <div class="stage__dock">
            {isOpen ? (
              <>
                <button type="button" class="stage__cta" onClick={(e) => onMenu(e.currentTarget.getBoundingClientRect())}>
                  {S.stage.seeMenu}
                </button>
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
    </div>
  );
}
