/// <reference types="vitest" />
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
// eslint-disable-next-line @nx/enforce-module-boundaries -- build-only copy step; not the production plugin entry
import { copyPluginPackageFiles } from '../../libs/global/vite/copy-plugin-package-files';

/**
 * `@openscd/scl-lib` fetches `../foundation/nsd.json` via `new URL('../foundation/nsd.json', import.meta.url)`.
 * When Vite pre-bundles the package, it rewrites `import.meta.url` onto the
 * deps-cache path where that JSON does not exist, and the dev/preview server
 * returns the SPA HTML fallback (`<!doctype html>...`) with the wrong
 * content-type. This middleware short-circuits requests whose URL ends in
 * `foundation/nsd.json` and serves the real file from `node_modules`.
 */
const sclLibNsdJson = path.resolve(
  __dirname,
  '../../node_modules/@openscd/scl-lib/dist/foundation/nsd.json',
);

function serveSclLibNsdJson(): Plugin {
  const sendNsd = (
    req: { url?: string },
    res: {
      setHeader: (k: string, v: string) => void;
      end: (b: string | Buffer) => void;
    },
    next: () => void,
  ) => {
    const url = req.url?.split('?')[0] ?? '';
    if (!url.includes('foundation/nsd.json')) {
      next();
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(fs.readFileSync(sclLibNsdJson));
  };

  return {
    name: 'serve-scl-lib-nsd-json',
    configureServer(server) {
      server.middlewares.use(sendNsd);
    },
    configurePreviewServer(server) {
      server.middlewares.use(sendNsd);
    },
  };
}

export default defineConfig(() => {
  const isVitest = Boolean(process.env.VITEST);

  return {
    root: __dirname,
    cacheDir: '../../node_modules/.vite/apps/oscd-subscriber-databinding',

    server: {
      ...(isVitest
        ? {}
        : {
            port: 4201,
            strictPort: false,
            host: 'localhost',
          }),
      fs: {
        allow: [path.resolve(__dirname, '../..')],
      },
    },

    preview: {
      port: 4301,
      strictPort: false,
      host: 'localhost',
    },

    plugins: [serveSclLibNsdJson(), nxViteTsPaths(), copyPluginPackageFiles()],

    resolve: {
      // Nested Lit 2 vs Lit 3 across transitive deps (older MWC, older
      // scl-lib, etc.) - dedupe so the plugin uses one Lit runtime and
      // ReactiveElement identity checks (`instanceof`) actually work.
      dedupe: ['lit', 'lit-html', 'lit-element', '@lit/reactive-element'],
    },

    // scl-lib uses top-level await (`await fetch(nsd.json)`). Vite's default
    // optimizeDeps target (chrome87) cannot parse TLA. Serve and build must
    // both be es2022+. Do NOT prebundle scl-lib: prebundling rewrites
    // `import.meta.url` so the JSON 404s (see serveSclLibNsdJson above).
    esbuild: {
      target: 'es2022',
    },
    optimizeDeps: {
      exclude: ['@openscd/scl-lib', '@omicronenergy/oscd-scl-dialogs'],
      esbuildOptions: {
        target: 'es2022',
      },
    },

    build: {
      target: 'es2022',
      outDir: '../../dist/apps/oscd-subscriber-databinding',
      // Attempt to emit nsd.json as a sibling asset. Vite currently still
      // inlines it as base64 into `index.js` regardless, which is why the
      // bundle is ~7 MB. That is acceptable for now; the plugin remains a
      // single file the host can load with `import(url)`.
      assetsInlineLimit: 0,
      reportCompressedSize: true,
      commonjsOptions: {
        transformMixedEsModules: true,
      },
      rollupOptions: {
        output: {
          entryFileNames: 'index.js',
          assetFileNames: (assetInfo: { name?: string }) =>
            assetInfo.name || '[name]-[hash][extname]',
          // `@lit-labs/virtualizer` uses a dynamic import for its `flow`
          // module; without inlining Vite emits a sibling `flow-*.js`
          // chunk, and OpenSCD's `import(pluginSrc)` cannot always resolve
          // that relative URL depending on how the host mounts the plugin.
          // Inlining keeps the plugin a single self-contained ES module.
          inlineDynamicImports: true,
        },
      },
      lib: {
        entry: 'src/oscd-editor-subscriber-databinding.ts',
        formats: ['es'],
        fileName: 'index',
      },
    },

    test: {
      globals: true,
      setupFiles: ['src/vitest.setup.ts'],
      // Vitest must transform these packages instead of loading broken
      // native ESM (extensionless imports, top-level await, etc.).
      server: {
        deps: {
          inline: [
            '@openscd/scl-lib',
            '@openscd/oscd-api',
            '@omicronenergy/oscd-scl-dialogs',
            '@omicronenergy/oscd-ui',
            '@open-wc/scoped-elements',
            '@lit-labs/virtualizer',
          ],
        },
      },
      environment: 'jsdom',
      cache: {
        dir: '../../node_modules/.vitest',
      },
      include: ['src/**/*.spec.ts'],
      reporters: ['default'],
      coverage: {
        reportsDirectory: '../../coverage/apps/oscd-subscriber-databinding',
        provider: 'v8',
      },
    },
  };
});
