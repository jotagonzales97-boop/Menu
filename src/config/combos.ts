/**
 * Which categories go well together, by category id from src/content/menu.json: for what the visitor
 * picked (key), the categories to suggest as a combo (values, most wanted first).
 */
export const comboPairs: Readonly<Record<string, readonly string[]>> = {
  calientes: ['postres', 'salados'],
  frias: ['salados', 'postres'],
  batidos: ['salados', 'postres'],
  tes: ['postres', 'salados'],
  salados: ['calientes', 'frias', 'batidos'],
  postres: ['calientes', 'frias', 'tes'],
};

/** How many suggestions the cart shows at most. */
export const comboLimit = 8;
