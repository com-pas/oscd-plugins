/**
 * Dev-only entry — loaded by `index.html` for `nx serve`.
 *
 * Production builds use `src/oscd-editor-subscriber-databinding.ts` directly
 * as the Vite lib entry (see `vite.config.ts`), so nothing in this file ends
 * up in `dist/apps/oscd-subscriber-databinding/index.js`. In particular, the
 * scoped-custom-element polyfill lives here (and in `vitest.setup.ts`) —
 * production hosts (OpenSCD / CoMPAS) are expected to load it globally.
 */
import '@webcomponents/scoped-custom-element-registry';

import OscdEditorSubscriberDatabinding from './oscd-editor-subscriber-databinding';
import { initializeNsdoc } from './foundation/nsdoc';
import { bindFakeHost } from './bind-fake-host';
// eslint-disable-next-line @nx/enforce-module-boundaries -- dev-only helpers outside the lib graph; main.ts is not the production entry
import { initThemePlayground } from '../../../libs/global/dev/theme-playground';
// eslint-disable-next-line @nx/enforce-module-boundaries -- dev-only; not the production entry
import { initFakeHostDocument } from '../../../libs/global/dev/fake-open-scd';

const DEV_TAG = 'oscd-editor-subscriber-databinding-dev';

const target = document.getElementById('app');
if (!target) throw new Error('Missing app mount element');

if (import.meta.env?.DEV) {
  await initThemePlayground({
    relevantDocs: [
      'new-project-1.scd',
      'new-project-2.scd',
      'new-project-2.1.scd',
      'subscriber-data-binding-goose.scd',
      'subscriber-data-binding-goose-with-desc.scd',
      'subscriber-data-binding-report-2.scd',
      'subscriber-data-binding-report-2_2.1.scd',
      'subscriber-data-binding-smv.scd',
      'subscriber-data-binding-smv-2.scd',
      'subscriber-data-binding-smv-with-desc.scd',
    ],
    defaultDoc: 'subscriber-data-binding-goose.scd',
  });
}

initFakeHostDocument(target);

if (!customElements.get(DEV_TAG)) {
  customElements.define(DEV_TAG, OscdEditorSubscriberDatabinding);
}

const plugin = document.createElement(
  DEV_TAG,
) as OscdEditorSubscriberDatabinding;
plugin.style.height = '100%';
// Seed nsdoc so the ExtRef list has label metadata to work with.
plugin.nsdoc = initializeNsdoc();
target.appendChild(plugin);
bindFakeHost(plugin);
