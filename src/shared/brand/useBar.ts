import { useEffect } from 'preact/hooks';
import { theme } from '@/config/theme/tokens';

/** The browser paints its own bar with the page's colour: black while a page of the city is open, not the menu's cream. */
export function useBar(): void {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const before = meta?.content;
    meta?.setAttribute('content', theme.color.brandBlack);
    document.documentElement.classList.add('is-dark');
    return () => {
      if (before) meta?.setAttribute('content', before);
      document.documentElement.classList.remove('is-dark');
    };
  }, []);
}
