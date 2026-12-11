import { useEffect } from 'preact/hooks';
import { useSignal } from '@preact/signals';
import { Notebook } from './Notebook';
import { Scene } from './Scene';
import { menu, refreshMenuOnce } from './state';
import './menu.css';

/** Digital menu: table scene -> tap the notebook -> full-screen swipeable pages. */
export function MenuModule() {
  const from = useSignal<DOMRect | null>(null);

  useEffect(refreshMenuOnce, []);

  return (
    <>
      <Scene onOpen={(rect) => (from.value = rect)} />
      {from.value && <Notebook menu={menu.value} from={from.value} onClose={() => (from.value = null)} />}
    </>
  );
}
