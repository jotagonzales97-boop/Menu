import { useEffect, useRef } from 'preact/hooks';
import { useSignal, type Signal } from '@preact/signals';
import { productImage } from '@/config/assets';
import { S } from '@/config/strings';
import { MAX_QTY, orderCount, orderTotal, recommend } from '@/core/menu/order';
import type { MenuData, Product } from '@/core/menu/types';
import { money as formatMoney } from '@/shared/money';
import { CategoryCarousel } from './CategoryCarousel';
import type { OrderSummary } from './menuSheet';

/**
 * The three sheets as real HTML laid exactly over the 3D paper once the camera has arrived:
 * native scroll, native search, sharp text. The paper underneath only shows the title while it unfolds.
 */
type Change = (id: string, delta: number) => void;

const norm = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function Qty({ p, qty, onChange, onPlus }: { p: Product; qty: number; onChange: Change; onPlus?: (el: HTMLElement) => void }) {
  return (
    <div class="qty">
      <button type="button" aria-label={S.stage.menu.less} disabled={qty === 0} onClick={() => onChange(p.id, -1)}>
        −
      </button>
      <span>{qty}</span>
      <button
        type="button"
        aria-label={S.stage.menu.more}
        disabled={!p.available || qty >= MAX_QTY}
        onClick={(e) => {
          onChange(p.id, 1);
          onPlus?.(e.currentTarget);
        }}
      >
        +
      </button>
    </div>
  );
}

const PencilIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" />
  </svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);

/** The menu: title, search, category chips, and one long list that scrolls. */
export function MenuPanel({ summary, onChange, onFly, onEdit, jump }: { summary: OrderSummary; onChange: Change; onFly: (id: string, el: HTMLElement) => void; onEdit: () => void; jump: Signal<string> }) {
  const { menu, order } = summary;
  const query = useSignal('');
  const active = useSignal('');
  const list = useRef<HTMLDivElement>(null);
  const go = (id: string): void => {
    const el = list.current?.querySelector<HTMLElement>(`[data-cat="${id}"]`);
    if (el && list.current) list.current.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
  };
  useEffect(() => {
    if (!jump.value) return;
    const id = jump.value;
    jump.value = '';
    const t = setTimeout(() => go(id), 650);
    return () => clearTimeout(t);
  }, [jump.value]);
  if (!menu) return null;
  const q = norm(query.value.trim());
  const groups = menu.categories
    .map((c) => ({ c, items: menu.products.filter((p) => p.categoryId === c.id && (!q || norm(`${p.name} ${p.description}`).includes(q))) }))
    .filter((g) => g.items.length > 0);
  const current = groups.find((g) => g.c.id === active.value) ?? groups[0];
  const count = orderCount(order);

  const onScroll = (): void => {
    const box = list.current;
    if (!box) return;
    let id = groups[0]?.c.id ?? '';
    box.querySelectorAll<HTMLElement>('[data-cat]').forEach((el) => {
      if (el.offsetTop <= box.scrollTop + 24) id = el.dataset.cat ?? id;
    });
    if (id !== active.value) active.value = id;
  };

  return (
    <section class="pn mp" aria-label={S.stage.menu.title}>
      <header class="mp__head">
        <h2 class="pn__title">{S.stage.menu.title}</h2>
        {count > 0 && (
          <button type="button" class="mp__edit" onClick={onEdit}>
            <PencilIcon />
            {S.stage.menu.edit} ({count})
          </button>
        )}
      </header>
      <label class="mp__search">
        <SearchIcon />
        <input type="search" placeholder={S.stage.menu.search} value={query.value} onInput={(e) => {
            query.value = e.currentTarget.value;
            list.current?.scrollTo({ top: 0 });
          }} />
      </label>
      <nav class="mp__cats" aria-label={S.stage.menu.title}>
        {groups.map(({ c }) => (
          <button key={c.id} type="button" class="mp__chip" aria-pressed={current?.c.id === c.id} onClick={() => go(c.id)}>
            {c.name}
          </button>
        ))}
      </nav>
      {current && (
        <p class="mp__now">
          <strong>{current.c.name}</strong> · {S.stage.menu.in(current.items.length)}
        </p>
      )}
      <div class="mp__list" ref={list} onScroll={onScroll}>
        {groups.length === 0 && <p class="pn__empty">{S.stage.menu.noResults}</p>}
        {groups.map(({ c, items }) => (
          <section key={c.id} data-cat={c.id}>
            <h3 class="mp__section">{c.name}</h3>
            {items.map((p) => {
              const qty = order.get(p.id) ?? 0;
              return (
                <article key={p.id} class="mp__row" data-on={qty > 0 ? '' : undefined}>
                  <img class="mp__img" src={productImage(p.image)} alt="" loading="lazy" />
                  <div class="mp__txt">
                    <h4>{p.name}</h4>
                    <p>{p.description}</p>
                  </div>
                  <div class="mp__buy">
                    <strong>{p.available ? formatMoney(p.price, menu.currency) : S.stage.sheet.soldOut}</strong>
                    <Qty p={p} qty={qty} onChange={onChange} onPlus={(el) => onFly(p.id, el)} />
                  </div>
                </article>
              );
            })}
          </section>
        ))}
      </div>
    </section>
  );
}

/** What was picked, with big vertical photos as the background of each card and the quantity on top. */
export function SelectionPanel({ summary, onChange }: { summary: OrderSummary; onChange: Change }) {
  const { menu, order } = summary;
  if (!menu) return null;
  const lines = menu.products.filter((p) => order.has(p.id));
  return (
    <section class="pn sp" aria-label={S.stage.selection.title}>
      <header class="sp__head">
        <h2 class="pn__title">{S.stage.selection.title}</h2>
        <p>{lines.length ? S.stage.selection.subtitle : ''}</p>
      </header>
      {lines.length === 0 ? (
        <p class="pn__empty">{S.stage.selection.empty}</p>
      ) : (
        <div class="sp__grid" data-n={Math.min(lines.length, 3)}>
          {lines.map((p) => {
            const qty = order.get(p.id) ?? 0;
            return (
              <article key={p.id} class="sp__card">
                <img src={productImage(p.image)} alt="" />
                <div class="sp__info">
                  <h3>{p.name}</h3>
                  <span>{formatMoney(p.price * qty, menu.currency)}</span>
                  <Qty p={p} qty={qty} onChange={onChange} />
                </div>
              </article>
            );
          })}
        </div>
      )}
      <footer class="sp__foot">
        <span>{S.stage.selection.total}</span>
        <strong>{formatMoney(orderTotal(menu, order), menu.currency)}</strong>
      </footer>
    </section>
  );
}

function carouselItems(menu: MenuData) {
  return menu.categories
    .map((c) => {
      const items = menu.products.filter((p) => p.categoryId === c.id);
      return { id: c.id, name: c.name, count: items.length, img: productImage(items[0]?.image ?? '') };
    })
    .filter((c) => c.count > 0);
}

/** "Tu pedido": edit what you ordered, recommendations, total and pay; the category carousel sits in the background. */
export function OrderPanel({ summary, onChange, onPay, onPick }: { summary: OrderSummary; onChange: Change; onPay: () => void; onPick: (cat: string) => void }) {
  const { menu, order } = summary;
  if (!menu) return null;
  const lines = menu.products.filter((p) => order.has(p.id));
  const offers = recommend(menu, order, 6);
  const count = orderCount(order);
  const money = (c: number): string => formatMoney(c, menu.currency);
  return (
    <section class="pn op" aria-label={S.stage.cart.title}>
      <header class="op__head">
        <h2 class="pn__title">{S.stage.cart.title}</h2>
        <span>{count > 0 ? S.stage.menu.in(count) : ''}</span>
      </header>
      <div class="op__body">
        {lines.length === 0 ? (
          <p class="pn__empty">{S.stage.cart.empty}</p>
        ) : (
          <ul class="op__lines">
            {lines.map((p) => (
              <li key={p.id} class="op__line">
                <img src={productImage(p.image)} alt="" />
                <div>
                  <b>{p.name}</b>
                  <span>{money(p.price * (order.get(p.id) ?? 0))}</span>
                </div>
                <Qty p={p} qty={order.get(p.id) ?? 0} onChange={onChange} />
              </li>
            ))}
          </ul>
        )}
        {offers.length > 0 && (
          <>
            <h3 class="op__sub">{S.stage.cart.recommended}</h3>
            <ul class="op__offers">
              {offers.map((p) => (
                <li key={p.id}>
                  <img src={productImage(p.image)} alt="" />
                  <b>{p.name}</b>
                  <span>{money(p.price)}</span>
                  <button type="button" onClick={() => onChange(p.id, 1)}>
                    {S.stage.cart.add}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
      <footer class="op__foot">
        <span>
          {S.stage.cart.total} <strong>{money(orderTotal(menu, order))}</strong>
        </span>
        <button type="button" class="stage__cta op__pay" disabled={count === 0} onClick={onPay}>
          {S.stage.cart.pay}
        </button>
      </footer>
      <CategoryCarousel items={carouselItems(menu)} countLabel={S.stage.menu.unit} onPick={onPick} />
    </section>
  );
}
