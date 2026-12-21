import { cpSync, existsSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/**
 * Copy the files a published plugin needs beside `index.js`:
 * `package.json`, `README.md`, `NOTICE` when present, `img/` without
 * diagram sources, and the repo `LICENSE`.
 * A missing README, NOTICE, or `img/` is skipped.
 * List `img` in `package.json` `files` when that folder exists.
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
      copyRequired(path.join(appRoot, 'package.json'), path.join(outDir, 'package.json'));
      copyIfExists(path.join(appRoot, 'README.md'), path.join(outDir, 'README.md'));
      copyIfExists(path.join(appRoot, 'NOTICE'), path.join(outDir, 'NOTICE'));

      const imgDir = path.join(appRoot, 'img');
      if (existsSync(imgDir)) {
        cpSync(imgDir, path.join(outDir, 'img'), {
          recursive: true,
          filter: (source) => path.extname(source) !== '.drawio',
        });
      }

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
