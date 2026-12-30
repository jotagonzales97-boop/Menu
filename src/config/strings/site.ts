/**
 * Text of the home page (Spanish). Reviews, figures and addresses are as they read on the screenshot the owner
 * sent of the old site: check them before publishing.
 */
export const site = {
  title: 'Me Gusta Sucre',
  brand: 'Me Gusta Sucre',
  intro: { skip: 'Saltar la intro' },
  /** Shared pieces of the design. */
  loom: { yes: 'Sí', no: 'No' },
  nav: {
    label: 'Principal',
    menu: 'Menú',
    left: [
      { label: 'Qué hacer', href: '/#ahora' },
      { label: 'Tu plan', href: '/#plan' },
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
    title: 'Dinos cuántos días,',
    accent: 'te decimos qué hacer',
    lead: 'Sucre es blanca, tranquila y se recorre a pie. Nosotros nacimos aquí: te contamos qué ver, qué comer y dónde dormir sin ruido.',
    primary: 'Armar mi plan',
    secondary: 'Aprende español',
  },
  inn: {
    kicker: 'Me Gusta Sucre Inn',
    title: 'Y a dormir,',
    accent: 'sin ruido',
    text: 'Estás en pleno centro, a dos cuadras de la plaza, y adentro no se oye nada. Una casa chica, con terraza, para descansar, estudiar o mirar los tejados.',
    points: ['Terraza con vista', 'Silencio de verdad', 'WiFi en toda la casa'],
    primary: 'Ver habitaciones',
    photo: 'Sala del hostal',
    hush: 'Shhh… ya se durmió',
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
      { label: 'Qué hacer en Sucre', href: '/#ahora' },
      { label: 'Arma tu plan', href: '/#plan' },
      { label: 'La Cocina', href: '/guide/cocina' },
      { label: 'Crónicas', href: '/guide/cronicas' },
      { label: 'Aprende español', href: '/school' },
      { label: 'Hospedaje', href: '/lodging' },
      { label: 'Café', href: '/cafe' },
      { label: 'Catálogo', href: '/tienda' },
      { label: 'Registra tu negocio', href: '/join' },
    ],
    demo: { title: 'Probar los paneles (demo)', business: 'Demo negocio', admin: 'Demo admin', till: 'Demo cajero' },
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
