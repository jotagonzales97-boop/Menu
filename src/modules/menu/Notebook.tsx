import { useEffect, useMemo, useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { S } from '@/config/strings';
import { buildPages, categoryStarts } from '@/core/menu/selectors';
import type { MenuData } from '@/core/menu/types';
import { zoomBetween } from '@/shared/anim/zoom';
import { ProductPage } from './ProductPage';

interface Props {
  menu: MenuData;
  /** Where the notebook sits on the table: the zoom starts/ends here. */
  from: DOMRect;
  onClose: () => void;
}

/** Full-screen notebook: swipe pages sideways, category tabs jump between chapters. */
export function Notebook({ menu, from, onClose }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const index = useSignal(0);

  const pages = useMemo(() => buildPages(menu), [menu]);
  const starts = useMemo(() => categoryStarts(pages), [pages]);

  useEffect(() => {
    if (root.current) zoomBetween(root.current, from);
  }, []);

  const close = () => {
    if (!root.current) return onClose();
    zoomBetween(root.current, from, true).finished.then(onClose, onClose);
  };

  const onScroll = () => {
    const t = track.current;
    if (t) index.value = Math.round(t.scrollLeft / t.clientWidth);
  };

  const goTo = (i: number) => {
    const t = track.current;
    if (t) t.scrollTo({ left: i * t.clientWidth, behavior: 'smooth' });
  };

  const activeCategory = pages[index.value]?.category.id;

  return (
    <div class="notebook" ref={root} role="dialog" aria-modal="true">
      <header class="notebook__bar">
        <nav class="notebook__tabs" aria-label={S.menu.categories}>
          {menu.categories.map((c) => {
            const start = starts.get(c.id);
            if (start === undefined) return null;
            return (
              <button
                type="button"
                class={`tab${c.id === activeCategory ? ' tab--active' : ''}`}
                onClick={() => goTo(start)}
              >
                {c.name}
              </button>
            );
          })}
        </nav>
        <button type="button" class="notebook__close" aria-label={S.menu.closeNotebook} onClick={close}>
          ×
        </button>
      </header>

      {pages.length === 0 ? (
        <p class="notice">{S.menu.emptyMenu}</p>
      ) : (
        <div class="notebook__track" ref={track} onScroll={onScroll}>
          {pages.map((p) => (
            <ProductPage key={p.product.id} page={p} currency={menu.currency} />
          ))}
        </div>
      )}

      {pages.length > 0 && (
        <footer class="notebook__count">{S.menu.pageOf(index.value + 1, pages.length)}</footer>
      )}
    </div>
  );
}
