/**
 * What is practical about each place, trip and feast (by the key of config/explore.ts). It comes from the owners' own
 * chronicles (chronicles.ts) and from the current site; opening hours and entries, from Google Maps and travel guides
 * as they were in December 2026. What is not known is left out, never guessed, and the page shows only what is here. To complete it: `hours` (opening hours), `price`, `lasts` (how long a visit takes).
 */
export interface Facts {
  hours?: string;
  price?: string;
  lasts?: string;
  way?: string;
  effort?: string;
  bring?: string;
  /** What someone from here would tell a friend. */
  tip?: string;
}

const outdoors = 'Ropa en capas y protector solar. De noviembre a abril, algo para la lluvia.';

export const facts: Record<string, Facts> = {
  libertad: { hours: 'Lun a vie 8:30 a 16:30, sáb y dom 9:00 a 13:00', price: 'Bs 10 a 20, extranjeros Bs 15 a 30', way: 'Frente a la Plaza 25 de Mayo', tip: 'Entra también por el patio: es de los más lindos del país.' },
  glorieta: { hours: 'Mar a sáb 9:00 a 17:00, dom hasta 16:00. Lunes cerrado', price: 'Desde Bs 10, extranjeros desde Bs 20', way: 'En las afueras. Sale micro desde el Mercado Central', tip: 'Toma la visita guiada: la historia de los príncipes no la vas a oír en otro lado.' },
  cretacico: { hours: 'Mar a dom, 9:00 a 17:00. Lunes cerrado', price: 'Bs 20, extranjeros desde Bs 30', way: 'En taxi. Acuerda el precio antes de subir', tip: 'Desde aquí se ve la pared de huellas de Cal Orcko: haz las dos juntas.' },
  bolivar: { way: 'En el centro, a pie', tip: 'Vuelve de noche: las aguas danzantes se encienden y casi nadie lo anuncia.' },
  plaza: { way: 'Es el centro de todo', tip: 'Desde las 3 de la tarde se llena de familias. El domingo es el mejor día: siéntate en las escaleras de la Catedral y mira pasar la ciudad.' },
  recoleta: { way: 'En el cerro, al sur del centro', tip: 'Antes de irte busca el callejón de los gatos, una callecita angosta entre muros coloniales.' },
  orcko: { way: 'En taxi. Acuerda el precio antes de subir' },
  neri: { hours: 'Lun a sáb, 14:30 a 17:30. Domingo cerrado', price: 'Desde Bs 15', way: 'En el centro, a pie', tip: 'Llega antes de las 4 de la tarde: la luz dorada sobre los tejados es la mejor foto de Sucre.' },
  cementerio: { hours: 'Todos los días, 8:00 a 17:30', tip: 'El 2 de noviembre se llena de flores, música y comida. Es otra cosa.' },
  eiffel: { way: 'Dentro del Parque Bolívar', tip: 'Quédate a ver las aguas danzantes, con luces.' },
  santaclara: { hours: 'Lun a vie 14:00 a 18:00, sáb hasta 17:30. Domingo cerrado', way: 'En el centro, a pie' },
  catedral: { way: 'En la Plaza 25 de Mayo' },
  socapampa: { lasts: 'Todo el día', way: 'En los alrededores de Sucre', bring: outdoors },
  maragua: { lasts: 'Todo el día', way: 'Entre 70 y 90 km, según la ruta', effort: 'Moderada', bring: outdoors },
  cascadas: { way: 'En los alrededores de Sucre', bring: outdoors },
  rupestres: { lasts: 'Todo el día, según el programa', way: 'En comunidades rurales de Chuquisaca', bring: outdoors },
  market: { hours: 'Todos los domingos, temprano', way: 'En Tarabuco, a 65 km de Sucre', bring: 'Efectivo' },
  carnival: { bring: 'Ropa que se pueda mojar', tip: 'Nadie se salva del agua, y tampoco deberías querer salvarte.' },
  pujllay: { way: 'En Tarabuco, a 65 km. Salen vans compartidas y tours', tip: 'Sal temprano: la fiesta arranca con fuerza en la mañana.' },
  holyweek: { tip: 'Prueba la mesa de ají: papas rellenas, locro de zapallo y huminta.' },
  saints: { way: 'En el Cementerio General', tip: 'El plato del día es el mondongo, con tantawawas, panes con forma de persona.' },
  guadalupe: { way: 'Por las calles del centro', tip: 'Si puedes elegir el mes de tu viaje, elige septiembre.' },
};
