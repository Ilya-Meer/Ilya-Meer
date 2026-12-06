import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { referencesLine } from './src/markdown/references.ts';
import codeTheme from './src/styles/shiki-theme.json' with { type: 'json' };

export default defineConfig({
  site: 'https://www.ilyameerovich.com',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  markdown: {
    shikiConfig: {
      theme: codeTheme,
    },
    processor: satteri({
      hastPlugins: [referencesLine()],
    }),
  },
});
