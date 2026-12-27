// eslint-disable-next-line @nx/enforce-module-boundaries -- playground-only; not the production entry
import {
  fakeHostProps,
  subscribeFakeHost,
} from '../../../libs/global/dev/fake-host-props';
import type OscdDemoMaterialSymbols from './oscd-demo-material-symbols';

/** Push the fake-host document onto the plugin. The plugin does not edit it. */
export function bindFakeHost(plugin: OscdDemoMaterialSymbols): () => void {
  return subscribeFakeHost(() => {
    if (fakeHostProps.doc) plugin.doc = fakeHostProps.doc;
  });
}
