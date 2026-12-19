/**
 * Text of the home page (Spanish), copied from the current site. Reviews and addresses are as they read on
 * the screenshot the owner sent: check them before publishing.
 */
export const site = {
  title: 'Me Gusta Sucre',
  brand: 'Me Gusta Sucre',
  intro: { skip: 'Saltar la intro' },
  nav: {
    label: 'Principal',
    left: [
      { label: 'Clases de Español', href: '/#experiencias' },
      { label: 'Café', href: '/menu' },
      { label: 'Guía de la Ciudad', href: '/#atracciones' },
    ],
    right: [
      { label: 'Hospedaje', href: '/lodging' },
      { label: 'Contacto', href: '#contacto' },
    ],
  },
  hero: {
    kicker: 'La Ciudad Blanca',
    title: 'Tu base en',
    accent: 'Sucre',
    lead: 'Conocemos cada adoquín de esta ciudad — y construimos un lugar donde puedes pertenecer a ella de verdad. Hostal, café y clases de español, en el corazón de la Ciudad Blanca de Bolivia.',
    primary: 'Reserva tu Estadía',
    secondary: 'Guía de la Ciudad',
    facts: [
      { value: '2810M', label: 'Altitud' },
      { value: '1809', label: 'Independencia' },
      { value: 'UNESCO', label: 'Patrimonio de la humanidad' },
      { value: '22°C', label: 'Clima promedio' },
    ],
    badge: { place: 'Sucre, Bolivia', note: 'UNESCO Heritage' },
  },
  ribbon: ['Ciudad Blanca de Bolivia', 'Patrimonio Mundial UNESCO desde 1991', 'Capital Constitucional de Bolivia', 'Huellas de dinosaurios · Cal Orcko'],
  numbers: [
    { value: '4.9★', label: 'Calificación en Google' },
    { value: '750+', label: 'Viajeros satisfechos' },
    { value: 'UNESCO', label: 'Patrimonio mundial 1991' },
    { value: '20+', label: 'Escuela de español' },
  ],
  inn: {
    index: '01',
    kicker: 'Me Gusta Sucre Inn',
    title: 'Tu casa en',
    accent: 'Sucre',
    text: 'A dos cuadras de la Plaza 25 de Mayo, en el corazón del centro histórico declarado Patrimonio UNESCO. Desayuno con descuento exclusivo en Me Gusta Café, a 5 min caminando. Pequeño por diseño, personal por elección.',
    tags: ['Desayuno en Café (descuento)', 'WiFi gratis', 'Centro histórico', 'WhatsApp 24h'],
    from: 'Desde',
    price: '$12',
    unit: '/ noche',
    primary: 'Ver Habitaciones →',
    secondary: 'WhatsApp directo',
    photo: 'Sala del hostal',
  },
  sights: {
    index: '02',
    kicker: 'Imprescindible',
    title: 'Las mejores',
    accent: 'Atracciones',
    text: 'Sucre recompensa a los curiosos. Huellas de dinosaurios de 68 millones de años, conventos sobre un mar de tejados blancos y una plaza que ha albergado la historia durante siglos — todo al alcance.',
    items: [
      { photo: 'plaza', tag: 'Centro histórico', name: 'Plaza 25 de Mayo', text: 'El corazón de Sucre. Edificios coloniales rodean esta gran plaza donde se reúnen los lugareños, vive la historia y la Catedral se eleva imponente.' },
      { photo: 'dinosaurs', tag: 'Único', name: 'Dinosaurios de Cal Orcko', text: 'Hogar de la mayor colección de huellas de dinosaurios del mundo — más de 5.000 rastros de 294 especies en una sola pared de piedra caliza.' },
      { photo: 'recoleta', tag: 'Mirador', name: 'La Recoleta', text: 'Un convento del siglo XVI encaramado en una colina con vistas panorámicas sobre los tejados blancos de Sucre. El mejor lugar para ver el atardecer.' },
    ],
    explore: 'Explorar →',
    guide: 'Abrir Guía de la Ciudad',
  },
  reviews: {
    index: '03',
    watermark: 'Love',
    kicker: 'Los viajeros aman Sucre',
    title: 'Lo que',
    accent: 'dicen de nosotros',
    stats: [
      { value: '4.9', label: 'Calificación media' },
      { value: '750+', label: 'Viajeros felices' },
    ],
    source: 'Google Maps',
    stars: '★★★★★',
    items: [
      { place: 'Me Gusta Café', author: 'Jakob & Sophie', text: '“Coffee is delicious, staff superfriendly and attentive, lovely patio with a beautiful green backyard. The brownie and cakes are amazing. My favourite café in Sucre!”' },
      { place: 'Spanish School', author: 'Angus Kennovin', text: '“The experience was incredible! Teachers Becky and Angel were amazing — very engaging and fun. The care and effort the whole team puts in is something you won’t forget.”' },
      { place: 'Me Gusta Sucre Inn', author: 'Johannes R. Helsper', text: '“La familia Vargas fue de gran ayuda. La habitación era grande, la cama muy cómoda y el desayuno con fruta fresca delicioso. Sin duda volveremos. 100 puntos.”' },
    ],
  },
  more: {
    kicker: 'Mientras estás aquí',
    title: 'Aprende, saborea',
    accent: 'y llévate algo',
    text: 'Mientras estás en Sucre, la ciudad tiene más que ofrecerte. Aprende el idioma, descubre el mejor café de la ciudad y llévate algo de vuelta.',
    items: [
      { photo: 'school', kicker: 'Escuela de español', name: 'Me Gusta Spanish School', text: 'Nuestros profesores bolivianos no solo corrigen tu gramática — comparten su cultura, su humor y su ciudad. Más de 750 estudiantes de 50+ países han aprendido español aquí, y se fueron sabiendo mucho más.', link: 'Ver Cursos →', href: '#contacto' },
      { photo: 'cafe', kicker: 'Café', name: 'Me Gusta Café', text: 'Café de origen único boliviano, repostería horneada cada mañana y un patio colonial donde el tiempo se detiene. El café al que volverás cada día de tu estadía.', link: 'Ver el Menú →', href: '/menu' },
    ],
    street: 'Una calle del centro de Sucre',
  },
  footer: {
    about: 'Tu guía local en Sucre — conectamos viajeros con la ciudad más histórica de Bolivia a través del idioma, la gastronomía y experiencias auténticas.',
    explore: 'Explorar',
    links: [
      { label: 'Guía de la Ciudad', href: '/#atracciones' },
      { label: 'Café y Menú', href: '/menu' },
      { label: 'Hospedaje', href: '/lodging' },
      { label: 'Clases de Español', href: '/#experiencias' },
      { label: 'Contacto', href: '#contacto' },
    ],
    find: 'Encuéntranos',
    places: [
      { name: 'Me Gusta Sucre Inn', address: 'La Paz #571 · Sucre' },
      { name: 'Me Gusta Café', address: 'Bolivar #603 · Sucre' },
      { name: 'Me Gusta Spanish', address: 'Audiencia #97 · Sucre' },
    ],
    rights: '© 2026 Me Gusta Sucre. Todos los derechos reservados.',
  },
} as const;
