/**
 * All user-facing text. Spanish lives ONLY here (and in src/content for menu data).
 * To add a language later (e.g. the Spanish school), add `en.ts` with the same
 * shape (`Strings`) and select it in ./index.ts.
 */
export const es = {
  app: {
    name: 'Me Gusta Café',
    loading: 'Cargando…',
    notFound: 'Esta página no existe',
    backToStart: 'Volver al inicio',
  },
  menu: {
    sceneLabel: 'Mesa de la cafetería',
    openNotebook: 'Abrir el menú',
    closeNotebook: 'Cerrar el menú',
    categories: 'Categorías del menú',
    pageOf: (page: number, total: number) => `${page} de ${total}`,
    unavailable: 'Agotado',
    emptyMenu: 'El menú aún no tiene productos',
  },
  /** How a currency code is written for customers. */
  currencySymbols: { BOB: 'Bs' } as Record<string, string>,
  stage: {
    canvasLabel: 'Tarjeta del menú sobre la mesa de la cafetería.',
    openCard: 'Abrir la tarjeta',
    closeCard: 'Cerrar',
    unavailable: 'No pudimos cargar el menú en 3D.',
    retry: 'Reintentar',
    nav: { label: 'Navegación' },
    menu: {
      title: 'Menú',
      search: 'Buscar en el menú',
      noResults: 'No encontramos nada con esa búsqueda',
      in: (n: number) => (n === 1 ? '1 producto' : `${n} productos`),
      unit: (n: number) => (n === 1 ? 'producto' : 'productos'),
      less: 'Quitar uno',
      more: 'Agregar uno',
      soldOut: 'Agotado',
    },
    /** The chalkboard bar at the bottom: it changes with the step (menu, cart, pay). */
    bar: {
      viewCart: 'Ver carrito',
      subtotal: 'Subtotal',
      total: 'Total',
      goPay: 'Ir a pagar',
      pay: 'Pagar',
      done: 'Listo',
      back: 'Volver',
      pickHint: 'Toca + para elegir',
    },
    cart: {
      title: 'Carrito',
      empty: 'Aún no elegiste nada. Ve al Menú y toca +',
      edit: 'Editar',
      interested: '¿Te interesa algo más?',
      addCombo: 'Agregar',
      searchMore: 'Buscar más productos',
      notes: 'Notas del pedido',
      notesHint: 'Alguna indicación para tu pedido…',
      summary: 'Resumen',
      subtotal: 'Subtotal',
    },
    edit: {
      back: 'Carrito',
      description: 'Qué es',
      ingredients: 'Ingredientes',
      extras: 'Extras',
      noExtras: 'Este producto no tiene extras',
      free: 'Sin costo',
      note: 'Nota para este producto',
      noteHint: 'Ej.: sin azúcar, bien caliente…',
      lineTotal: 'Total del producto',
      options: 'Opciones',
      with: 'Con',
      without: 'Sin',
    },
    pay: {
      title: 'Ir a pagar',
      summary: 'Resumen',
      method: 'Forma de pago',
      pickMethod: 'Elige cómo quieres pagar',
      methods: { qr: 'QR', card: 'Tarjeta', cash: 'Efectivo' },
      methodHint: { qr: 'Escanea el código con tu app del banco', card: 'Pagas con tarjeta en caja', cash: 'Pagas en efectivo en caja' },
      qrMissing: 'El código QR de pago aún no está configurado',
      total: 'Total',
      notes: 'Notas',
    },
    invoice: {
      title: 'Factura',
      number: 'N.º',
      payWith: 'Forma de pago',
      total: 'Total',
      notes: 'Notas',
      note: 'Muestra esta factura en caja para completar el pago',
      newOrder: 'Nuevo pedido',
    },
    wallText: ['Aquí los Idiomas se mezclan', 'las Culturas se abrazan,', 'y el Café nos conecta.'],
    card: {
      cover: 'MENÚ',
      tagQuote: 'Los idiomas se mezclan, las culturas se abrazan, y el café nos conecta.',
      tagVerse: 'Romanos 14:11 / Filipenses 2:10-11',
    },
  },
} as const;

export type Strings = typeof es;
