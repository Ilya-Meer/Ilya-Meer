import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import Analytics from '../src/components/Analytics.astro';

let container: AstroContainer;

beforeAll(async () => {
  container = await AstroContainer.create();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

// Netlify sets CONTEXT to production, deploy-preview or branch-deploy.
const renderWith = (context: string, websiteId: string) => {
  vi.stubEnv('CONTEXT', context);
  vi.stubEnv('UMAMI_WEBSITE_ID', websiteId);
  return container.renderToString(Analytics);
};

describe('Analytics', () => {
  it('adds the Umami script to production builds', async () => {
    const html = await renderWith('production', 'abc');
    expect(html).toContain('src="https://cloud.umami.is/script.js"');
    expect(html).toContain('data-website-id="abc"');
    expect(html).toMatch(/<script\b[^>]*\bdefer\b/);
  });

  it('adds nothing to preview and local builds', async () => {
    expect((await renderWith('deploy-preview', 'abc')).trim()).toBe('');
    expect((await renderWith('', 'abc')).trim()).toBe('');
  });

  it('adds nothing without a website ID', async () => {
    expect((await renderWith('production', '')).trim()).toBe('');
  });
});
