import { useEffect, useRef, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { explore } from '@/config/explore';
import { exploreText as T } from '@/config/strings/explore';
import { LangSwitch } from '@/shared/brand/LangSwitch';
import { Title, usePageTitle } from '@/shared/brand/Chrome';
import { Icon } from '@/shared/listings/Icon';
import { route, traveller } from '@/shared/listings/route';
import type { Item } from '@/shared/listings/show';
import type { useDirectory } from '@/shared/listings/useDirectory';
import { Picks } from '../today/Picks';
import type { Over } from '../today/Today';
import { Now } from './Now';
import { SaveTrip } from './SaveTrip';
import { asking, closeApp, showTab, tab, TABS, type Tab } from './state';
import { Trip } from './Trip';
import './app.css';

/** The brand's drawings are the icons of the three tabs. */
const icons: Record<Tab, string> = { descubrir: assets.doorMarks.alma, viaje: assets.doorMarks.cronicas, hoy: assets.doorMarks.carta };

/**
 * The app of the city, over the whole page: discover (the pile of cards), my trip (the days) and today. It is opened
 * from the home page and closes back to it; nothing is loaded again.
 */
export function AppScreen({ dir, onOver }: { dir: ReturnType<typeof useDirectory>; onOver: (over: Over) => void }) {
  const at = tab.value ?? 'descubrir';
  const view = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const stops = route.value.map((name) => dir.items.find((i) => i.name === name)).filter((i): i is Item => !!i);
  const name = traveller.value?.name;
  usePageTitle(`${T.home.title} ${T.home.accent}`);

  useEffect(() => {
    document.documentElement.classList.add('ap-open');
    return () => document.documentElement.classList.remove('ap-open');
  }, []);
  useEffect(() => view.current!.scrollTo(0, 0), [at]);
  // asked once, when there is something to lose
  useEffect(() => {
    if (!traveller.value && route.value.length >= explore.inviteAfter) setSaving(true);
  }, [route.value.length]);

  return (
    <div class="app" role="dialog" aria-modal="true" aria-label={T.home.kicker}>
      <header class="app-top">
        <button type="button" class="app-back" aria-label={T.app.close} onClick={closeApp}>
          ‹
        </button>
        <h1 class="app-title">
          <Title a={T.home.title} b={T.home.accent} />
        </h1>
        <span class="app-side">
          <LangSwitch />
          <button type="button" class="app-me" aria-haspopup="dialog" aria-label={name ? T.save.saved(name) : T.save.account} onClick={() => setSaving(true)}>
            <Icon id={name ? 'check' : 'user'} />
          </button>
        </span>
      </header>

      <div class={`app-view app-view--${at}`} ref={view}>
        {at === 'descubrir' && <Picks dir={dir} stops={stops} onOver={onOver} onDays={() => showTab('viaje')} />}
        {at === 'viaje' && <Trip dir={dir} onGuide={() => onOver('helper')} />}
        {at === 'hoy' && <Now dir={dir} onTrip={() => showTab('viaje')} />}
      </div>

      <nav class="app-tabs" aria-label={T.app.label}>
        {TABS.map((id) => (
          <button key={id} type="button" class={id === at ? 'is-on' : ''} aria-current={id === at ? 'page' : undefined} {...(id === 'viaje' ? { 'data-list': '' } : {})} onClick={() => showTab(id)}>
            <img src={icons[id]} alt="" />
            {T.app.tabs[id]}
          </button>
        ))}
      </nav>
      {(saving || asking.value) && <SaveTrip onClose={() => ((asking.value = false), setSaving(false))} />}
    </div>
  );
}
