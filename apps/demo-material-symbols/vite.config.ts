/// <reference types="vitest" />
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';

const outDir = path.resolve(__dirname, '../../dist/apps/demo-material-symbols');

/** The release snapshot reads package.json next to index.js. */
function copyPublishFiles(): Plugin {
  return {
    name: 'copy-publish-files',
    apply: 'build',
    closeBundle() {
      for (const name of ['package.json', 'README.md', 'LICENSE', 'NOTICE']) {
        fs.copyFileSync(path.resolve(__dirname, name), path.join(outDir, name));
      }
    },
  };
}

/**
 * Virtualizer loads `./layouts/flow.js` only when no layout constructor is
 * passed. This plugin always passes `grid()`, so that import must not become
 * a runtime chunk. OpenSCD often cannot resolve sibling chunks.
 */
function dropUnusedVirtualizerLayout(): Plugin {
  const flowImport =
    "(await import('./layouts/flow.js'))\n                .FlowLayout";
  return {
    name: 'drop-unused-virtualizer-layout',
    transform(code, id) {
      const normalized = id.replaceAll('\\', '/');
      if (!normalized.includes('@lit-labs/virtualizer/Virtualizer.js')) return;
      if (!code.includes(flowImport)) {
        this.error(
          'Virtualizer flow import changed; the production bundle would emit flow.js',
        );
      }
      return code.replace(
        flowImport,
        '(await Promise.reject(new Error("A virtualizer layout is required")))',
      );
    },
  };
}

/** Hosts load index.js. The only sibling chunk is the icon set. */
function assertPluginChunks(): Plugin {
  return {
    name: 'assert-plugin-chunks',
    apply: 'build',
    generateBundle(_options, bundle) {
      const scripts = Object.keys(bundle).filter(name => name.endsWith('.js'));
      const expected = ['index.js', 'material-symbols.js'];
      const unexpected = scripts.filter(name => !expected.includes(name));
      if (unexpected.length > 0 || scripts.length !== expected.length) {
        this.error(
          `Expected ${expected.join(' and ')}, got ${scripts.join(', ') || '(none)'}`,
        );
      }
      const index = bundle['index.js'];
      if (index?.type !== 'chunk' || !index.code.includes('class ')) {
        this.error('index.js does not contain the plugin');
      }
      if (!/as default/.test(index.code) && !index.code.includes('export default')) {
        this.error('index.js does not export the plugin as default');
      }
      if (
        index.code.includes('./flow.js') ||
        index.code.includes('oscd-demo-material-symbols.js')
      ) {
        this.error('index.js still depends on an extra chunk');
      }
    },
  };
}

export default defineConfig(() => {
  const isVitest = Boolean(process.env.VITEST);

  return {
    root: __dirname,
    cacheDir: '../../node_modules/.vite/apps/demo-material-symbols',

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

    plugins: [
      dropUnusedVirtualizerLayout(),
      assertPluginChunks(),
      copyPublishFiles(),
      nxViteTsPaths(),
    ],

    resolve: {
      dedupe: ['lit', 'lit-html', 'lit-element', '@lit/reactive-element'],
    },

    esbuild: {
      target: 'es2022',
    },
    optimizeDeps: {
      exclude: ['@iconify-json/material-symbols'],
      esbuildOptions: {
        target: 'es2022',
      },
    },

    build: {
      target: 'es2022',
      outDir: '../../dist/apps/demo-material-symbols',
      assetsInlineLimit: 0,
      reportCompressedSize: true,
      commonjsOptions: {
        transformMixedEsModules: true,
      },
      rollupOptions: {
        // Vite's library default is "strict", which emits index.js as a
        // re-export facade once any chunk is split out. "false" drops the
        // default export. "allow-extension" keeps it on the real entry chunk.
        preserveEntrySignatures: 'allow-extension',
        output: {
          entryFileNames: 'index.js',
          chunkFileNames(chunkInfo) {
            if (chunkInfo.name === 'material-symbols') {
              return 'material-symbols.js';
            }
            return '[name].js';
          },
          manualChunks(id) {
            const normalized = id.replaceAll('\\', '/');
            if (
              normalized.includes('@iconify-json/material-symbols/icons.json')
            ) {
              return 'material-symbols';
            }
          },
          // Library mode leaves this false, which also wraps the entry.
          hoistTransitiveImports: true,
          // The icon set stays a sibling of index.js. Inlining dynamic
          // imports would put the 8.5 MB JSON into index.js.
          inlineDynamicImports: false,
        },
      },
      lib: {
        entry: 'src/oscd-demo-material-symbols.ts',
        formats: ['es'],
        fileName: 'index',
      },
    },

    test: {
      globals: true,
      setupFiles: ['src/vitest.setup.ts'],
      server: {
        deps: {
          inline: ['dompurify', '@iconify/utils', '@lit-labs/virtualizer'],
        },
      },
      environment: 'jsdom',
      cache: {
        dir: '../../node_modules/.vitest',
      },
      include: ['src/**/*.spec.ts'],
      reporters: ['default'],
      coverage: {
        reportsDirectory: '../../coverage/apps/demo-material-symbols',
        provider: 'v8',
      },
    },
  };
});
