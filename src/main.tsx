import { render } from 'preact';
import { App } from '@/app/App';
import { appConfig } from '@/config/app';
import { siteLang } from '@/config/language';
import '@/shared/styles/base.css';

const draw = () => render(<App />, document.getElementById('root')!);
// the other language arrives before anything is drawn; if it cannot, the page is read in Spanish
if (siteLang() === 'en') void import('@/config/strings/english').then((m) => m.apply()).finally(draw);
else draw();

addEventListener('load', () => setTimeout(() => void import('@/app/offline').then((m) => m.keepSeen(), () => undefined), appConfig.offlineMs));
