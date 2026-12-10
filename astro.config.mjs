import { defineConfig, fontProviders } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { referencesLine } from './src/markdown/references.ts';
import { serviceWorker } from './src/sw/integration.ts';
import codeTheme from './src/styles/shiki-theme.json' with { type: 'json' };

// IBM Plex, Latin subset, self-hosted (licence in public/fonts/OFL.txt).
// Astro writes the @font-face rules and a size-matched fallback for each
// family, so text keeps its layout if a font arrives late.
const plex = (name, cssVariable, fallbacks, faces) => ({
  provider: fontProviders.local(),
  name,
  cssVariable,
  fallbacks,
  display: 'swap',
  options: {
    variants: faces.map(([file, weight, style = 'normal']) => ({
      src: [`./src/assets/fonts/${file}.woff2`],
      weight,
      style,
    })),
  },
});

export default defineConfig({
  site: 'https://www.ilyameerovich.com',
  trailingSlash: 'always',
  // Writes dist/sw.js after each build, for offline reading.
  integrations: [serviceWorker()],
  build: {
    format: 'directory',
  },
  fonts: [
    plex(
      'IBM Plex Sans',
      '--sans',
      ['system-ui', 'sans-serif'],
      [
        ['plex-sans-400', 400],
        ['plex-sans-500', 500],
        ['plex-sans-400-italic', 400, 'italic'],
      ]
    ),
    plex(
      'IBM Plex Serif',
      '--serif',
      ['Georgia', 'serif'],
      [
        ['plex-serif-400', 400],
        ['plex-serif-500', 500],
        ['plex-serif-400-italic', 400, 'italic'],
      ]
    ),
    plex(
      'IBM Plex Mono',
      '--mono',
      ['ui-monospace', 'monospace'],
      [
        ['plex-mono-400', 400],
        ['plex-mono-500', 500],
      ]
    ),
  ],
  markdown: {
    shikiConfig: {
      theme: codeTheme,
    },
    processor: satteri({
      hastPlugins: [referencesLine()],
    }),
  },
});
