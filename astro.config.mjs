import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://ishoka.mx',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap({ filter: (u) => !u.includes('/news/') && !u.endsWith('/404') })],
});
