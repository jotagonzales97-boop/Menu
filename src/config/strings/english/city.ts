/** English for what is in the city, by the same keys: practical facts, places to eat, places to see, the kitchen. */
import type { Eat } from '../eats';
import type { Facts } from '../facts';
import type { guideText } from '../guide';
import type { Words } from './words';

const outdoors = 'Clothes in layers and sunscreen. From November to April, something for the rain.';

export const factsEn: Record<string, Facts> = {
  libertad: { hours: 'Mon to Fri 8:30 to 16:30, Sat and Sun 9:00 to 13:00', price: 'Bs 10 to 20, foreigners Bs 15 to 30', way: 'On Plaza 25 de Mayo', tip: 'Go into the courtyard too: it is one of the prettiest in the country.' },
  glorieta: { hours: 'Tue to Sat 9:00 to 17:00, Sun until 16:00. Closed Monday', price: 'From Bs 10, foreigners from Bs 20', way: 'Outside town. A minibus leaves from the Mercado Central', tip: 'Take the guided visit: you will not hear the story of the princes anywhere else.' },
  cretacico: { hours: 'Tue to Sun, 9:00 to 17:00. Closed Monday', price: 'Bs 20, foreigners from Bs 30', way: 'By taxi. Agree the fare before getting in', tip: 'From here you can see the wall of footprints of Cal Orcko: do both together.' },
  bolivar: { way: 'In the centre, on foot', tip: 'Come back at night: the dancing fountains light up and hardly anyone says so.' },
  plaza: { way: 'It is the centre of everything', tip: 'From 3 pm it fills with families. Sunday is the best day: sit on the Cathedral steps and watch the city go by.' },
  recoleta: { way: 'On the hill, south of the centre', tip: 'Before leaving look for the alley of the cats, a narrow lane between colonial walls.' },
  orcko: { way: 'By taxi. Agree the fare before getting in' },
  neri: { hours: 'Mon to Sat, 14:30 to 17:30. Closed Sunday', price: 'From Bs 15', way: 'In the centre, on foot', tip: 'Arrive before 4 pm: the golden light on the roofs is the best photo of Sucre.' },
  cementerio: { hours: 'Every day, 8:00 to 17:30', tip: 'On 2 November it fills with flowers, music and food. It is something else.' },
  eiffel: { way: 'Inside Parque Bolívar', tip: 'Stay for the dancing fountains, with lights.' },
  santaclara: { hours: 'Mon to Fri 14:00 to 18:00, Sat until 17:30. Closed Sunday', way: 'In the centre, on foot' },
  catedral: { way: 'On Plaza 25 de Mayo' },
  socapampa: { lasts: 'All day', way: 'Around Sucre', bring: outdoors },
  maragua: { lasts: 'All day', way: 'Between 70 and 90 km, depending on the route', effort: 'Moderate', bring: outdoors },
  cascadas: { way: 'Around Sucre', bring: outdoors },
  rupestres: { lasts: 'All day, depending on the programme', way: 'In rural communities of Chuquisaca', bring: outdoors },
  market: { hours: 'Every Sunday, early', way: 'In Tarabuco, 65 km from Sucre', bring: 'Cash' },
  carnival: { bring: 'Clothes that can get wet', tip: 'Nobody escapes the water, and you should not want to.' },
  pujllay: { way: 'In Tarabuco, 65 km away. Shared vans and tours go there', tip: 'Leave early: the festival starts strong in the morning.' },
  holyweek: { tip: 'Try the chilli table: stuffed potatoes, squash locro and huminta.' },
  saints: { way: 'At the General Cemetery', tip: 'The dish of the day is mondongo, with tantawawas, bread shaped like people.' },
  guadalupe: { way: 'Through the streets of the centre', tip: 'If you can choose the month of your trip, choose September.' },
};

type EatWords = Partial<Pick<Eat, 'kind' | 'text' | 'price' | 'menu' | 'hours' | 'tip'>>;
const person = (range: string) => `Bs ${range} per person`;

export const eatsEn: Record<string, EatWords> = {
  mercado: { kind: 'Market', text: 'This is where the city eats. Fresh juices downstairs, chorizo in the courtyard and lunches upstairs.', price: 'From Bs 5', menu: [['Juices and shakes', 'Bs 5 to 20'], ['Chorizo sandwich', 'up to Bs 15']], hours: 'Mon to Fri 6:00 to 20:00, Sat until 18:00, Sun until 13:30', tip: 'Carry cash and coins. Lunches come out between 11 and 2.' },
  lunares: { kind: 'Chorizo', text: 'The most talked-about Chuquisaca chorizo in town, in bread or on a plate, with salad and llajua.', price: 'From Bs 12', menu: [['Sandwich, 1 chorizo', 'Bs 12'], ['Sandwich, 2 chorizos', 'Bs 18'], ['Plate, 2 medium', 'Bs 25'], ['Plate, 2 large', 'Bs 30'], ['Plate, 3 medium', 'Bs 40']], hours: 'Every day, 9:00 to 18:00', tip: 'They also have a stall at the Mercado Central, always full.' },
  patio: { kind: 'Salteñas', text: 'Juicy salteñas in a colonial courtyard full of flowers. The classic mid-morning stop.', price: 'From Bs 9', menu: [['Salteña', 'Bs 9']], hours: 'Every day, 8:00 to 14:00', tip: 'Go before 12: when they run out, they run out.' },
  parati: { kind: 'Chocolate', text: "Sucre's best-known chocolate shop: bonbons, bars and hot chocolate. The gift everyone takes home.", menu: [['Bonbons and bars', ''], ['Hot chocolate', '']], hours: 'Mon to Sat, 9:00 to 20:00. Closed Sunday' },
  capital: { kind: 'Café', text: 'A classic one block from the square for a long afternoon snack: sandwiches, juices, desserts and coffee.', price: person('40 to 60'), hours: 'Mon to Sat, 10:00 to 21:00. Closed Sunday' },
  natty: { kind: 'Chorizo and mondongo', text: 'Chorizo with mote and mondongo, as families eat it. Big portions, come hungry.', price: person('40 to 60'), hours: 'Every day, 9:00 to 16:00' },
  huerto: { kind: 'Traditional food', text: 'A long lunch under the trees, with the dishes of always served big. Where families go to celebrate.', price: person('80 to 100'), hours: 'Tue to Sun, 11:30 to 15:00. Closed Monday' },
  miguel: { kind: 'Café with a view', text: 'A café up high, next to the church of San Miguel, with the roofs and white towers in front of you.', price: 'From Bs 18', menu: [['Coffee', 'Bs 18 to 25']], hours: 'Mon to Sat 8:30 to 20:00, Sun 9:00 to 19:00', tip: 'The last hour of sun is the best.' },
  flores: { kind: 'Salteñas', text: 'Small and local, with salteñas at a good price. Also without meat.', price: 'From Bs 6', menu: [['Salteña', 'Bs 6 to 7'], ['Vegetarian salteña', 'ask']], hours: 'Every day from 8:30 until 12:45 (Sun 15:00)' },
  irma: { kind: 'Spicy stews', text: 'Home food with real chilli: Chuquisaca picante the way grandmothers made it.', price: person('40 to 60'), hours: 'Mon to Sat, 9:30 to 14:00. Closed Sunday' },
  taverne: { kind: 'French cooking', text: 'The restaurant of the Alliance Française, quiet and a step from the square. Set menu at midday.', price: 'From Bs 45', menu: [['Set menu of the day', 'Bs 45 to 54']], hours: 'Mon to Sat 11:30 to 22:30, Sun from 16:30' },
  nativa: { kind: 'Fine dining', text: 'A dinner of several courses with Bolivian produce. For a special night, book ahead.', price: 'Over Bs 200 per person', hours: 'Mon to Sat, 18:00 to 21:00. Closed Sunday' },
  typica: { kind: 'Speciality coffee', text: 'Well-made Bolivian coffee and breakfast at any hour, in a house you want to stay in.', price: 'From Bs 20', menu: [['Coffee', 'Bs 20 to 35'], ['American breakfast', 'Bs 45']], hours: 'Every day, 7:30 to 22:00' },
  tierra: { kind: 'Vegetarian and seafood', text: 'Dinner without red meat, careful and tasty, in a small place in the centre.', price: person('60 to 140'), hours: 'Mon to Sat, 18:30 to 21:30. Closed Sunday' },
  desayuno: { kind: 'Market breakfast', text: 'Thick, warm cooked maize with a freshly fried buñuelo. The breakfast of early risers.', hours: 'Early, at the market stalls' },
  solar: { kind: 'Bolivian cooking', text: 'Bolivian recipes brought up to date, in a four-course menu that tours the country.', price: 'From Bs 80', menu: [['4-course menu', 'Bs 80']], hours: 'Mon to Sat, 12:00 to 15:00 and 18:00 to 23:00. Closed Sunday' },
  abuelos: { kind: 'Salteñas', text: 'Another salteña that locals defend as the best. Try it and take sides.', price: 'From Bs 9', hours: 'Every day, 7:00 to 13:00' },
  joyride: { kind: 'Bar and restaurant', text: "The travellers' meeting point: pique macho to share, beer and atmosphere until late.", price: person('40 to 140'), hours: 'From 7:00 until the small hours' },
  germen: { kind: 'Vegetarian', text: 'Home-made vegetarian set lunch, cheap.', price: 'From Bs 20', menu: [['Lunch of the day', 'Bs 20']], hours: 'Mon to Fri, 12:00 to 15:00. Closed weekends' },
  bike: { kind: 'Speciality coffee', text: 'Good coffee and big breakfasts, with tables to write or plan your day.', price: 'From Bs 10', menu: [['Coffee', 'Bs 10 to 25'], ['Brunch', 'Bs 60']], hours: 'Mon to Sat 7:30 to 22:00, Sun 8:30 to 21:00' },
  bienmesabe: { kind: 'Arepas', text: 'Stuffed arepas for a change from the usual, good for dinner too.', price: person('40 to 60'), hours: 'Mon to Sat, 11:00 to 15:00 and 16:00 to 22:00. Closed Sunday' },
  taboada: { kind: 'Chocolate', text: "The city's other great chocolate maker. Buy at both and decide.", hours: 'From 8:00' },
};

/** Places and trips by the key of their photo. Their names stay: they are what they are called, and what was kept goes by them. */
export const placesEn: Record<string, { kind: string; text: string }> = {
  libertad: { kind: 'Museum', text: "Bolivia's declaration of independence was signed here. A friendly museum with a deep history and one of the finest colonial courtyards in South America." },
  recoleta: { kind: 'Viewpoint', text: 'The best sunset in town. Arches, a cobbled square and the open view over all the white roofs.' },
  cretacico: { kind: 'Park', text: 'Life-size dinosaurs and the best view of the wall of footprints. An outing children do not forget.' },
  glorieta: { kind: 'Castle', text: 'A pink palace mixing styles from half the world, with a tower seen from afar. It was the home of the princes of La Glorieta.' },
  plaza: { kind: 'Square and park', text: 'The heart of the city. Colonial buildings, benches in the shade and history at every corner. The best place to start walking.' },
  neri: { kind: 'Viewpoint', text: 'An old convent with roofs you can walk on among white towers and tiles, with the whole city around.' },
  bolivar: { kind: 'Park', text: "Tall trees, canals and a small Eiffel tower you can climb. The Sunday stroll of the people of Sucre." },
  santaclara: { kind: 'Convent and museum', text: 'A 17th-century cloister with murals, an arcade and an old organ. Silence right in the centre.' },
  orcko: { kind: 'One of a kind', text: 'More than 5,000 dinosaur footprints on a single limestone wall, minutes from the centre.' },
  cementerio: { kind: 'History', text: 'Gardens, tall palms and old mausoleums. A quiet place to meet the families who made the city.' },
  eiffel: { kind: 'At night', text: 'The tower of Parque Bolívar, lit up. A short and pretty walk after dinner.' },
  catedral: { kind: 'At night', text: 'The bell tower lit over the square, when locals come out to walk.' },
  socapampa: { kind: 'Nature and adventure', text: 'Discover natural trails, waterfalls and green landscapes hidden in the mountains. For those who like to walk and explore little-known places.' },
  maragua: { kind: 'Hiking', text: 'A striking geological formation among coloured mountains and valleys, with Jalq’a communities, pre-Hispanic paths, waterfalls and rock formations.' },
  cascadas: { kind: 'Hiking and nature', text: 'A walk to discover waterfalls, vegetation and natural corners, mentioned by local trekking operators.' },
  rupestres: { kind: 'Archaeology', text: 'Explore ancient paintings on rock, learn about the archaeological heritage and discover landscapes outside the city.' },
};

export const kitchenEn: Words<typeof guideText> = {
  back: 'Guide',
  titles: { cocina: 'The Kitchen — Me Gusta Sucre', cronicas: 'Chronicles — Me Gusta Sucre', carta: 'A letter from Sucre — Me Gusta Sucre' },
  food: {
    kicker: 'Eat and drink',
    title: 'What to eat',
    accent: 'in Sucre',
    text: 'Sucre has one of the liveliest food traditions in Bolivia, built on slow stews, handmade dough and a spice culture like no other in the country.',
    exit: 'Leave',
    how: 'Tap a dish to learn what it is and where to try it.',
    turn: 'What it is and where to eat it',
    turnOnly: 'What it is',
    close: 'Back to the photo',
    where: 'Where to try it',
    map: 'See on the map',
    save: 'Keep',
    saved: 'Kept',
    places: 'See where to eat',
    week: 'My days',
    invite: { title: 'Still hungry?', text: 'Me Gusta Café is waiting too: coffee, frappés, esfihas, paninis and cakes. Want to see our menu?', button: 'See' },
    dishes: [
      { name: 'Chuquisaca chorizo', tag: "Sucre's icon", text: 'The emblem of Sucre. Spiced pork sausage grilled over coals, served with mote, potatoes and chilli. Order it at a stall near the Mercado Central, never at a tourist restaurant.' },
      { name: 'Salteña', tag: 'Morning ritual', text: "Bolivia's most loved pastry: a baked empanada filled with meat or chicken in a jellied broth that melts in the oven. The best ones run out before midday." },
      { name: 'Mondongo', tag: 'Sunday tradition', text: "Sucre's Sunday stew: pork cooked slowly with mote, crackling and red chilli, eaten by families after mass." },
      { name: 'Picante de pollo', tag: 'House flavour', text: 'Chicken stewed until tender in a deep chilli sauce that takes hours. A Chuquisaca classic to eat slowly.' },
      { name: 'Sucre chocolate', tag: 'The best in Bolivia', text: 'Sucre is the capital of Bolivian chocolate. Buy a bar in the centre and take several home.' },
      { name: 'Ajenjo', tag: 'Traditional liqueur', text: 'A herbal liqueur made with wormwood, hard to find outside Chuquisaca. Served cold, as a digestif.' },
    ],
    ingredient: { tag: 'The defining ingredient', name: 'Sucre chilli', text: 'A chilli grown in Chuquisaca that makes every local dish unmistakable. Ask for it by name at any market: try it once and you will know the difference.' },
  },
  book: { label: 'Notebook of chronicles', open: 'Tap or swipe to open', index: 'Contents', prev: 'Previous page', next: 'Next page', back: 'Back to contents', all: 'All chronicles', glance: 'At a glance', other: 'Another chronicle' },
};
