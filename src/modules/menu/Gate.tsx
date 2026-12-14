import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { appConfig } from '@/config/app';
import { assets } from '@/config/assets';
import { S } from '@/config/strings';
import type { Access } from '@/core/geo';
import { checkAccess, permission } from '@/shared/place';
import './gate.css';

type Loc = 'idle' | 'checking' | Access;

/**
 * The welcome screen. It covers the 3D table while it loads, so the visitor already picks the language and
 * answers the location question; "Enter the menu" opens the table once both are done and the table is ready.
 */
export function Gate({ lang, busy, ready, onLang, onEnter }: { lang: string; busy: boolean; ready: boolean; onLang: (code: string) => void; onEnter: (access: Access) => void }) {
  const loc = useSignal<Loc>('idle');
  const leaving = useSignal(false);

  const locate = async (): Promise<void> => {
    loc.value = 'checking';
    loc.value = await checkAccess(0);
  };

  // someone who already allowed the location in this browser does not have to tap for it again
  useEffect(() => {
    void permission().then((p) => {
      if (p === 'granted') void locate();
    });
  }, []);

  const answered = loc.value !== 'idle' && loc.value !== 'checking';
  const canEnter = answered && ready && !busy && !leaving.value;
  const status = loc.value === 'idle' || loc.value === 'checking' ? null : S.gate[loc.value];

  const enter = (): void => {
    if (!canEnter || loc.value === 'idle' || loc.value === 'checking') return;
    leaving.value = true;
    onEnter(loc.value);
  };

  return (
    <div class="gate" style={{ backgroundImage: `url(${assets.gate.table})` }} data-leaving={leaving.value ? '' : undefined} role="dialog" aria-modal="true" aria-label={S.gate.title}>
      <div class="gate__card">
        <img class="gate__logo" src={assets.brand.logo} alt={S.app.name} />
        <h1 class="gate__title">{S.gate.title}</h1>
        <p class="gate__text">{S.gate.subtitle}</p>

        <section class="gate__block" aria-label={S.gate.language}>
          <h2>{S.gate.language}</h2>
          <div class="gate__langs" role="group" aria-label={S.gate.language}>
            {appConfig.languages.map((l) => (
              <button key={l.code} type="button" class="gate__lang" lang={l.code} aria-pressed={lang === l.code} disabled={busy} onClick={() => onLang(l.code)}>
                {l.name}
              </button>
            ))}
          </div>
        </section>

        <section class="gate__block" aria-label={S.gate.location}>
          <h2>{S.gate.location}</h2>
          <p class="gate__text gate__text--small">{S.gate.locationWhy}</p>
          {(loc.value === 'idle' || loc.value === 'denied' || loc.value === 'unavailable') && (
            <button type="button" class="gate__btn gate__btn--soft" onClick={() => void locate()}>
              {loc.value === 'idle' ? S.gate.allow : S.gate.retry}
            </button>
          )}
          {loc.value === 'checking' && <p class="gate__status">{S.gate.checking}</p>}
          {status && (
            <p class="gate__status" data-kind={loc.value} role="status">
              {status}
            </p>
          )}
        </section>

        <button type="button" class="gate__btn" disabled={!canEnter} onClick={enter}>
          {ready && !busy ? S.gate.enter : S.gate.preparing}
        </button>
        {!answered && ready && !busy && <p class="gate__text gate__text--small">{S.gate.needLocation}</p>}
      </div>
    </div>
  );
}
