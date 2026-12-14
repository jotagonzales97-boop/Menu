import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { appConfig } from '@/config/app';
import { assets, productImage } from '@/config/assets';
import { comboLimit, comboPairs } from '@/config/combos';
import { S } from '@/config/strings';
import { cartTotal, customOf, extraLines, lineTotal, MAX_EXTRA, withoutLines, type Customs } from '@/core/menu/custom';
import { suggestCombos } from '@/core/menu/combos';
import { MAX_ITEMS, MAX_QTY, orderCount } from '@/core/menu/order';
import type { PayMethod } from '@/core/menu/receipt';
import type { MenuData, Product } from '@/core/menu/types';
import { money as formatMoney } from '@/shared/money';
import { CategoryCarousel } from './CategoryCarousel';
import { ComboCarousel } from './ComboCarousel';
import type { OrderSummary } from './menuSheet';

/**
 * The three sheets as real HTML laid exactly over the 3D paper once the camera has arrived:
 * native scroll, native search, sharp text. Menu (pick), Cart (review and edit), Pay (method).
 */
type Change = (id: string, delta: number) => void;

const norm = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function Stepper({ value, canLess, canMore, onLess, onMore, lessLabel, moreLabel }: { value: number; canLess: boolean; canMore: boolean; onLess: () => void; onMore: (el: HTMLElement) => void; lessLabel: string; moreLabel: string }) {
  return (
    <div class="qty">
      <button type="button" aria-label={lessLabel} disabled={!canLess} onClick={onLess}>
        −
      </button>
      <span>{value}</span>
      <button type="button" aria-label={moreLabel} disabled={!canMore} onClick={(e) => onMore(e.currentTarget)}>
        +
      </button>
    </div>
  );
}

function Qty({ p, qty, full, onChange, onPlus }: { p: Product; qty: number; full: boolean; onChange: Change; onPlus?: (el: HTMLElement) => void }) {
  return (
    <Stepper
      value={qty}
      canLess={qty > 0}
      canMore={p.available && qty < MAX_QTY && !full}
      lessLabel={S.stage.menu.less}
      moreLabel={S.stage.menu.more}
      onLess={() => onChange(p.id, -1)}
      onMore={(el) => {
        onChange(p.id, 1);
        onPlus?.(el);
      }}
    />
  );
}

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);
const PencilIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" />
  </svg>
);
const ChevronIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
const MethodIcon = ({ id }: { id: PayMethod }) => (
  <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {id === 'qr' && <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2M14 18h2v2M18 18h2v2" />}
    {id === 'card' && <path d="M3 6.5h18v11H3zM3 10.5h18M6.5 14.5h3" />}
    {id === 'cash' && <path d="M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.5 10v.01M17.5 14v.01" />}
  </svg>
);

/** The menu: title, search, small category carousel, and one long list that scrolls. */
export function MenuPanel({ summary, canOrder, onChange, onFly }: { summary: OrderSummary; canOrder: boolean; onChange: Change; onFly: (id: string, el: HTMLElement) => void }) {
  const { menu, order } = summary;
  const full = orderCount(order) >= MAX_ITEMS;
  const query = useSignal('');
  const active = useSignal('');
  const list = useRef<HTMLDivElement>(null);
  const jumping = useRef(0);
  const go = (id: string): void => {
    const el = list.current?.querySelector<HTMLElement>(`[data-cat="${id}"]`);
    if (!el || !list.current) return;
    active.value = id;
    jumping.current = performance.now() + 800; // the list passes other sections on its way: ignore them
    list.current.scrollTo({ top: el.offsetTop, behavior: 'smooth' });
  };
  if (!menu) return null;
  const q = norm(query.value.trim());
  const groups = menu.categories
    .map((c) => ({ c, items: menu.products.filter((p) => p.categoryId === c.id && (!q || norm(`${p.name} ${p.description}`).includes(q))) }))
    .filter((g) => g.items.length > 0);
  const current = groups.find((g) => g.c.id === active.value) ?? groups[0];

  const onScroll = (): void => {
    const box = list.current;
    if (!box || performance.now() < jumping.current) return;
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
      </header>
      <label class="mp__search">
        <SearchIcon />
        <input
          type="search"
          placeholder={S.stage.menu.search}
          value={query.value}
          onInput={(e) => {
            query.value = e.currentTarget.value;
            list.current?.scrollTo({ top: 0 });
          }}
        />
      </label>
      <CategoryCarousel compact items={carouselItems(menu, groups.map((g) => g.c.id))} countLabel={S.stage.menu.unit} active={current?.c.id} onSelect={go} />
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
                    <strong>{p.available ? formatMoney(p.price, menu.currency) : S.stage.menu.soldOut}</strong>
                    {canOrder && <Qty p={p} qty={qty} full={full} onChange={onChange} onPlus={(el) => onFly(p.id, el)} />}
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

function carouselItems(menu: MenuData, only?: string[]) {
  return menu.categories
    .filter((c) => !only || only.includes(c.id))
    .map((c) => {
      const items = menu.products.filter((p) => p.categoryId === c.id);
      return { id: c.id, name: c.name, count: items.length, img: productImage(items[0]?.image ?? '') };
    })
    .filter((c) => c.count > 0);
}

/** What the cart panel can do; the stage owns the state. */
export interface CartCtl {
  customs: Customs;
  /** Note for the whole order. */
  note: string;
  /** Product being edited, or null for the list. */
  editing: string | null;
  change: Change;
  edit: (id: string | null) => void;
  extra: (id: string, name: string, delta: number) => void;
  /** Takes a layer of a built drink out ("sin") or puts it back ("con"). */
  layer: (id: string, name: string) => void;
  productNote: (id: string, text: string) => void;
  orderNote: (text: string) => void;
  /** "Look for more products": back to the menu. */
  more: () => void;
}

/** The order product by product, each with its extras and note (shared by the cart and the pay sheets). */
function Summary({ summary, customs, note }: { summary: OrderSummary; customs: Customs; note?: string }) {
  const { menu, order } = summary;
  if (!menu) return null;
  const money = (c: number): string => formatMoney(c, menu.currency);
  const lines = menu.products.filter((p) => order.has(p.id) && p.available);
  return (
    <div class="sum">
      <ul class="sum__lines">
        {lines.map((p) => {
          const qty = order.get(p.id) ?? 0;
          const custom = customOf(customs, p.id);
          return (
            <li key={p.id}>
              <span class="sum__main">
                <span>
                  {qty} × {p.name}
                </span>
                <b>{money(p.price * qty)}</b>
              </span>
              {extraLines(p, custom).map((e) => (
                <span class="sum__sub" key={e.name}>
                  <span>
                    + {e.name} × {e.qty}
                  </span>
                  <b>{e.total > 0 ? money(e.total) : S.stage.edit.free}</b>
                </span>
              ))}
              {withoutLines(p, custom).map((n) => (
                <span class="sum__sub" key={`no-${n}`}>
                  <span>
                    {S.stage.edit.without} {n.toLowerCase()}
                  </span>
                </span>
              ))}
              {custom.note.trim() && <em class="sum__note">{custom.note.trim()}</em>}
            </li>
          );
        })}
      </ul>
      {note?.trim() && (
        <p class="sum__order-note">
          <strong>{S.stage.pay.notes}:</strong> {note.trim()}
        </p>
      )}
    </div>
  );
}

function Notes({ label, hint, value, onInput }: { label: string; hint: string; value: string; onInput: (text: string) => void }) {
  return (
    <label class="box notes">
      <span class="box__title">{label}</span>
      <textarea rows={3} maxLength={appConfig.orderLimits.maxNoteChars} placeholder={hint} value={value} onInput={(e) => onInput(e.currentTarget.value)} />
    </label>
  );
}

function Box({ title, children }: { title: string; children: ComponentChildren }) {
  return (
    <section class="box">
      <h3 class="box__title">{title}</h3>
      {children}
    </section>
  );
}

/** "Carrito": a list of what you picked with an Edit button each; Edit turns the whole sheet into that product. */
export function CartPanel({ summary, ctl }: { summary: OrderSummary; ctl: CartCtl }) {
  const { menu, order } = summary;
  if (!menu) return null;
  const money = (c: number): string => formatMoney(c, menu.currency);
  const editing = ctl.editing ? menu.products.find((p) => p.id === ctl.editing && order.has(p.id)) : undefined;
  if (editing) return <EditView p={editing} summary={summary} ctl={ctl} />;
  const lines = menu.products.filter((p) => order.has(p.id));
  return (
    <section class="pn ct" aria-label={S.stage.cart.title}>
      <header class="ct__head">
        <h2 class="pn__title">{S.stage.cart.title}</h2>
      </header>
      <div class="ct__body">
        {lines.length === 0 ? (
          <p class="pn__empty">{S.stage.cart.empty}</p>
        ) : (
          <ul class="ct__lines">
            {lines.map((p) => {
              const qty = order.get(p.id) ?? 0;
              const custom = customOf(ctl.customs, p.id);
              const extras = extraLines(p, custom);
              return (
                <li key={p.id} class="ct__line">
                  <div class="ct__name">
                    <b>{p.name}</b>
                    {(extras.length > 0 || withoutLines(p, custom).length > 0) && (
                      <span>{[...withoutLines(p, custom).map((n) => `${S.stage.edit.without} ${n.toLowerCase()}`), ...extras.map((e) => `${e.name} × ${e.qty}`)].join(', ')}</span>
                    )}
                  </div>
                  <strong class="ct__price">{p.available ? money(lineTotal(p, qty, custom)) : S.stage.menu.soldOut}</strong>
                  <div class="ct__tools">
                    <Qty p={p} qty={qty} full={orderCount(order) >= MAX_ITEMS} onChange={ctl.change} />
                    <button type="button" class="pill" onClick={() => ctl.edit(p.id)}>
                      <PencilIcon />
                      {S.stage.cart.edit}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div class="ct__more">
          <p>{S.stage.cart.interested}</p>
          <ComboCarousel
            items={suggestCombos(menu, order, comboPairs, comboLimit).map((p) => ({ id: p.id, name: p.name, price: money(p.price), img: productImage(p.image), addLabel: `${S.stage.cart.addCombo} ${p.name}` }))}
            onAdd={(id) => ctl.change(id, 1)}
          />
          <button type="button" class="pill pill--line" onClick={ctl.more}>
            <SearchIcon />
            {S.stage.cart.searchMore}
          </button>
        </div>
        {lines.length > 0 && (
          <>
            <Notes label={S.stage.cart.notes} hint={S.stage.cart.notesHint} value={ctl.note} onInput={ctl.orderNote} />
            <Box title={S.stage.cart.summary}>
              <Summary summary={summary} customs={ctl.customs} />
              <p class="sum__total">
                <span>{S.stage.cart.subtotal}</span>
                <strong>{money(cartTotal(menu, order, ctl.customs))}</strong>
              </p>
            </Box>
          </>
        )}
      </div>
    </section>
  );
}

/** Editing one product: its photo is the one standing on the card above, so the sheet itself shows only the options. */
function EditView({ p, summary, ctl }: { p: Product; summary: OrderSummary; ctl: CartCtl }) {
  const menu = summary.menu;
  if (!menu) return null;
  const qty = summary.order.get(p.id) ?? 0;
  const custom = customOf(ctl.customs, p.id);
  const money = (c: number): string => formatMoney(c, menu.currency);
  return (
    <section class="pn ed" aria-label={p.name}>
      <button type="button" class="ed__back" onClick={() => ctl.edit(null)}>
        <ChevronIcon />
        {S.stage.edit.back}
      </button>
      <div class="ed__body">
        <header class="ed__head">
          <h2 class="ed__name">{p.name}</h2>
          <strong>{money(p.price)}</strong>
        </header>
        <p class="ed__desc">{p.description}</p>
        {p.ingredients.length > 0 && (
          <>
            <h3 class="ed__sub">{S.stage.edit.ingredients}</h3>
            <ul class="ed__ing">
              {p.ingredients.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </>
        )}
        {p.build && (
          <>
            <h3 class="ed__sub">{S.stage.edit.options}</h3>
            <ul class="ed__extras">
              {p.build.layers.map((l) => {
                const out = custom.without.includes(l.name);
                return (
                  <li key={l.name}>
                    <span class="ed__extra-name">
                      <b>{l.name}</b>
                    </span>
                    <div class="seg" role="group" aria-label={l.name}>
                      <button type="button" aria-pressed={!out} onClick={() => out && ctl.layer(p.id, l.name)}>
                        {S.stage.edit.with}
                      </button>
                      <button type="button" aria-pressed={out} onClick={() => !out && ctl.layer(p.id, l.name)}>
                        {S.stage.edit.without}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <h3 class="ed__sub">{S.stage.edit.extras}</h3>
        {p.extras.length === 0 ? (
          <p class="ed__none">{S.stage.edit.noExtras}</p>
        ) : (
          <ul class="ed__extras">
            {p.extras.map((e) => {
              const n = custom.extras[e.name] ?? 0;
              return (
                <li key={e.name}>
                  <span class="ed__extra-name">
                    <b>{e.name}</b>
                    <small>{e.price > 0 ? `+ ${money(e.price)}` : S.stage.edit.free}</small>
                  </span>
                  <Stepper value={n} canLess={n > 0} canMore={n < MAX_EXTRA} lessLabel={S.stage.menu.less} moreLabel={S.stage.menu.more} onLess={() => ctl.extra(p.id, e.name, -1)} onMore={() => ctl.extra(p.id, e.name, 1)} />
                </li>
              );
            })}
          </ul>
        )}
        <Notes label={S.stage.edit.note} hint={S.stage.edit.noteHint} value={custom.note} onInput={(t) => ctl.productNote(p.id, t)} />
        <p class="sum__total">
          <span>{S.stage.edit.lineTotal}</span>
          <strong>{money(lineTotal(p, qty, custom))}</strong>
        </p>
      </div>
    </section>
  );
}

/** "Ir a pagar": the summary and how you will pay. The Pay button lives in the bottom bar. */
export function PayPanel({ summary, customs, note, method, onMethod }: { summary: OrderSummary; customs: Customs; note: string; method: PayMethod | null; onMethod: (m: PayMethod) => void }) {
  const { menu, order } = summary;
  if (!menu) return null;
  const money = (c: number): string => formatMoney(c, menu.currency);
  const methods: PayMethod[] = ['qr', 'cash', 'card'];
  return (
    <section class="pn py" aria-label={S.stage.pay.title}>
      <header class="ct__head">
        <h2 class="pn__title">{S.stage.pay.title}</h2>
      </header>
      <div class="ct__body">
        <Box title={S.stage.pay.summary}>
          <Summary summary={summary} customs={customs} note={note} />
          <p class="sum__total">
            <span>{S.stage.pay.total}</span>
            <strong>{money(cartTotal(menu, order, customs))}</strong>
          </p>
        </Box>
        <Box title={S.stage.pay.method}>
          <div class="py__methods" role="group" aria-label={S.stage.pay.pickMethod}>
            {methods.map((m) => (
              <button key={m} type="button" class="py__method" aria-pressed={method === m} onClick={() => onMethod(m)}>
                <MethodIcon id={m} />
                {S.stage.pay.methods[m]}
              </button>
            ))}
          </div>
          {method ? (
            <div class="py__detail">
              {method === 'qr' &&
                (assets.payment.qr ? <img class="py__qr" src={assets.payment.qr} alt={S.stage.pay.methods.qr} /> : <p class="py__qr py__qr--missing">{S.stage.pay.qrMissing}</p>)}
              <p>{S.stage.pay.methodHint[method]}</p>
            </div>
          ) : (
            <p class="py__detail py__detail--hint">{S.stage.pay.pickMethod}</p>
          )}
        </Box>
      </div>
    </section>
  );
}
