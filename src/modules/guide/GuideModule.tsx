import { Alma } from './Alma';
import { Cronicas } from './Cronicas';
import { Carta, Cocina } from './pages';
import './guide.css';

const sections = { alma: Alma, cocina: Cocina, cronicas: Cronicas, carta: Carta };

/** The city guide: four pages of their own, one behind each door of the home page. */
export function GuideModule() {
  const id = location.pathname.split('/')[2] as keyof typeof sections;
  const Section = sections[id] ?? Alma;
  return <Section key={id} />;
}
