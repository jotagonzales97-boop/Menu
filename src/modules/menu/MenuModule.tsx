import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { Notebook } from './Notebook';
import { Scene } from './Scene';
import { Stage, type StageStatus } from './stage/Stage';
import { menu, refreshMenuOnce } from './state';
import './menu.css';

/**
 * Digital menu. The still render of the table shows at once; the 3D stage (a pop-up card on the
 * table you can look around) loads behind it and takes over when ready. If 3D is not available
 * the still image stays, with the notebook as before.
 */
export function MenuModule() {
  const from = useSignal<DOMRect | null>(null);
  const stage = useSignal<StageStatus | 'loading'>('loading');

  useEffect(refreshMenuOnce, []);

  return (
    <>
      <div class="poster" inert={stage.value === 'ready'}>
        <Scene onOpen={(rect) => (from.value = rect)} />
      </div>
      {stage.value !== 'failed' && <Stage onStatus={(s) => (stage.value = s)} onMenu={(rect) => (from.value = rect)} />}
      {from.value && <Notebook menu={menu.value} from={from.value} onClose={() => (from.value = null)} />}
    </>
  );
}
