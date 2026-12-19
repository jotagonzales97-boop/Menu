import type { ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { S } from '@/config/strings';
import { navigate, pathname, resolveModule } from './router';

/** Loads the module chunk for the current route and renders it. */
export function App() {
  const mod = resolveModule(pathname.value);
  const [view, setView] = useState<{ id: string; Comp: ComponentType } | null>(null);

  useEffect(() => {
    if (!mod) return;
    let live = true;
    mod.load().then((m) => live && setView({ id: mod.id, Comp: m.default }));
    return () => {
      live = false;
    };
  }, [mod?.id]);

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
  if (!view || view.id !== mod.id) return <main class={`notice notice--${mod.id}`}>{S.app.loading}</main>;
  return <view.Comp />;
}
