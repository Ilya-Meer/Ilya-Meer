import { defineConfig } from 'astro/config';
import { satteri } from '@astrojs/markdown-satteri';
import { referencesLine } from './src/markdown/references.ts';

export default defineConfig({
  site: 'https://www.ilyameerovich.com',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  markdown: {
    processor: satteri({
      hastPlugins: [referencesLine()],
    }),
  },
});
