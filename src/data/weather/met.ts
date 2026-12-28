import { parseForecast, type DayWeather, type Weather } from '@/core/weather/forecast';

interface Options {
  url: string;
  offset: number;
  wet: number;
  ttlMs: number;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  key: string;
  fetch: typeof fetch;
  now: () => number;
}

/** MET Norway, asked once and remembered for a while. Without internet the last answer serves; without that, nothing. */
export function createWeather(o: Options): Weather {
  let asked: Promise<DayWeather[]> | null = null;

  const kept = (): { at: number; days: DayWeather[] } | null => {
    try {
      const v = JSON.parse(o.storage.getItem(o.key) ?? 'null') as { at?: unknown; days?: unknown } | null;
      return v && typeof v.at === 'number' && Array.isArray(v.days) ? { at: v.at, days: v.days as DayWeather[] } : null;
    } catch {
      return null;
    }
  };

  const ask = async (): Promise<DayWeather[]> => {
    const before = kept();
    if (before && o.now() - before.at < o.ttlMs) return before.days;
    try {
      const res = await o.fetch(o.url);
      const days = res.ok ? parseForecast(await res.json(), o.offset, o.wet) : [];
      if (!days.length) return before?.days ?? [];
      try {
        o.storage.setItem(o.key, JSON.stringify({ at: o.now(), days }));
      } catch {
        // private browsing: asked again next time
      }
      return days;
    } catch {
      return before?.days ?? [];
    }
  };

  return { forecast: () => (asked ??= ask()) };
}
