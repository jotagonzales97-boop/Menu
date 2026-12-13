import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { S } from '@/config/strings';
import { Stage, type StageStatus } from './stage/Stage';
import { refreshMenuOnce } from './state';
import './menu.css';

/**
 * Digital menu. A plain floor-coloured screen shows while the 3D stage (a pop-up card on the
 * table) loads, so no picture flashes first. If 3D cannot start even after retries, the same plain
 * screen offers a retry button.
 */
export function MenuModule() {
  const stage = useSignal<StageStatus | 'loading'>('loading');

  useEffect(refreshMenuOnce, []);

  return (
    <>
      <div class="loading">
        {stage.value === 'failed' && (
          <div class="loading__retry">
            <p>{S.stage.unavailable}</p>
            <button type="button" class="stage__cta" onClick={() => location.reload()}>
              {S.stage.retry}
            </button>
          </div>
        )}
      </div>
      {stage.value !== 'failed' && <Stage onStatus={(s) => (stage.value = s)} />}
    </>
  );
}
