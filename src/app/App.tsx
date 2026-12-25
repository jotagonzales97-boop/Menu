import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { appConfig } from '@/config/app';
import { S } from '@/config/strings';
import { modules } from './modules';
import { reloadOnce } from './recover';
import { navigate, pathname, resolveModule, warm } from './router';

/** Loads the module chunk for the current route and renders it. */
export function App() {
  const mod = resolveModule(pathname.value);
  const [view, setView] = useState<{ id: string; Comp: ComponentType } | null>(null);

  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!mod) return;
    let live = true;
    setFailed(false);
    mod.load().then(
      (m) => live && setView({ id: mod.id, Comp: m.default }),
      () => live && !reloadOnce() && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [mod?.id]);

  // the pages most people open next, while they look at the first one (the menu keeps the line for itself)
  const up = !!view && view.id !== 'menu';
  useEffect(() => {
    const line = (navigator as { connection?: { saveData?: boolean } }).connection;
    if (!up || line?.saveData) return;
    const t = setTimeout(() => modules.filter((m) => m.ahead).forEach(warm), appConfig.aheadMs);
    return () => clearTimeout(t);
  }, [up]);

  if (!mod) {
    return (
      <main class="notice">
        <p>{S.app.notFound}</p>
        <button type="button" class="btn" onClick={() => navigate('/')}>
          {S.app.backToStart}
        </button>
      </main>
    );
  }
  if (failed)
    return (
      <main class="notice">
        <p role="alert">{S.app.failed}</p>
        <button type="button" class="btn" onClick={() => location.reload()}>
          {S.app.retry}
        </button>
      </main>
    );
  if (!view || view.id !== mod.id) return <main class={`notice notice--wait notice--${mod.id}`}>{S.app.loading}</main>;
  return <view.Comp />;
}
