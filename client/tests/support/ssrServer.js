import { createServer } from 'vite'

// A Vite server for render tests: loads JSX through Vite's SSR loader (no browser needed).
// It must not touch the dev server's dependency cache. A plain createServer() uses
// node_modules/.vite and starts pre-bundling deps; closing it mid-run left deps_temp_* folders and
// swapped node_modules/.vite/deps under a running `npm run dev`, whose lazy imports
// (pdf-lib, via src/pages/admin/utils/pdf.js) then failed with "504 Outdated Optimize Dep".
// So: its own cache folder, and no dependency discovery (SSR doesn't use the optimized deps).
export function createSsrServer(root) {
  return createServer({
    root,
    logLevel: 'silent',
    appType: 'custom',
    cacheDir: 'node_modules/.vite-tests',
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
}
