import { describe, expect, it } from 'vitest';
import { parseForecast, rainy } from '@/core/weather/forecast';

const entry = (time: string, temp: number, symbol: string, mm = 0) => ({ time, data: { instant: { details: { air_temperature: temp } }, next_1_hours: { summary: { symbol_code: symbol }, details: { precipitation_amount: mm } } } });
const read = (...timeseries: unknown[]) => parseForecast({ properties: { timeseries } }, -4, 2);

describe('forecast', () => {
  it('groups by the day of the city, not of UTC', () => {
    const [day, ...rest] = read(entry('2026-12-28T12:00:00Z', 10, 'clearsky_day'), entry('2026-12-28T18:00:00Z', 21, 'fair_day'), entry('2026-12-29T01:00:00Z', 12, 'cloudy'));
    expect(day).toEqual({ day: '2026-12-28', min: 10, max: 21, rain: 0, sky: 'sun' });
    expect(rest).toEqual([]);
  });

  it('is a day of rain from enough millimetres while people are out', () => {
    const [day] = read(entry('2026-12-28T13:00:00Z', 12, 'lightrain', 1.2), entry('2026-12-28T20:00:00Z', 14, 'lightrain', 1.1));
    expect(day!.sky).toBe('rain');
    expect(rainy(day)).toBe(true);
  });

  it('keeps a drizzle as a cloudy day and a thunder as a storm', () => {
    expect(read(entry('2026-12-28T16:00:00Z', 15, 'lightrain', 0.4), entry('2026-12-28T17:00:00Z', 16, 'cloudy'))[0]!.sky).toBe('cloud');
    expect(read(entry('2026-12-28T16:00:00Z', 15, 'cloudy'), entry('2026-12-28T17:00:00Z', 16, 'rainandthunder', 0.2))[0]!.sky).toBe('storm');
  });

  it('still says something of today late at night, without counting its rain', () => {
    const [day] = read(entry('2026-12-29T02:00:00Z', 12, 'rain', 5), entry('2026-12-29T03:00:00Z', 11, 'cloudy'));
    expect(day).toMatchObject({ day: '2026-12-28', sky: 'cloud', rain: 0 });
  });

  it('reads nothing from anything else', () => {
    expect(parseForecast(null, -4, 2)).toEqual([]);
    expect(parseForecast({ properties: { timeseries: [{}, null, { time: 'x' }] } }, -4, 2)).toEqual([]);
    expect(rainy(undefined)).toBe(false);
  });
});
