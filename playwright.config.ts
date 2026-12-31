import { defineConfig } from '@playwright/test'

// Sert le site assemblé comme Pages : llms.txt, dist/, playground/, examples/.
export default defineConfig({
  testDir: 'test/browser',
  use: { baseURL: 'http://127.0.0.1:4173' },
  webServer: {
    command: 'pnpm build && mkdir -p _site/dist _site/playground _site/examples && cp llms.txt CNAME _site/ && cp -R dist/. _site/dist/ && cp -R playground/. _site/playground/ && cp -R examples/. _site/examples/ && python3 -m http.server 4173 --directory _site',
    url: 'http://127.0.0.1:4173/playground/',
    reuseExistingServer: !process.env.CI,
  },
})
