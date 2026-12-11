import type { MenuData, NotebookPage } from './types';

/**
 * Flattens the menu into notebook pages, category by category.
 * Pure and cheap: computed on the device, no server involved.
 */
export function buildPages(menu: MenuData): NotebookPage[] {
  const pages: NotebookPage[] = [];
  for (const category of menu.categories) {
    const items = menu.products.filter((p) => p.categoryId === category.id);
    items.forEach((product, i) => {
      pages.push({ product, category, startsCategory: i === 0 });
    });
  }
  return pages;
}

/** Index of the first page of each category (for the category tabs). */
export function categoryStarts(pages: NotebookPage[]): Map<string, number> {
  const starts = new Map<string, number>();
  pages.forEach((page, index) => {
    if (page.startsCategory) starts.set(page.category.id, index);
  });
  return starts;
}
