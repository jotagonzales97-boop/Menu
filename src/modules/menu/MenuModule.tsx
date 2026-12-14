import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { assets } from '@/config/assets';
import { S } from '@/config/strings';
import type { Access } from '@/core/geo';
import { Gate } from './Gate';
import { Stage, type StageStatus } from './stage/Stage';
import { access, chooseLanguage, lang, refreshMenuOnce, startLanguage } from './state';
import './menu.css';

/**
 * Digital menu. A welcome screen (language, location, Enter) covers a plain floor-coloured screen while
 * the 3D stage (a pop-up card on the table) loads; "Enter the menu" opens the table and starts its
 * animation. If 3D cannot start even after retries, the plain screen offers a retry button.
 */
export function MenuModule() {
  const stage = useSignal<StageStatus | 'loading'>('loading');
  const switching = useSignal(true);
  const entered = useSignal(false);
  const code = lang.value;

  useEffect(() => {
    refreshMenuOnce();
    void chooseLanguage(startLanguage()).then(() => (switching.value = false));
  }, []);

  /** A new language rebuilds the table (its painted words change), so the 3D starts over behind the welcome screen. */
  const pick = (next: string): void => {
    if (next === lang.value || switching.value) return;
    switching.value = true;
    stage.value = 'loading';
    void chooseLanguage(next).then(() => (switching.value = false));
  };

  const enter = (a: Access): void => {
    access.value = a;
    entered.value = true;
  };

  return (
    <>
      <div class="loading" style={{ backgroundImage: `url(${assets.gate.table})` }}>
        {stage.value === 'failed' && (
          <div class="loading__retry">
            <p>{S.stage.unavailable}</p>
            <button type="button" class="stage__cta" onClick={() => location.reload()}>
              {S.stage.retry}
            </button>
          </div>
        )}
      </div>
      {code && stage.value !== 'failed' && <Stage key={code} onStatus={(s) => (stage.value = s)} started={entered.value} canOrder={access.value === 'allowed'} />}
      {code && !entered.value && <Gate lang={code} busy={switching.value} ready={stage.value === 'ready'} onLang={pick} onEnter={enter} />}
    </>
  );
}
