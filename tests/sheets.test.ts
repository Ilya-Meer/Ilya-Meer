import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ok = (coffee: string[][], tea: string[][]) =>
  new Response(
    JSON.stringify({ valueRanges: [{ values: coffee }, { values: tea }] }),
    { status: 200 }
  );

// fetchLogs memoises in a module-level promise, so each test imports a fresh copy.
const load = async () => {
  vi.resetModules();
  return import('../src/lib/sheets');
};

describe('fetchLogs', () => {
  beforeEach(() => {
    vi.stubEnv('SHEET_ID', 'sheet');
    vi.stubEnv('API_KEY', 'key');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  /** Run fetchLogs with the retry's wait skipped. */
  const settle = async <T>(promise: Promise<T>) => {
    const outcome = promise.then(
      (value) => ({ value }),
      (error: Error) => ({ error })
    );
    await vi.runAllTimersAsync();
    return outcome;
  };

  it('fails without credentials', async () => {
    vi.stubEnv('SHEET_ID', '');
    const { fetchLogs } = await load();
    await expect(fetchLogs()).rejects.toThrow('Missing SHEET_ID or API_KEY');
  });

  it('fails on a client error without retrying', async () => {
    const fetch = vi.fn(async () => new Response('', { status: 403 }));
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    await expect(fetchLogs()).rejects.toThrow('Sheets request failed: 403');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('retries once after a server error', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(ok([['a']], [['b']]));
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    expect(await settle(fetchLogs())).toEqual({
      value: { coffee: [['a']], tea: [['b']] },
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('retries once after a network error', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError('fetch failed'))
      .mockResolvedValueOnce(ok([['a']], [['b']]));
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    expect(await settle(fetchLogs())).toEqual({
      value: { coffee: [['a']], tea: [['b']] },
    });
  });

  /** A request that never answers, until its signal gives up on it. */
  const hang = (_url: string, init?: RequestInit) =>
    new Promise<Response>((_, reject) =>
      init?.signal?.addEventListener('abort', () => reject(init.signal!.reason))
    );

  it('gives up on a request that hangs, and retries it once', async () => {
    vi.useFakeTimers();
    const fetch = vi
      .fn()
      .mockImplementationOnce(hang)
      .mockResolvedValueOnce(ok([['a']], [['b']]));
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    expect(await settle(fetchLogs())).toEqual({
      value: { coffee: [['a']], tea: [['b']] },
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('fails the build, saying why, when the retry hangs too', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(hang);
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    const outcome = await settle(fetchLogs());
    expect(outcome).toHaveProperty(
      'error.message',
      'Sheets request timed out after 30s'
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('fails when the retry fails too', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn(async () => new Response('', { status: 503 }));
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    const outcome = await settle(fetchLogs());
    expect(outcome).toHaveProperty(
      'error.message',
      'Sheets request failed: 503'
    );
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('fails when a tab comes back empty', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ok([['a']], []))
    );
    const { fetchLogs, TEA_TAB } = await load();
    await expect(fetchLogs()).rejects.toThrow(
      `Sheet tab ${TEA_TAB} returned no rows`
    );
  });

  it('makes one request for both tabs, however often it is called', async () => {
    const fetch = vi.fn(async (_url: string) => ok([['a']], [['b']]));
    vi.stubGlobal('fetch', fetch);
    const { fetchLogs } = await load();
    const [first] = await Promise.all([fetchLogs(), fetchLogs()]);
    await fetchLogs();
    expect(fetch).toHaveBeenCalledTimes(1);
    const url = decodeURIComponent(String(fetch.mock.calls[0][0]));
    expect(url).toContain('ranges=Coffee_Log!A2:J');
    expect(url).toContain('ranges=Tea_Log!A2:K');
    expect(first).toEqual({ coffee: [['a']], tea: [['b']] });
  });
});
