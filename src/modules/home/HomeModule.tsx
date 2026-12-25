import { useState } from 'preact/hooks';
import { home, type SectionId } from '@/config/home';
import { site as T } from '@/config/strings/site';
import { Footer, Header, usePageTitle } from '@/shared/brand/Chrome';
import { JoinBand } from '@/shared/listings/JoinBand';
import { Day } from './Day';
import { Doors } from './Doors';
import { Hero } from './Hero';
import { Houses, Inn } from './House';
import { Intro } from './intro/Intro';
import { Merch } from './Merch';
import { Now } from './Now';
import { Runner } from './Runner';
import './home.css';

const parts: Record<SectionId, () => preact.JSX.Element> = { now: Now, doors: Doors, day: Day, inn: Inn, houses: Houses, merch: Merch, partners: JoinBand };

/**
 * Home page of the brand, told as a day in the city: the morning on the first screen, a walk that follows the
 * mascot's prints until night, the house where she sleeps, and the next day the reasons to stay. Which parts show,
 * and in what order, is in config/home.ts.
 */
export function HomeModule() {
  usePageTitle(T.title);
  const [entered, setEntered] = useState(false);

  return (
    <div class="hm">
      <Intro onDone={() => setEntered(true)} />
      <Runner entered={entered} />
      <Header plain />
      <main>
        <Hero entered={entered} />
        {home.sections.map((id) => {
          const Part = parts[id];
          return <Part key={id} />;
        })}
      </main>
      <Footer />
    </div>
  );
}
