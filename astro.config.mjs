import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://www.ilyameerovich.com',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});
