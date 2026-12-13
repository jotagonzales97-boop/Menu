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
    nav: { label: 'Navegación', index: 'Menú', info: 'Selección', order: 'Tu pedido', orderWithCount: (n: number) => `Tu pedido (${n})` },
    menu: { title: 'Menú', search: 'Buscar en el menú', noResults: 'No encontramos nada con esa búsqueda', edit: 'Editar', in: (n: number) => (n === 1 ? '1 producto' : `${n} productos`),
      unit: (n: number) => (n === 1 ? 'producto' : 'productos'), add: 'Agregar', less: 'Quitar uno', more: 'Agregar uno' },
    selection: { title: 'Tu selección', empty: 'Aún no elegiste nada. Ve al Menú y toca +', subtitle: 'Cambia las cantidades o quita lo que no quieras', total: 'Total' },
    cart: {
      title: 'Tu pedido',
      empty: 'Aún no agregaste nada. Elige algo del índice.',
      recommended: 'Te recomendamos',
      add: 'Agregar',
      total: 'Total',
      pay: 'Pagar',
      keepLooking: 'Seguir viendo',
      less: 'Quitar uno',
      more: 'Agregar uno',
    },
    sheet: {
      index: 'Menú',
      yourOrder: 'Tu pedido',
      selection: 'Tu selección',
      selectionEmpty: 'Aún no elegiste nada. Ve al Índice y toca +',
      edit: 'Editar',
      noItems: 'Aún no hay nada',
      items: (n: number) => (n === 1 ? '1 producto' : `${n} productos`),
      total: 'Total',
      soldOut: 'Agotado',
      emptyMenu: 'El menú aún no tiene productos',
      ingredients: 'Ingredientes',
      extras: 'Extras',
      noExtras: 'Sin extras',
      addToOrder: 'Agregar al pedido',
      pickOne: 'Elige un producto del índice',
      pay: 'Pagar',
      moreItems: (n: number) => `+${n} más`,
    },
    checkout: {
      title: 'Forma de pago',
      total: 'Total',
      methods: { qr: 'QR', card: 'Tarjeta', cash: 'Efectivo' },
      methodHint: { qr: 'Escanea el código con tu app del banco', card: 'Pagas con tarjeta en caja', cash: 'Pagas en efectivo en caja' },
      qrMissing: 'El código QR de pago aún no está configurado',
      issue: 'Emitir recibo',
      back: 'Atrás',
      close: 'Cerrar',
      receipt: 'Recibo del pedido',
      number: 'N.º',
      payWith: 'Forma de pago',
      note: 'Muestra este recibo en caja para completar el pago',
      newOrder: 'Nuevo pedido',
    },
    sign: { brand: 'ME GUSTA', script: 'Café' },
    menuBoard: ['ESPRESSO', 'CORTADO', 'CAPPUCCINO', 'LATTE', 'AMERICANO', 'MOCCA', 'COLD BREW', 'AFFOGATO', 'FRAPPE'],
    wallText: ['Aquí los Idiomas se mezclan', 'las Culturas se abrazan,', 'y el Café nos conecta.'],
    card: {
      cover: 'MENÚ',
      tagQuote: 'Los idiomas se mezclan, las culturas se abrazan, y el café nos conecta.',
      tagVerse: 'Romanos 14:11 / Filipenses 2:10-11',
    },
  },
} as const;

export type Strings = typeof es;
