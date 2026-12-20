import { defineConfig } from 'astro/config';

// GitHub Pages project site: https://birdyprein.github.io/study/
// Local dev/preview is served from http://127.0.0.1:4321/study/
export default defineConfig({
  site: 'https://birdyprein.github.io',
  base: '/study/',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});
