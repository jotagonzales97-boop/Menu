import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { assets } from '@/config/assets';
import { Icon, type IconId } from '@/shared/listings/Icon';
import { Chin } from '@/shared/loom/pieces';
import { Mark } from './Chrome';
import { useBar } from './useBar';
import './shell.css';

export interface Tab<V extends string> {
  id: V;
  label: string;
  icon: IconId;
  /** How many things wait there. */
  badge?: number;
}

interface Props<V extends string> {
  cls?: string;
  /** At the right of the top bar. */
  action?: ComponentChildren;
  tabs?: readonly Tab<V>[];
  at?: V;
  onGo?: (to: V) => void;
  children: ComponentChildren;
}

/** A bay of the white arcade: its wall with the arch cut out, two columns, and the keystone. */
const Bay = () => (
  <svg viewBox="0 0 100 104" preserveAspectRatio="none" aria-hidden="true">
    <path class="wall" fill-rule="evenodd" d="M0 0H100V104H0ZM8 104V48C8 21 27 9 50 9S92 21 92 48V104Z" />
    <path class="line" d="M4 46C4 17 25 5 50 5S96 17 96 46M0 44H10M90 44H100M0 50H8M92 50H100M0 97H8M92 97H100M3.5 53V94M96.5 53V94" />
    <path class="wall line" d="M45 0H55L53.5 13H46.5Z" />
    <path class="key" d="M50 3L52.2 6.2 50 9.4 47.8 6.2Z" />
  </svg>
);

/** The sections as the arcade of the city: the open one has red cloth behind its arch, and she runs to it on top. */
function Arcade<V extends string>({ tabs, at, onGo }: { tabs: readonly Tab<V>[]; at?: V; onGo?: (to: V) => void }) {
  const here = Math.max(0, tabs.findIndex((t) => t.id === at));
  const [from, setFrom] = useState(here);
  const running = from !== here;
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setFrom(here), 460);
    return () => clearTimeout(t);
  }, [here]);
  return (
    <nav class="pn-tabs" style={{ '--scene-n': tabs.length, '--scene-at': here }}>
      <span class={`pn-tabs__her${here < from ? ' is-back' : ''}`}>
        <Chin does={running ? 'run' : 'sit'} size={64} />
      </span>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-current={t.id === at ? 'page' : undefined}
          onClick={() => {
            onGo?.(t.id);
            scrollTo(0, 0);
          }}
        >
          <span>
            <Icon id={t.icon} />
            {t.label}
          </span>
          <Bay />
          {!!t.badge && <b>{t.badge}</b>}
        </button>
      ))}
    </nav>
  );
}

/**
 * The panels are apps of their own, not pages of the site: the logo on top, their sections at the thumb (at the side
 * on a wide screen) and nothing else around.
 */
export function AppShell<V extends string>({ cls = '', action, tabs, at, onGo, children }: Props<V>) {
  useBar();
  return (
    <div class={`hm pn${tabs ? ' pn--tabs' : ''} ${cls}`}>
      <header class="pn-top">
        <a href="/">
          <Mark src={assets.site.logo} cls="hm-mark--logo" />
        </a>
        {action}
      </header>
      {tabs && <Arcade tabs={tabs} at={at} onGo={onGo} />}
      <main key={at} class="pn-main">
        {children}
      </main>
    </div>
  );
}
