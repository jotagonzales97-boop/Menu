/**
 * Text of the home page (Spanish). Reviews, figures and addresses are as they read on the screenshot the owner
 * sent of the old site: check them before publishing.
 */
export const site = {
  title: 'Me Gusta Sucre',
  brand: 'Me Gusta Sucre',
  intro: { skip: 'Saltar la intro' },
  nav: {
    label: 'Principal',
    menu: 'Menú',
    left: [
      { label: 'Qué hacer', href: '/explore' },
      { label: 'Guía', href: '/#guia' },
      { label: 'Aprende español', href: '/school' },
    ],
    right: [
      { label: 'Hospedaje', href: '/lodging' },
      { label: 'Café', href: '/cafe' },
      { label: 'Suma tu negocio', href: '/join' },
    ],
  },
  hero: {
    kicker: 'Sucre, Bolivia',
    title: 'Ven por dos días,',
    accent: 'quédate un mes',
    lead: 'Sucre es blanca, tranquila y se recorre a pie. Nosotros nacimos aquí: te contamos qué ver, qué comer y dónde dormir sin ruido.',
    primary: 'Planea tu día',
    secondary: 'Aprende español',
  },
  /** The four doors to the city guide, each a page of its own. */
  guide: {
    kicker: 'La guía',
    title: 'Cuatro puertas',
    accent: 'para entrar a Sucre',
    doors: [
      { id: 'alma', name: 'Qué hacer hoy', text: 'Lugares, fiestas y excursiones. Desliza y arma tu ruta.' },
      { id: 'cocina', name: 'La Cocina', text: 'Qué se come aquí, y a qué hora.' },
      { id: 'cronicas', name: 'Crónicas', text: 'Historias de la ciudad, en un cuaderno.' },
      { id: 'carta', name: 'Una carta', text: 'Lo que te escribimos desde casa.' },
    ],
  },
  /** A day in the city, from morning to night; the page darkens with it. `photo` is a key of assets.day. */
  day: {
    kicker: 'Sigue sus huellas',
    title: 'Un día',
    accent: 'en Sucre',
    text: '¿Cuántos días tienes? Elige uno y baja con él, de la mañana a la noche.',
    pick: 'Elige un día',
    map: 'Cómo llegar',
    food: 'Ver qué se come aquí',
    keep: 'Guardar este día en mi ruta',
    kept: 'Guardado. Ver mi ruta',
    moments: ['Por la mañana', 'Al mediodía', 'Por la tarde', 'De noche'],
    days: [
      {
        name: 'Día 1',
        theme: 'El centro, a pie',
        stops: [
          { photo: 'plaza', name: 'Plaza 25 de Mayo', text: 'Un banco a la sombra y una salteña. No la dejes para después: las mejores se acaban antes del mediodía.' },
          { photo: 'libertad', name: 'Casa de la Libertad', text: 'Aquí se firmó el acta de nacimiento de Bolivia. Entra también por el patio: es de los más lindos del país.' },
          { photo: 'recoleta', name: 'Mirador de La Recoleta', text: 'Sube con tiempo. El sol se va detrás de los cerros y los tejados cambian de color.' },
          { photo: 'catedral', name: 'La Catedral encendida', text: 'La torre iluminada y la plaza llena de gente que sale a caminar. Haz lo mismo.' },
        ],
      },
      {
        name: 'Día 2',
        theme: 'Huellas y castillos',
        stops: [
          { photo: 'orcko', name: 'Cal Orcko', text: 'Más de 5.000 huellas de dinosaurio en una sola pared de piedra, a pocos minutos del centro.' },
          { photo: 'chorizo', name: 'Chorizo chuquisaqueño', text: 'El plato de la ciudad: a las brasas y con ají. Ven con hambre.' },
          { photo: 'glorieta', name: 'Castillo de La Glorieta', text: 'Un palacio rosado que mezcla estilos de medio mundo. Aquí vivieron unos príncipes de verdad.' },
          { photo: 'eiffel', name: 'La torre del Parque Bolívar', text: 'Sí, Sucre tiene su torre Eiffel. De noche se enciende.' },
        ],
      },
      {
        name: 'Día 3',
        theme: 'Sin apuro',
        stops: [
          { photo: 'cementerio', name: 'Cementerio General', text: 'Jardines, palmeras altas y mausoleos antiguos. Suena raro como paseo, hasta que entras.' },
          { photo: 'neri', name: 'Terrazas de San Felipe Neri', text: 'Un convento con techos para caminar, entre torres blancas y tejas.' },
          { photo: 'chocolate', name: 'Chocolate de Sucre', text: 'Esta es la capital del chocolate boliviano. Compra una tableta para hoy y varias para la maleta.' },
          { photo: 'ajenjo', name: 'Una copa de ajenjo', text: 'Licor de hierbas, difícil de encontrar fuera de Chuquisaca. Se sirve bien frío.' },
        ],
      },
    ],
    more: '¿Te quedan más días? Fuera de la ciudad hay cascadas, cerros de colores y pinturas de hace siglos.',
    link: 'Ver excursiones',
  },
  inn: {
    kicker: 'Me Gusta Sucre Inn',
    title: 'Y a dormir,',
    accent: 'sin ruido',
    text: 'Estás en pleno centro, a dos cuadras de la plaza, y adentro no se oye nada. Una casa chica, con terraza, para descansar, estudiar o mirar los tejados.',
    points: ['Terraza con vista', 'Silencio de verdad', 'WiFi en toda la casa'],
    primary: 'Ver habitaciones',
    photo: 'Sala del hostal',
    snore: 'z',
    quote: { author: 'Johannes R. Helsper', text: 'La habitación era grande, la cama muy cómoda y el desayuno con fruta fresca delicioso. Sin duda volveremos.' },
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
  footer: {
    about: 'Somos de Sucre y nos gusta mostrarla: qué ver, qué comer, dónde dormir y dónde aprender español.',
    explore: 'Explorar',
    links: [
      { label: 'Qué hacer en Sucre', href: '/explore' },
      { label: 'Un día en Sucre', href: '/#dia' },
      { label: 'La guía', href: '/#guia' },
      { label: 'Aprende español', href: '/school' },
      { label: 'Hospedaje', href: '/lodging' },
      { label: 'Café', href: '/cafe' },
      { label: 'Registra tu negocio', href: '/join' },
    ],
    team: 'Panel del equipo',
    find: 'Encuéntranos',
    places: [
      { name: 'Me Gusta Sucre Inn', address: 'La Paz #571 · Sucre', query: 'La Paz 571, Sucre, Bolivia' },
      { name: 'Me Gusta Café', address: 'Bolívar #603 · Sucre', query: 'Bolívar 603, Sucre, Bolivia' },
      { name: 'Me Gusta Spanish', address: 'Audiencia #97 · Sucre', query: 'Audiencia 97, Sucre, Bolivia' },
    ],
    rights: '© 2026 Me Gusta Sucre. Todos los derechos reservados.',
  },
} as const;
