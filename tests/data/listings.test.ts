import { describe, expect, it, vi } from 'vitest';
import seed from '@/content/listings.json';
import { blank } from '@/core/listings/parse';
import { createDeviceDirectory } from '@/data/listings/device';
import { createServerDirectory } from '@/data/listings/server';

const memory = () => {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
};
const contact = { person: 'Ana', phone: '59170000000', wants: 'cover' as const };
const sent = { ...blank('mi-negocio', '2026-12-24'), name: 'Mi negocio', status: 'live' as const, plan: 'cover' as const, planUntil: '2099-01-01', stars: 3, boost: 3 };

describe('directory on the device', () => {
  const make = () => createDeviceDirectory({ storage: memory(), key: 'k', seed });
  it('starts with the houses of the brand', async () => expect(await make().live()).toHaveLength(3));
  it('a business cannot approve or push itself; the team can', async () => {
    const d = make();
    await d.submit(sent, contact);
    expect(await d.live()).toHaveLength(3);
    const entry = (await d.all())[0]!;
    expect(entry.listing).toMatchObject({ status: 'pending', plan: 'free', stars: 0, boost: 0, planUntil: '' });
    expect(entry.contact).toEqual(contact);
    await d.save({ ...entry, listing: { ...entry.listing, status: 'live' } });
    expect(await d.live()).toHaveLength(4);
    d.track('mi-negocio', 'views');
    d.track('mi-negocio', 'clicks');
    expect((await d.all())[0]).toMatchObject({ views: 1, clicks: 1 });
    await d.remove('mi-negocio');
    expect(await d.all()).toHaveLength(3);
  });
  it('survives a broken storage', async () => {
    const storage = memory();
    storage.setItem('k', '{broken');
    expect(await createDeviceDirectory({ storage, key: 'k', seed }).live()).toHaveLength(3);
  });
});

describe('directory on the server', () => {
  const make = (answer: (url: string, init: RequestInit) => [number, unknown]) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const [status, body] = answer(url, init);
      return new Response(status === 204 ? null : JSON.stringify(body), { status });
    });
    const storage = memory();
    const session = memory();
    const d = createServerDirectory({ url: 'https://x.test', key: 'anon', bucket: 'b', storage, cacheKey: 'c', session, sessionKey: 's', seed, fetch: fetch as unknown as typeof globalThis.fetch, now: () => 1000 });
    return { d, calls, session };
  };
  it('reads rows, and without connection the last ones known', async () => {
    let up = true;
    const { d } = make(() => (up ? [200, [{ id: 'a', name: 'A', status: 'live', plan: 'cover', plan_until: '2027-01-01', day: null }]] : [500, {}]));
    expect((await d.live())[0]).toMatchObject({ id: 'a', planUntil: '2027-01-01', day: '' });
    up = false;
    expect((await d.live())[0]!.planUntil).toBe('2027-01-01');
  });
  it('falls back to the houses of the brand on a first visit without connection', async () => {
    const { d } = make(() => [500, {}]);
    expect(await d.live()).toHaveLength(3);
  });
  it('stores the picture first and sends its address', async () => {
    const { d, calls } = make(() => [200, null]);
    await d.submit({ ...sent, photo: 'data:image/webp;base64,AAAA' }, contact);
    expect(calls.map((c) => c.url)).toEqual(['https://x.test/storage/v1/object/b/mi-negocio-1000.webp', 'https://x.test/rest/v1/rpc/submit_listing']);
    expect(JSON.parse(calls[1]!.init.body as string).listing.photo).toBe('https://x.test/storage/v1/object/public/b/mi-negocio-1000.webp');
  });
  it('tells the sender when it failed', async () => {
    const { d } = make(() => [400, {}]);
    await expect(d.submit(sent, contact)).rejects.toThrow();
  });
  it('lets in only the team', async () => {
    let admin = false;
    const { d, session } = make((url) => (url.includes('/auth/') ? [200, { access_token: 't', expires_in: 3600 }] : [200, admin]));
    expect(await d.signIn('a@b.c', 'x')).toBe(false);
    expect(d.locked()).toBe(true);
    admin = true;
    expect(await d.signIn('a@b.c', 'x')).toBe(true);
    expect(d.locked()).toBe(false);
    d.signOut();
    expect(session.getItem('s')).toBeNull();
    expect(d.locked()).toBe(true);
  });
  it('never writes the counters when the team saves', async () => {
    const { d, calls } = make(() => [204, null]);
    await d.save({ listing: sent, contact, views: 5, clicks: 2 });
    expect(JSON.parse(calls[1]!.init.body as string)).toEqual({ listing_id: 'mi-negocio', ...contact });
  });
});
