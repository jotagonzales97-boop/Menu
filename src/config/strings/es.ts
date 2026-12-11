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
  stage: {
    canvasLabel: 'Tarjeta del menú sobre la mesa de la cafetería. Arrastra para mirar alrededor.',
    openCard: 'Abrir la tarjeta',
    closeCard: 'Cerrar',
    hint: 'Arrastra para mirar alrededor',
    hintOpen: 'Toca la hoja para verla de cerca',
    sheet: {
      index: 'Índice',
      yourOrder: 'Tu pedido',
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
      moreItems: (n: number) => `+${n} más`,
    },
    wallText: ['Aquí los Idiomas se mezclan', 'las Culturas se abrazan,', 'y el Café nos conecta.'],
    card: {
      cover: 'MENÚ',
      tagTitle: 'QUIÉNES SOMOS',
      tagQuote: 'Los idiomas se mezclan, las culturas se abrazan, y el café nos conecta.',
      tagVerse: 'Romanos 14:11 / Filipenses 2:10-11',
    },
  },
} as const;

export type Strings = typeof es;
