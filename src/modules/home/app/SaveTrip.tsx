import { useState } from 'preact/hooks';
import { exploreText as T } from '@/config/strings/explore';
import { assets } from '@/config/assets';
import { Mark, Title } from '@/shared/brand/Chrome';
import { LangSwitch } from '@/shared/brand/LangSwitch';
import { Sheet } from '@/shared/listings/Card';
import { setTraveller, traveller } from '@/shared/listings/route';

const t = T.save;

/** Signing in, in the app: a name (and e-mail) to keep the trip under, in either language. In test mode it stays on the device. */
export function SaveTrip({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState(traveller.value?.name ?? '');
  const [email, setEmail] = useState(traveller.value?.email ?? '');
  const [missing, setMissing] = useState(false);
  const later = () => {
    if (!traveller.value) setTraveller({ name: '', email: '' });
    onClose();
  };
  return (
    <Sheet label={`${t.title} ${t.accent}`} onClose={later} cls="sv">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return setMissing(true);
          setTraveller({ name: name.trim(), email: email.trim() });
          onClose();
        }}
      >
        <LangSwitch />
        <Mark src={assets.site.logo} cls="hm-mark--logo" />
        <h2 class="hm-title">
          <Title a={t.title} b={t.accent} />
        </h2>
        <p>{t.text}</p>
        <label>
          {t.name}
          <input type="text" autocomplete="name" maxLength={60} value={name} onInput={(e) => setName(e.currentTarget.value)} />
        </label>
        <label>
          {t.email}
          <input type="email" autocomplete="email" maxLength={90} value={email} onInput={(e) => setEmail(e.currentTarget.value)} />
        </label>
        {missing && !name.trim() && (
          <p class="sv-missing" role="alert">
            {t.missing}
          </p>
        )}
        <button type="submit" class="hm-btn hm-btn--brand">
          {t.save}
        </button>
        <button type="button" class="sv-later" onClick={later}>
          {t.later}
        </button>
        {traveller.value?.name && (
          <button type="button" class="sv-later" onClick={() => (setTraveller({ name: '', email: '' }), onClose())}>
            {t.out}
          </button>
        )}
        <small>{t.note}</small>
      </form>
    </Sheet>
  );
}
