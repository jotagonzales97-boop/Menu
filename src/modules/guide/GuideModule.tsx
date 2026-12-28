import { Cronicas } from '@/shared/guide/Cronicas';
import { Cocina } from '@/shared/guide/pages';
import { GoSheet } from '@/shared/listings/Way';

// The letter waits for the owners: to bring it back, take off both comments (and the one in config/home.ts `extras`).
// import { Carta } from '@/shared/guide/pages';
const sections = { cocina: Cocina, cronicas: Cronicas /* , carta: Carta */ };

/** The pages of the guide by their own address: the same that open inside the app on the home page. */
export function GuideModule() {
  const id = location.pathname.split('/')[2] as keyof typeof sections;
  const Section = sections[id] ?? Cocina;
  return (
    <>
      <Section key={id} />
      <GoSheet />
    </>
  );
}
