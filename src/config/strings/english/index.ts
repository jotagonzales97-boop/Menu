/*
 * English over the Spanish words, in place: whoever holds a piece of them sees the new words. Loaded only for who reads
 * in English, before the page is drawn. What has no English here stays in Spanish.
 */
import { eats } from '../eats';
import { exploreText } from '../explore';
import { facts } from '../facts';
import { guideText } from '../guide';
import { housesText } from '../houses';
import { lodgingText } from '../lodging';
import { shopText } from '../shop';
import { site } from '../site';
import { eatsEn, factsEn, kitchenEn, placesEn } from './city';
import { exploreEn } from './explore';
import { housesEn, lodgingEn } from './houses';
import { shopEn } from './shop';
import { siteEn } from './site';

type Node = Record<string, unknown>;

function over(target: object, words: object): void {
  const into = target as Node;
  for (const [key, value] of Object.entries(words)) {
    const held = into[key];
    if (value && typeof value === 'object' && held && typeof held === 'object') over(held, value);
    else into[key] = value;
  }
}

export function apply(): void {
  over(site, siteEn);
  over(shopText, shopEn);
  over(exploreText, exploreEn);
  over(housesText, housesEn);
  over(lodgingText, lodgingEn);
  over(guideText, kitchenEn);
  over(facts, factsEn);
  for (const eat of eats) over(eat, eatsEn[eat.id] ?? {});
  for (const place of [...guideText.alma.places, ...guideText.alma.trips]) over(place, placesEn[place.photo] ?? {});
  document.documentElement.lang = 'en';
}
