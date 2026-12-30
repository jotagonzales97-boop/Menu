import type { ComponentChildren } from 'preact';
import { assets } from '@/config/assets';
import { Icon, type IconId } from '@/shared/listings/Icon';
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
      {tabs && (
        <nav class="pn-tabs">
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
              <Icon id={t.icon} />
              <span>{t.label}</span>
              {!!t.badge && <b>{t.badge}</b>}
            </button>
          ))}
        </nav>
      )}
      <main key={at} class="pn-main">
        {children}
      </main>
    </div>
  );
}
