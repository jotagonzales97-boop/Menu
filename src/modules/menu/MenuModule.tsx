import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { Notebook } from './Notebook';
import { Scene } from './Scene';
import { Stage, type StageStatus } from './stage/Stage';
import { menu, refreshMenuOnce } from './state';
import './menu.css';

/**
 * Digital menu. A plain floor-coloured screen shows while the 3D stage (a pop-up card on the
 * table you can look around) loads, so no other picture flashes first. If 3D is not available
 * the still image of the table is shown instead, with the notebook as before.
 */
export function MenuModule() {
  const from = useSignal<DOMRect | null>(null);
  const stage = useSignal<StageStatus | 'loading'>('loading');

  useEffect(refreshMenuOnce, []);

  return (
    <>
      {stage.value === 'failed' ? (
        <div class="poster">
          <Scene onOpen={(rect) => (from.value = rect)} />
        </div>
      ) : (
        <div class="loading" />
      )}
      {stage.value !== 'failed' && <Stage onStatus={(s) => (stage.value = s)} />}
      {from.value && <Notebook menu={menu.value} from={from.value} onClose={() => (from.value = null)} />}
    </>
  );
}
