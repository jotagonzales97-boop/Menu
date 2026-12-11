import { assets } from '@/config/assets';
import { S } from '@/config/strings';
import { formatMoney } from '@/core/money';
import type { NotebookPage } from '@/core/menu/types';

/** One notebook page: product image on top, content below. */
export function ProductPage({ page, currency }: { page: NotebookPage; currency: string }) {
  const { product } = page;
  return (
    <article class="page">
      <img
        class="page__image"
        src={product.image || assets.product.placeholder}
        alt={product.name}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
      <div class="page__body">
        <h2 class="page__title">{product.name}</h2>
        <p class="page__text">{product.description}</p>
        <div class="page__meta">
          <strong class="page__price">{formatMoney(product.price, currency)}</strong>
          {!product.available && <span class="page__badge">{S.menu.unavailable}</span>}
        </div>
      </div>
    </article>
  );
}
