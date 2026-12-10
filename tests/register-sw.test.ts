import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from '../src/scripts/register-sw';

/** A pretend window: just the parts registerServiceWorker touches. */
function fakeWindow({
  readyState = 'loading',
  supported = true,
  register = vi.fn(async () => ({})),
} = {}) {
  const listeners: Record<string, () => unknown> = {};
  const win = {
    document: { readyState },
    navigator: supported ? { serviceWorker: { register } } : {},
    addEventListener: (type: string, listener: () => unknown) =>
      (listeners[type] = listener),
  };
  return {
    win: win as unknown as Window,
    register,
    load: () => listeners.load?.(),
  };
}

describe('registerServiceWorker', () => {
  it('waits for the page to finish loading', async () => {
    const { win, register } = fakeWindow();
    registerServiceWorker(win);
    expect(register).not.toHaveBeenCalled();
  });

  it('registers /sw.js once the page has loaded', async () => {
    const { win, register, load } = fakeWindow();
    registerServiceWorker(win);
    await load();
    expect(register).toHaveBeenCalledExactlyOnceWith('/sw.js');
  });

  it('registers straight away if the page has already loaded', async () => {
    const { win, register } = fakeWindow({ readyState: 'complete' });
    await registerServiceWorker(win);
    expect(register).toHaveBeenCalledExactlyOnceWith('/sw.js');
  });

  it('does nothing, quietly, in browsers without service workers', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const readyState of ['loading', 'complete']) {
      const { win, load } = fakeWindow({ readyState, supported: false });
      await registerServiceWorker(win);
      await load();
    }
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('logs a failed registration instead of throwing: the site still works online', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const register = vi.fn(async () => {
      throw new Error('blocked');
    });
    const { win } = fakeWindow({ readyState: 'complete', register });
    await expect(registerServiceWorker(win)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
