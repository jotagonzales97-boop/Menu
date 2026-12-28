/* The city's weather day by day, read from a MET Norway "locationforecast" answer. */
export type Sky = 'sun' | 'cloud' | 'rain' | 'storm';

export interface DayWeather {
  day: string;
  min: number;
  max: number;
  /** Millimetres between morning and evening. */
  rain: number;
  sky: Sky;
}

export interface Weather {
  /** The days known, today first; empty when nothing could be read. */
  forecast(): Promise<DayWeather[]>;
}

/** The hours somebody is out in the street. Late at night, what is left of today still says how the sky is. */
const OUT = { from: 7, to: 21 };

interface Entry {
  time?: unknown;
  data?: {
    instant?: { details?: { air_temperature?: unknown } };
    next_1_hours?: Span;
    next_6_hours?: Span;
  };
}
interface Span {
  summary?: { symbol_code?: unknown };
  details?: { precipitation_amount?: unknown };
}

const skyOf = (symbol: string): Sky => (symbol.includes('thunder') ? 'storm' : /rain|sleet|snow/.test(symbol) ? 'rain' : /clearsky|fair/.test(symbol) ? 'sun' : 'cloud');

/** `offset`: hours of the city from UTC. `wet`: millimetres from which a day counts as one of rain. */
export function parseForecast(json: unknown, offset: number, wet: number): DayWeather[] {
  const series = (json as { properties?: { timeseries?: unknown } } | null)?.properties?.timeseries;
  if (!Array.isArray(series)) return [];
  const days = new Map<string, { temps: number[]; rain: number; storm: boolean; noon: { far: number; symbol: string } }>();
  for (const e of series as Entry[]) {
    const at = typeof e?.time === 'string' ? Date.parse(e.time) : NaN;
    const temp = e?.data?.instant?.details?.air_temperature;
    if (Number.isNaN(at) || typeof temp !== 'number') continue;
    const local = new Date(at + offset * 3_600_000);
    const key = local.toISOString().slice(0, 10);
    const d = days.get(key) ?? { temps: [], rain: 0, storm: false, noon: { far: 99, symbol: '' } };
    days.set(key, d);
    d.temps.push(temp);
    const hour = local.getUTCHours();
    // hour by hour for the first days, then every six hours: each stretch is counted once
    const span = e.data!.next_1_hours ?? e.data!.next_6_hours;
    const mm = span?.details?.precipitation_amount;
    const out = hour >= OUT.from && hour <= OUT.to;
    if (out && typeof mm === 'number') d.rain += mm;
    const symbol = span?.summary?.symbol_code;
    if (typeof symbol !== 'string') continue;
    d.storm ||= out && symbol.includes('thunder');
    const far = Math.abs(hour - 12);
    if (far < d.noon.far) d.noon = { far, symbol };
  }
  return [...days].flatMap(([day, d]) => {
    if (d.temps.length < 2 || !d.noon.symbol) return [];
    const noon = skyOf(d.noon.symbol);
    const sky: Sky = d.storm ? 'storm' : d.rain >= wet ? 'rain' : noon === 'rain' || noon === 'storm' ? 'cloud' : noon;
    return [{ day, min: Math.round(Math.min(...d.temps)), max: Math.round(Math.max(...d.temps)), rain: Math.round(d.rain * 10) / 10, sky }];
  });
}

export const rainy = (d: DayWeather | undefined): boolean => d?.sky === 'rain' || d?.sky === 'storm';
