// Runs the service worker template against a pretend browser: fake caches,
// a fake network and hand-made events, so each handler can be checked here
// instead of in Chrome.
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

const ORIGIN = 'https://www.ilyameerovich.com';
const PRECACHE = ['/', '/carrier/', '/404.html'];
const template = readFileSync(
  new URL('../src/sw/sw-template.js', import.meta.url),
  'utf8'
);

type Handler = (event: any) => void;

/** Install the worker in a pretend browser that already has these caches. */
function load(existingCaches: string[] = []) {
  const handlers: Record<string, Handler> = {};
  const log: string[] = [];
  const stores = new Map<string, Map<string, Response>>(
    existingCaches.map((name) => [name, new Map()])
  );

  const key = (request: Request | string, ignoreSearch = false) => {
    const url = new URL(
      typeof request === 'string' ? request : request.url,
      ORIGIN
    );
    if (ignoreSearch) url.search = '';
    return url.href;
  };
  const store = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    return stores.get(name)!;
  };
  const cache = (name: string) => ({
    addAll: async (urls: string[]) => {
      log.push(`addAll ${urls.join(' ')}`);
      for (const url of urls)
        store(name).set(key(url), new Response(`saved ${url}`));
    },
    put: async (request: Request, response: Response) =>
      void store(name).set(key(request), response),
    match: async (
      request: Request | string,
      options?: { ignoreSearch?: boolean }
    ) => store(name).get(key(request, options?.ignoreSearch)),
  });
  const caches = {
    open: async (name: string) => cache(name),
    keys: async () => [...stores.keys()],
    // Like the real one, finishes a moment after it's called.
    delete: async (name: string) => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      log.push(`delete ${name}`);
      return stores.delete(name);
    },
  };
  const self = {
    addEventListener: (type: string, handler: Handler) =>
      (handlers[type] = handler),
    skipWaiting: async () => void log.push('skipWaiting'),
    clients: { claim: async () => void log.push('claim') },
    location: { origin: ORIGIN },
  };
  const network = vi.fn<(request: Request) => Promise<Response>>();

  const code = template
    .replace('__VERSION__', 'test')
    .replace('__PRECACHE__', JSON.stringify(PRECACHE));
  new Function('self', 'caches', 'fetch', code)(self, caches, network);

  /** Fire an event; returns what the handler passed to respondWith and waitUntil. */
  const dispatch = async (type: string, fields: object = {}) => {
    const waits: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    handlers[type]({
      ...fields,
      waitUntil: (promise: Promise<unknown>) => waits.push(promise),
      respondWith: (promise: Promise<Response>) => (response = promise),
    });
    const settled = response && (await response);
    await Promise.all(waits);
    return { response: settled, waits };
  };

  const saved = (cacheName: string, url: string) =>
    store(cacheName).get(key(url));
  const savePage = (url: string, body: string) =>
    store('site-test').set(key(url), new Response(body));
  return {
    dispatch,
    log,
    network,
    saved,
    savePage,
    cacheNames: () => [...stores.keys()],
  };
}

// Request's mode is read-only and can't be 'navigate' when built by hand, so fake it.
const navigate = (path: string) => ({
  request: Object.defineProperty(new Request(new URL(path, ORIGIN)), 'mode', {
    value: 'navigate',
  }),
});
const asset = (url: string) => ({ request: new Request(new URL(url, ORIGIN)) });

describe('install', () => {
  it("saves the precache list into this version's cache, then takes over", async () => {
    const worker = load();
    await worker.dispatch('install');
    expect(worker.log).toEqual([`addAll ${PRECACHE.join(' ')}`, 'skipWaiting']);
    expect(worker.cacheNames()).toEqual(['site-test']);
  });
});

describe('activate', () => {
  const oldCaches = [
    'site-0123456789ab',
    'workbox-precache-v2-https://www.ilyameerovich.com/',
    'gatsby-runtime-ilyameerovich',
  ];

  it('makes the browser wait for it', async () => {
    const worker = load(['site-test', ...oldCaches]);
    const { waits } = await worker.dispatch('activate');
    expect(waits, 'activate should call event.waitUntil once').toHaveLength(1);
  });

  it("deletes every cache but this version's, including the old Gatsby ones", async () => {
    const worker = load(['site-test', ...oldCaches]);
    await worker.dispatch('activate');
    expect(worker.cacheNames()).toEqual(['site-test']);
  });

  it('takes control of open pages once the old caches are gone', async () => {
    const worker = load(['site-test', ...oldCaches]);
    await worker.dispatch('activate');
    expect(worker.log.at(-1)).toBe('claim');
    expect(
      worker.log.filter((entry) => entry.startsWith('delete'))
    ).toHaveLength(3);
  });
});

describe('fetch', () => {
  it('gets pages from the network when online, and saves them', async () => {
    const worker = load();
    worker.network.mockResolvedValue(new Response('fresh'));
    const { response } = await worker.dispatch('fetch', navigate('/carrier/'));
    expect(await response!.text()).toBe('fresh');
    expect(await worker.saved('site-test', '/carrier/')!.text()).toBe('fresh');
  });

  it('serves the saved page when offline, ignoring a query string', async () => {
    const worker = load();
    worker.savePage('/carrier/', 'saved carrier');
    worker.network.mockRejectedValue(new TypeError('offline'));
    const { response } = await worker.dispatch(
      'fetch',
      navigate('/carrier/?utm_source=x')
    );
    expect(await response!.text()).toBe('saved carrier');
  });

  it('serves the saved 404 page for a page it never saved, when offline', async () => {
    const worker = load();
    worker.savePage('/404.html', 'not found');
    worker.network.mockRejectedValue(new TypeError('offline'));
    const { response } = await worker.dispatch('fetch', navigate('/nope/'));
    expect(await response!.text()).toBe('not found');
  });

  it('serves /_astro/ files from the cache without asking the network', async () => {
    const worker = load();
    worker.savePage('/_astro/a.css', 'saved css');
    const { response } = await worker.dispatch('fetch', asset('/_astro/a.css'));
    expect(await response!.text()).toBe('saved css');
    expect(worker.network).not.toHaveBeenCalled();
  });

  it('saves a photo the first time it is viewed', async () => {
    const worker = load();
    worker.network.mockResolvedValue(new Response('photo'));
    await worker.dispatch('fetch', asset('/_astro/a.webp'));
    expect(worker.saved('site-test', '/_astro/a.webp')).toBeDefined();
  });

  it("leaves other sites' requests alone", async () => {
    const worker = load();
    const { response } = await worker.dispatch(
      'fetch',
      asset('https://cloud.umami.is/script.js')
    );
    expect(response).toBeUndefined();
  });
});
