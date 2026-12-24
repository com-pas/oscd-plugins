import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/**
 * Copy the files a published plugin needs beside `index.js`:
 * `README.md`, `NOTICE` when present, and the repo `LICENSE`.
 * `package.json` is copied by `nxViteTsPaths`, not here.
 * A missing README or NOTICE is skipped.
 * `main.yml` publishes the whole `dist/apps/<plugin>` folder as the snapshot.
 */
export function copyPluginPackageFiles(): Plugin {
  let appRoot = '';
  let outDir = '';

  return {
    name: 'copy-plugin-package-files',
    apply: 'build',
    configResolved(config) {
      appRoot = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      copyIfExists(path.join(appRoot, 'README.md'), path.join(outDir, 'README.md'));
      copyIfExists(path.join(appRoot, 'NOTICE'), path.join(outDir, 'NOTICE'));

      // Apps live in apps/<plugin>, so the shared license is two levels up.
      copyRequired(
        path.resolve(appRoot, '../..', 'LICENSE'),
        path.join(outDir, 'LICENSE'),
      );
    },
  };
}

function copyRequired(source: string, destination: string): void {
  if (!existsSync(source)) {
    throw new Error(`copy-plugin-package-files: missing ${source}`);
  }
  cpSync(source, destination);
}

function copyIfExists(source: string, destination: string): void {
  if (!existsSync(source)) {
    return;
  }
  cpSync(source, destination);
}
