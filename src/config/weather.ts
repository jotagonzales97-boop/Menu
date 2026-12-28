/** The forecast of the city: MET Norway, free with its name shown (CC BY 4.0). Coordinates of the centre of Sucre. */
export const weather = {
  url: 'https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=-19.0478&lon=-65.2596&altitude=2810',
  credit: 'https://www.met.no/en',
  /** Millimetres in the hours one is out from which a day is planned under a roof. */
  wetMm: 2,
  ttlMs: 3 * 3_600_000,
};
