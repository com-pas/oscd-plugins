import '@webcomponents/scoped-custom-element-registry';

import OscdDemoMaterialSymbols from './oscd-demo-material-symbols';
import { bindFakeHost } from './bind-fake-host';
// eslint-disable-next-line @nx/enforce-module-boundaries -- dev-only helpers outside the lib graph; main.ts is not the production entry
import { initThemePlayground } from '../../../libs/global/dev/theme-playground';
// eslint-disable-next-line @nx/enforce-module-boundaries -- dev-only; not the production entry
import { initFakeHostDocument } from '../../../libs/global/dev/fake-open-scd';

const DEV_TAG = 'oscd-demo-material-symbols-dev';

const target = document.getElementById('app');
if (!target) throw new Error('Missing app mount element');

if (import.meta.env?.DEV) {
  await initThemePlayground({
    relevantDocs: ['new-project-2.1.scd'],
    defaultDoc: 'new-project-2.1.scd',
  });
}

initFakeHostDocument(target);

if (!customElements.get(DEV_TAG)) {
  customElements.define(DEV_TAG, OscdDemoMaterialSymbols);
}

const plugin = document.createElement(DEV_TAG) as OscdDemoMaterialSymbols;
plugin.style.height = '100%';
target.appendChild(plugin);
bindFakeHost(plugin);
