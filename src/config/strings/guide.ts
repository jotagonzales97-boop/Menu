/**
 * Text of the city guide (Spanish), after the current site's guide page. The capture was small: headings are
 * as they read there, longer paragraphs are rewritten to the same sense. Check facts before publishing.
 */
export const guideText = {
  back: 'Guía',
  titles: {
    cocina: 'La Cocina — Me Gusta Sucre',
    cronicas: 'Crónicas — Me Gusta Sucre',
    carta: 'Una carta desde Sucre — Me Gusta Sucre',
  },
  /** The places and the trips, by the key of their photo; what is practical about each is in facts.ts. */
  alma: {
    places: [
      { photo: 'libertad', kind: 'Museo', in: ['paid'], name: 'Casa de la Libertad', text: 'El acta de nacimiento de Bolivia se firmó aquí. Un museo cercano, con una historia profunda y uno de los mejores patios coloniales de Sudamérica.' },
      { photo: 'recoleta', kind: 'Mirador', in: ['free'], name: 'Mirador de La Recoleta', text: 'El mejor atardecer de la ciudad. Arcos, plaza empedrada y la vista abierta sobre todos los tejados blancos.' },
      { photo: 'cretacico', kind: 'Parque', in: ['paid', 'family'], name: 'Parque Cretácico', text: 'Dinosaurios de tamaño real y la mejor vista hacia la pared de huellas. Un paseo que los niños no olvidan.' },
      { photo: 'glorieta', kind: 'Castillo', in: ['paid'], name: 'Castillo de la Glorieta', text: 'Un palacio rosado que mezcla estilos de medio mundo, con una torre que se ve desde lejos. Fue la casa de los príncipes de la Glorieta.' },
      { photo: 'plaza', kind: 'Plaza y parque', in: ['free'], name: 'Plaza 25 de Mayo', text: 'El corazón de la ciudad. Edificios coloniales, bancos a la sombra y la historia presente en cada esquina. El mejor lugar para empezar a caminar.' },
      { photo: 'neri', kind: 'Mirador', in: ['paid'], name: 'Terrazas de San Felipe Neri', text: 'Un antiguo convento con techos para caminar entre torres blancas y tejas, con toda la ciudad alrededor.' },
      { photo: 'bolivar', kind: 'Parque', in: ['free', 'family'], name: 'Parque Bolívar', text: 'Árboles altos, canales y una pequeña torre Eiffel a la que se puede subir. El paseo de domingo de los sucrenses.' },
      { photo: 'santaclara', kind: 'Convento y museo', in: ['paid'], name: 'Convento de Santa Clara', text: 'Un claustro del siglo XVII con murales, un corredor de arcos y un órgano antiguo. Silencio en pleno centro.' },
      { photo: 'orcko', kind: 'Único', in: ['paid'], name: 'Cal Orcko', text: 'Más de 5.000 huellas de dinosaurios en una sola pared de piedra caliza, a pocos minutos del centro.' },
      { photo: 'cementerio', kind: 'Historia', in: ['family'], name: 'Cementerio General', text: 'Jardines, palmeras altas y mausoleos antiguos. Un lugar tranquilo para conocer las familias que hicieron la ciudad.' },
      { photo: 'eiffel', kind: 'De noche', in: ['night'], name: 'La torre Eiffel encendida', text: 'La torre del Parque Bolívar, iluminada. Un paseo corto y bonito después de la cena.' },
      { photo: 'catedral', kind: 'De noche', in: ['night'], name: 'La Catedral de noche', text: 'El campanario iluminado sobre la plaza, cuando los lugareños salen a caminar.' },
    ],
    trips: [
      { photo: 'socapampa', in: ['nature'], kind: 'Naturaleza y aventura', name: 'Socapampa', text: 'Descubre senderos naturales, cascadas y paisajes verdes escondidos entre las montañas. Una experiencia para quienes disfrutan de caminar y explorar lugares poco conocidos.' },
      { photo: 'maragua', in: ['nature', 'culture'], kind: 'Senderismo', name: 'Cráter de Maragua', text: 'Una impresionante formación geológica rodeada de montañas y valles de colores. En la región se encuentran comunidades Jalq’a, senderos prehispánicos, cascadas y formaciones rocosas extraordinarias.' },
      { photo: 'cascadas', in: ['nature'], kind: 'Senderismo y naturaleza', name: 'Ruta de las 7 Cascadas', text: 'Una experiencia de caminata para descubrir caídas de agua, vegetación y rincones naturales. Es una de las experiencias mencionadas por operadores de trekking locales.' },
      { photo: 'rupestres', in: ['history', 'culture'], kind: 'Arqueología y exploración', name: 'Pinturas rupestres', text: 'Explora antiguas representaciones realizadas sobre superficies rocosas, conoce el patrimonio arqueológico y descubre paisajes naturales fuera de la ciudad.' },
    ],
  },
  letter: {
    kicker: 'Me Gusta Sucre',
    title: 'Una carta desde Sucre',
    text: 'Nacimos en Sucre, bajo esta luz andina, y hemos caminado estas calles empedradas toda nuestra vida. Sucre no es solo la capital constitucional de Bolivia: es nuestro hogar y el corazón cultural del país. Fundamos Me Gusta Sucre para mostrarle al mundo la verdadera esencia de nuestra ciudad y de Chuquisaca. Esta no es una guía genérica armada por turistas o algoritmos. Es el conocimiento local de toda una vida: lo que compartimos con orgullo con nuestros huéspedes, nuestros rincones secretos y la historia viva de nuestra tierra.',
    sign: 'Me Gusta Sucre Team',
    note: 'Nacidos en Sucre, toda la vida',
  },
  about: {
    kicker: 'Sobre Sucre',
    title: 'La ciudad más',
    accent: 'vivible',
    after: 'de Bolivia',
    text: [
      'Sucre es la capital constitucional de Bolivia y una de las ciudades coloniales mejor conservadas de América del Sur. Su arquitectura barroca encalada le valió el apodo de «la Ciudad Blanca» y el reconocimiento de la UNESCO en 1991.',
      'A 2.810 metros está lo bastante baja para una aclimatación fácil, pero lo bastante alta para garantizar noches frescas y la brillante luz andina que hace que cada foto valga la pena.',
      'La ciudad es compacta, caminable y profundamente orientada a los estudiantes: alberga una de las universidades más antiguas de las Américas, fundada en 1624, y es un destino favorito para la inmersión en español.',
    ],
   
    photo: 'Torres blancas de San Felipe Neri',
    badge: { kicker: 'Por qué los viajeros la aman', text: 'Sol todo el año, sin multitudes.' },
  },
  numbers: {
    label: 'Sucre en números',
    items: [
      { value: '2810', unit: 'm', label: 'Altitud' },
      { value: '1538', unit: '', label: 'Fundación' },
      { value: '1991', unit: '', label: 'Patrimonio UNESCO' },
      { value: '300+', unit: '', label: 'Días de sol al año' },
    ],
  },
  food: {
    kicker: 'Comer y beber',
    title: 'Qué comer',
    accent: 'en Sucre',
    text: 'Sucre tiene una de las tradiciones gastronómicas más vivas de Bolivia, basada en guisos lentos, masas artesanales y una cultura de especias única en el país.',
    exit: 'Salir',
    how: 'Toca un plato para saber qué es y dónde probarlo.',
    turn: 'Qué es y dónde comerlo',
    turnOnly: 'Qué es',
    close: 'Volver a la foto',
    where: 'Dónde probarlo',
    map: 'Ver en el mapa',
    save: 'Guardar',
    saved: 'Guardado',
    places: 'Ver dónde comer',
    week: 'Mi semana',
    invite: {
      title: '¿Quedaste con antojo?',
      text: 'En Me Gusta Café también te esperamos: café, frappés, esfirras, paninis y tortas. ¿Quieres ver nuestro menú?',
      button: 'Ver',
    },
    dishes: [
      { id: 'chorizo', name: 'Chorizo Chuquisaqueño', tag: 'El más icónico de Sucre', text: 'El plato emblema de Sucre. Chorizo de cerdo especiado, asado a las brasas y servido con mote, papas y ají. Pídelo en un puesto cercano al Mercado Central, nunca en un restaurante turístico.' },
      { id: 'saltena', name: 'Salteña', tag: 'Ritual de la mañana', text: 'La masa más querida de Bolivia: una empanada horneada, rellena de carne o pollo en caldo gelatinoso que se licúa al hornear. Las mejores se acaban antes del mediodía.' },
      { id: 'mondongo', name: 'Mondongo', tag: 'Tradición dominical', text: 'El estofado dominical de Sucre: cerdo cocido lentamente con mote, chicharrón y ají colorado, que las familias comen después de la misa.' },
      { id: 'picante', name: 'Picante de Pollo', tag: 'Sazón de la casa', text: 'Pollo estofado hasta quedar tierno en una salsa profunda de ají que tarda horas en prepararse. Un clásico chuquisaqueño para comer sin apuro.' },
      { id: 'chocolate', name: 'Chocolate de Sucre', tag: 'El mejor de Bolivia', text: 'Sucre es la capital del chocolate boliviano. Compra una tableta en el centro y llévate varias de vuelta.' },
      { id: 'ajenjo', name: 'Ajenjo', tag: 'Licor tradicional', text: 'Un licor herbal elaborado con ajenjo, difícil de encontrar fuera de Chuquisaca. Se sirve bien frío, como digestivo.' },
    ],
    ingredient: { id: 'aji', tag: 'Ingrediente que lo define', name: 'El Ají de Sucre', text: 'Un chile cultivado en Chuquisaca que hace que cada plato local sea inconfundible. Pídelo por nombre en cualquier mercado: una vez lo pruebas, entiendes la diferencia.' },
  },
  /** The notebook of the chronicles: its controls. The chronicles themselves are in chronicles.ts. */
  book: {
    label: 'Cuaderno de crónicas',
    open: 'Toca o desliza para abrir',
    index: 'Índice',
    prev: 'Página anterior',
    next: 'Página siguiente',
    back: 'Volver al índice',
    all: 'Todas las crónicas',
    glance: 'De un vistazo',
    other: 'Otra crónica',
  },
  blog: {
    kicker: 'Las crónicas',
    title: 'El Blog',
    accent: 'de Sucre',
  },
} as const;
