// Installs the service worker (dist/sw.js) so the site can be read offline.
// Base.astro calls this in production builds only.

async function register(win: Window): Promise<void> {
  try {
    await win.navigator.serviceWorker.register('/sw.js');
  } catch (error) {
    // The site works the same online without it; only offline reading is lost.
    console.warn('Offline reading is unavailable:', error);
  }
}

/**
 * Registers once the page has finished loading, so the worker's downloads
 * don't compete with the page's own images and fonts.
 */
export async function registerServiceWorker(
  win: Window = window
): Promise<void> {
  if (!('serviceWorker' in win.navigator)) return;
  if (win.document.readyState === 'complete') return register(win);
  win.addEventListener('load', () => register(win), { once: true });
}
