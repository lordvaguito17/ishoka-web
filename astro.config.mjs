import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://ishoka.mx',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap({ filter: (u) => !u.endsWith('/404') && !/store\/(flexible)$/.test(u) })],
});
