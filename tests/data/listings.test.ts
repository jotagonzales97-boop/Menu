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
  const options = { key: 'k', accountKey: 'me', answersKey: 'answers', countryCode: '591', seed };
  const make = () => createDeviceDirectory({ storage: memory(), ...options });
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
    await d.remove(entry.listing);
    expect(await d.all()).toHaveLength(3);
  });
  it('a correction changes nothing until the team closes it, and a blocked number cannot send anything else', async () => {
    const d = make();
    await d.submit(sent, contact);
    const entry = (await d.all())[0]!;
    await d.save({ ...entry, listing: { ...entry.listing, status: 'live' } });
    const ask = { id: 'pedido', kind: 'edit' as const, person: 'Ana', phone: contact.phone, note: '', proposal: { ...entry.listing, name: 'Otro nombre' }, sentAt: '2026-12-24' };
    await d.ask('mi-negocio', ask);
    expect((await d.live()).find((l) => l.id === 'mi-negocio')!.name).toBe('Mi negocio');
    expect((await d.all())[0]!.asks).toEqual([ask]);
    await d.dismiss('mi-negocio', 'pedido');
    expect((await d.all())[0]!.asks).toEqual([]);
    await d.save({ ...entry, listing: { ...entry.listing, status: 'blocked' } });
    await expect(d.submit({ ...sent, id: 'otro' }, contact)).rejects.toThrow('blocked');
    await expect(d.ask('me-gusta-cafe', ask)).rejects.toThrow('blocked');
    await d.submit({ ...sent, id: 'otro' }, { ...contact, phone: '59170000009' });
    expect(await d.live()).toHaveLength(3);
  });
  it('survives a broken storage', async () => {
    const storage = memory();
    storage.setItem('k', '{broken');
    expect(await createDeviceDirectory({ storage, key: 'k', accountKey: 'me', answersKey: 'answers', countryCode: '591', seed }).live()).toHaveLength(3);
  });
});

/** A server that knows the team. */
const admin = (url: string): [number, unknown] => (url.includes('/auth/') ? [200, { access_token: 't', refresh_token: 'r', expires_in: 3600 }] : url.includes('is_admin') ? [200, true] : [200, null]);
const signed = async (d: { signIn(a: string, b: string): Promise<boolean> }) => expect(await d.signIn('a@b.c', 'x')).toBe(true);

describe('a business on this device', () => {
  const make = () => createDeviceDirectory({ storage: memory(), key: 'k', accountKey: 'me', answersKey: 'answers', countryCode: '591', seed });

  it('sees what carries its phone, drafts included, which the team and the public do not', async () => {
    const d = make();
    await expect(d.saveDraft(sent)).rejects.toThrow();
    await d.enter({ name: 'Ana', phone: '70000000' });
    expect(await d.mine()).toEqual([]);
    await d.saveDraft(sent);
    expect((await d.mine()).map((l) => l.status)).toEqual(['draft']);
    expect(await d.all()).toHaveLength(3);
    // sending it does not leave the draft behind
    await d.submit(sent, contact);
    expect((await d.mine()).map((l) => l.status)).toEqual(['pending']);
    d.leave();
    expect(d.account()).toBeNull();
    expect(await d.mine()).toEqual([]);
  });

  it('keeps one answer about each thing, and counts who goes', async () => {
    const d = make();
    expect(d.answerOf('fiesta')).toBeNull();
    await d.setAnswer('fiesta', 'yes', 'Luis');
    expect(await d.going('fiesta')).toBe(1);
    await d.setAnswer('fiesta', 'no', 'Luis');
    expect(await d.going('fiesta')).toBe(0);
    expect(await d.guests('fiesta')).toEqual([{ name: 'Luis', answer: 'no' }]);
    await d.setAnswer('fiesta', null, '');
    expect(await d.guests('fiesta')).toEqual([]);
  });
});

describe('directory on the server', () => {
  const make = (answer: (url: string, init: RequestInit) => [number, unknown], now = () => 1000) => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const [status, body] = answer(url, init);
      return new Response(status === 204 ? null : JSON.stringify(body), { status });
    });
    const storage = memory();
    const session = memory();
    const d = createServerDirectory({ url: 'https://x.test', key: 'anon', bucket: 'b', storage, cacheKey: 'c', session, sessionKey: 's', accountKey: 'me', answersKey: 'answers', seed, fetch: fetch as unknown as typeof globalThis.fetch, now });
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
    const { d, session } = make((url) => (url.includes('/auth/') ? [200, { access_token: 't', refresh_token: 'r', expires_in: 3600 }] : [200, admin]));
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
    const { d, calls } = make(admin);
    await signed(d);
    calls.length = 0;
    await d.save({ listing: sent, contact, note: 'n', asks: [], views: 5, clicks: 2 });
    expect(JSON.parse(calls[1]!.init.body as string)).toEqual({ listing_id: 'mi-negocio', ...contact, note: 'n' });
  });
  it('says so when the sender is blocked', async () => {
    const { d } = make(() => [400, { code: 'P0001', message: 'blocked' }]);
    await expect(d.submit(sent, contact)).rejects.toThrow(/^blocked$/);
  });
  it('renews the session of the team before it runs out, once', async () => {
    let time = 0;
    const { d, calls } = make((url) => (url.includes('/auth/') ? [200, { access_token: url.includes('refresh') ? 'new' : 't', refresh_token: 'r', expires_in: 3600 }] : url.includes('is_admin') ? [200, true] : [200, []]), () => time);
    await signed(d);
    time = 3_590_000;
    await Promise.all([d.all(), d.all()]);
    expect(calls.filter((c) => c.url.includes('refresh_token'))).toHaveLength(1);
    expect((calls.at(-1)!.init.headers as Record<string, string>).Authorization).toBe('Bearer new');
    expect(d.locked()).toBe(false);
  });
  it('deletes the picture together with the listing, but never one from elsewhere', async () => {
    const { d, calls } = make(admin);
    await signed(d);
    calls.length = 0;
    await d.remove({ ...sent, photo: 'https://x.test/storage/v1/object/public/b/mi-negocio-1.webp' });
    await d.remove({ ...sent, photo: 'cafe' });
    expect(calls.map((c) => c.url)).toEqual(['https://x.test/storage/v1/object/b/mi-negocio-1.webp', 'https://x.test/rest/v1/listings?id=eq.mi-negocio', 'https://x.test/rest/v1/listings?id=eq.mi-negocio']);
  });
  it('brings the requests with each listing', async () => {
    const { d } = make((url) => (url.includes('select=*,') ? [200, [{ id: 'a', name: 'A', listing_private: [{ note: 'n' }], listing_asks: [{ id: 'p', kind: 'remove', sent_at: '2026-12-24T10:00:00Z' }] }]] : admin(url)));
    await signed(d);
    expect((await d.all())[0]).toMatchObject({ note: 'n', asks: [{ id: 'p', kind: 'remove', sentAt: '2026-12-24' }] });
  });
});
