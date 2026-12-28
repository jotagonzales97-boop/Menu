import { useState } from 'preact/hooks';
import { exploreText } from '@/config/strings/explore';
import { listingsText } from '@/config/strings/listings';
import { LIMITS } from '@/core/listings/parse';
import { CATEGORIES, type Category, type Host } from '@/core/listings/types';
import { Title } from '@/shared/brand/Chrome';
import { draft } from './draft';
import { Choice } from './Fields';
import './register.css';

const T = listingsText.register;
const kinds = CATEGORIES.map((c) => [c, exploreText.categories[c]] as const);

/** The door for a business: who is new registers it (its own account, as a business), who was here comes back with their phone. */
export function Register({ host, server, onIn }: { host: Host; server: boolean; onIn: () => void }) {
  const [fresh, setFresh] = useState(true);
  const [who, setWho] = useState({ business: draft.value.name, name: '', phone: '', email: '', password: '' });
  const [category, setCategory] = useState<Category>(draft.value.category);
  const [wrong, setWrong] = useState(false);
  const put = (key: keyof typeof who) => (e: { currentTarget: HTMLInputElement }) => {
    const value = e.currentTarget.value;
    setWho((w) => ({ ...w, [key]: value }));
  };
  const enter = async (e: Event) => {
    e.preventDefault();
    const business = fresh ? who.business.trim() : '';
    const ok = (!fresh || business) && (who.name.trim() || !fresh) && who.phone.replace(/\D/g, '').length >= 8 && (!server || (who.email.includes('@') && who.password.length >= 8));
    const known = host.account();
    if (ok && (await host.enter({ ...who, name: who.name.trim() || known?.name || who.phone, business }))) {
      draft.value = { name: business || host.account()?.business || '', category };
      onIn();
    } else setWrong(true);
  };
  const field = (key: keyof typeof who) => ({ value: who[key], onInput: put(key) });
  return (
    <form class="rg hm-wrap" noValidate onSubmit={enter}>
      <h1 class="hm-title">
        <Title a={T.title} b={T.accent} />
      </h1>
      <p>{T.text}</p>
      <div class="rg-which" role="group">
        {[true, false].map((is) => (
          <button key={String(is)} type="button" class="notch" aria-pressed={fresh === is} onClick={() => (setFresh(is), setWrong(false))}>
            {is ? T.fresh : T.back}
          </button>
        ))}
      </div>
      {fresh && (
        <>
          <label>
            {T.business}
            <input type="text" autocomplete="organization" maxLength={LIMITS.name} {...field('business')} />
          </label>
          <Choice label={T.kind} options={kinds} value={category} onPick={setCategory} />
          <label>
            {T.name}
            <input type="text" autocomplete="name" maxLength={LIMITS.person} {...field('name')} />
          </label>
        </>
      )}
      <label>
        {T.phone}
        <input type="tel" autocomplete="tel" maxLength={20} {...field('phone')} />
      </label>
      {server && (
        <>
          <label>
            {T.email}
            <input type="email" autocomplete="email" {...field('email')} />
          </label>
          <label>
            {T.password}
            <input type="password" autocomplete={fresh ? 'new-password' : 'current-password'} {...field('password')} />
          </label>
        </>
      )}
      {wrong && (
        <p class="rg-wrong" role="alert">
          {T.wrong}
        </p>
      )}
      <button type="submit" class="hm-btn hm-btn--brand">
        {fresh ? T.create : T.enter}
      </button>
      {!server && <small>{T.device}</small>}
    </form>
  );
}
