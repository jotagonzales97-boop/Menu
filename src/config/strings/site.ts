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
    menu: 'Menú',
    left: [
      { label: 'Clases de Español', href: '/#experiencias' },
      { label: 'Café', href: '/menu' },
      { label: 'Guía de la Ciudad', href: '/#guia' },
    ],
    right: [
      { label: 'Hospedaje', href: '/lodging' },
      { label: 'Contacto', href: '#contacto' },
    ],
  },
  hero: {
    kicker: 'Sucre, Bolivia',
    title: 'Descubre Sucre,',
    accent: 'la ciudad blanca',
    lead: 'Calles coloniales, miradores y huellas de dinosaurios. Quédate con nosotros, aprende español y disfruta un buen café.',
    primary: 'Reserva tu Estadía',
    secondary: 'Conoce el café',
  },
  /** The four facts written in relief under the first screen. Check the figures before publishing. */
  facts: {
    label: 'Sucre y nosotros en cifras',
    items: [
      { value: '4.9', score: 4.9, unit: '★★★★★', label: 'Calificación en Google' },
      { value: '750+', score: 5, unit: '', label: 'Viajeros felices' },
      { value: 'UNESCO', score: 5, unit: '', label: 'Patrimonio Mundial desde 1991' },
      { value: '20+', score: 5, unit: 'años', label: 'Enseñando español' },
    ],
  },
  inn: {
    index: '01',
    kicker: 'Me Gusta Sucre Inn',
    title: 'Tu casa en',
    accent: 'Sucre',
    text: 'A dos cuadras de la Plaza 25 de Mayo, en el corazón del centro histórico declarado Patrimonio UNESCO. Desayuno con descuento exclusivo en Me Gusta Café, a 5 min caminando. Pequeño por diseño, personal por elección.',
    perksTitle: 'Beneficios de tu estadía',
    perks: [
      { picture: 'breakfast', name: 'Desayuno', note: 'Con descuento en Me Gusta Café' },
      { picture: 'wifi', name: 'WiFi gratis', note: 'En todo el hostal' },
      { picture: 'historic', name: 'Centro histórico', note: 'Patrimonio UNESCO' },
      { picture: 'whatsapp', name: 'WhatsApp 24h', note: 'Te respondemos siempre' },
    ],
    primary: 'Ver Habitaciones →',
    secondary: 'WhatsApp directo',
    photo: 'Sala del hostal',
    snore: 'z',
  },
  /** The four doors to the city guide, each a page of its own. */
  guide: {
    index: '02',
    kicker: 'Guía de Sucre',
    title: 'Elige por dónde',
    accent: 'empezar',
    doors: [
      { id: 'alma', name: 'El Alma', text: 'Lugares y excursiones para guardar.' },
      { id: 'cocina', name: 'La Cocina', text: 'Qué comer y beber en Sucre.' },
      { id: 'cronicas', name: 'Crónicas', text: 'Sucre a través de nuestros ojos.' },
      { id: 'carta', name: 'Una carta', text: 'Lo que te escribimos desde casa.' },
    ],
  },
  reviews: {
    index: '03',
    watermark: 'Love',
    kicker: 'Los viajeros aman Sucre',
    title: 'Lo que',
    accent: 'dicen de nosotros',
    source: 'Google Maps',
    stars: '★★★★★',
    items: [
      { place: 'Me Gusta Café', author: 'Jakob & Sophie', text: '“Coffee is delicious, staff superfriendly and attentive, lovely patio with a beautiful green backyard. The brownie and cakes are amazing. My favourite café in Sucre!”' },
      { place: 'Spanish School', author: 'Angus Kennovin', text: '“The experience was incredible! Teachers Becky and Angel were amazing — very engaging and fun. The care and effort the whole team puts in is something you won’t forget.”' },
      { place: 'Me Gusta Sucre Inn', author: 'Johannes R. Helsper', text: '“La familia Vargas fue de gran ayuda. La habitación era grande, la cama muy cómoda y el desayuno con fruta fresca delicioso. Sin duda volveremos. 100 puntos.”' },
    ],
  },
  merch: {
    kicker: 'Recuerdos de Sucre',
    title: 'Llévate',
    accent: 'el conejillo contigo',
    text: 'La marca también viaja: ropa, objetos pequeños y detalles con el conejillo de Me Gusta Sucre. Toca uno para verlo de cerca.',
    prev: 'Anterior',
    next: 'Siguiente',
    close: 'Cerrar',
    items: [
      { photo: 'shirt', top: 'CAMISETA', bottom: 'NEGRA', left: ['Por detrás', 'Las letras de la marca en rojo y en grande, para que te reconozcan desde lejos.'], right: ['Por delante', 'Y adelante, el conejillo bordado en pequeño: discreto y fiel al logo.'] },
      { photo: 'chest', top: 'EL CONEJILLO', bottom: 'EN EL PECHO', left: ['Un solo bordado', 'Rojo sobre negro, sin nada más.'], right: ['Para todos los días', 'Para pasear, para estudiar o para un café en el patio.'] },
      { photo: 'sleeve', top: 'EL SELLO', bottom: 'EN LA MANGA', left: ['La firma', 'El conejillo y las siglas MGS dentro de un cuadro rojo.'], right: ['Un detalle', 'Pequeño, y se descubre al mirar de cerca.'] },
      { photo: 'cap', top: 'GORRA', bottom: 'ROJA', left: ['El rostro', 'El conejillo en perfil geométrico, negro sobre rojo.'], right: ['Para el sol', 'Visera curva para los días largos de luz andina.'] },
      { photo: 'capback', top: 'AJUSTE', bottom: 'MGS', left: ['Por detrás', 'Las siglas MGS sobre el cierre de la gorra.'], right: ['A tu medida', 'Correa regulable con hebilla.'] },
      { photo: 'badge', top: 'CHAPA', bottom: 'PARA LA MOCHILA', left: ['Siempre contigo', 'El sello redondo con el conejillo al centro.'], right: ['En tu mochila', 'Prendida en la correa, viaja a donde vayas.'] },
      { photo: 'notebook', top: 'LIBRETA', bottom: 'DE ESPIRAL', left: ['Para anotar', 'Tapa negra con el conejillo grande en rojo.'], right: ['Tus crónicas', 'Un lugar para guardar lo que descubras en Sucre.'] },
      { photo: 'pin', top: 'PIN', bottom: 'ESMALTADO', left: ['Metal y esmalte', 'Borde plateado, rojo y negro brillantes.'], right: ['En tu chaqueta', 'Un recuerdo pequeño que se queda contigo.'] },
      { photo: 'pen', top: 'BOLÍGRAFO', bottom: 'NEGRO', left: ['Para firmar', 'Cuerpo negro con detalles plateados.'], right: ['Con sello', 'El conejillo y las siglas MGS en rojo.'] },
    ],
  },
  more: {
    kicker: 'Mientras estás aquí',
    title: 'Aprende, saborea',
    accent: 'y descansa en Sucre',
    text: 'Mientras estás en Sucre, la ciudad tiene más que ofrecerte. Aprende el idioma, descubre el mejor café de la ciudad, duerme en una casa con alma y llévate algo de vuelta.',
    back: 'Volver',
    open: 'Ver los tres lugares',
    items: [
      { photo: 'school', name: 'Me Gusta Spanish School', text: 'Nuestros profesores bolivianos no solo corrigen tu gramática: comparten su cultura, su humor y su ciudad. Más de 750 estudiantes de 50+ países han aprendido español aquí.', link: 'Ver Cursos →', href: '#contacto' },
      { photo: 'cafe', name: 'Me Gusta Café', text: 'Café de origen único boliviano, repostería horneada cada mañana y un patio colonial donde el tiempo se detiene. El café al que volverás cada día de tu estadía.', link: 'Ver el Menú →', href: '/menu' },
      { photo: 'room', name: 'Me Gusta Sucre Inn', text: 'A dos cuadras de la Plaza 25 de Mayo, en pleno centro histórico. Desayuno con descuento en Me Gusta Café. Pequeño por diseño, personal por elección.', link: 'Ver Habitaciones →', href: '/lodging' },
    ],
  },
  footer: {
    about: 'Tu guía local en Sucre — conectamos viajeros con la ciudad más histórica de Bolivia a través del idioma, la gastronomía y experiencias auténticas.',
    explore: 'Explorar',
    links: [
      { label: 'Guía de la Ciudad', href: '/#guia' },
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
