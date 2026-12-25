import { render } from 'preact';
import { App } from '@/app/App';
import { appConfig } from '@/config/app';
import '@/shared/styles/base.css';

render(<App />, document.getElementById('root')!);

addEventListener('load', () => setTimeout(() => void import('@/app/offline').then((m) => m.keepSeen(), () => undefined), appConfig.offlineMs));
