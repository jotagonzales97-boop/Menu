/**
 * Holds the page where it is while something covers it; returns how to let it go. Fixing the body is what also
 * works on phones, where hiding the overflow lets the finger still move the page behind.
 */
export function lockPage(): () => void {
  const y = scrollY;
  const { style } = document.body;
  style.position = 'fixed';
  style.top = `${-y}px`;
  style.width = '100%';
  return () => {
    style.position = '';
    style.top = '';
    style.width = '';
    scrollTo(0, y);
  };
}
