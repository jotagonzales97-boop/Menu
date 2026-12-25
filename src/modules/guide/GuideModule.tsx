import { Cronicas } from './Cronicas';
import { Carta, Cocina } from './pages';
import './guide.css';

const sections = { cocina: Cocina, cronicas: Cronicas, carta: Carta };

/** The city guide: pages of their own behind the doors of the home page (the first door, El Alma, is "what to do", in modules/explore). */
export function GuideModule() {
  const id = location.pathname.split('/')[2] as keyof typeof sections;
  const Section = sections[id] ?? Cocina;
  return <Section key={id} />;
}
