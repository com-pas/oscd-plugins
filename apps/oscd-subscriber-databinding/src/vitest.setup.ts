import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import '@webcomponents/scoped-custom-element-registry';

/**
 * jsdom has no Vite middleware, so `@openscd/scl-lib`'s
 * `await fetch(new URL('../foundation/nsd.json', import.meta.url))` would fail.
 * Intercept the request and serve the real NSD JSON from node_modules.
 * Any other fetch falls through to the underlying implementation.
 */
const require = createRequire(import.meta.url);
const originalFetch = globalThis.fetch.bind(globalThis);

globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const url =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.href
        : input.url;
  if (url.includes('nsd.json')) {
    const nsdPath = require.resolve(
      '@openscd/scl-lib/dist/foundation/nsd.json',
    );
    return new Response(readFileSync(nsdPath, 'utf8'), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return originalFetch(input, init);
}) as typeof fetch;

/**
 * happy-dom / jsdom share a single window across tests, and the plugin's
 * `ScopedElementsMixin` registers helper elements globally as well. Wrap
 * `customElements.define` so duplicate definitions across test files don't
 * throw `A custom element with name "…" has already been defined`.
 */
const define = window.customElements.define.bind(window.customElements);
window.customElements.define = (name, ctor, options) => {
  if (customElements.get(name)) return;
  try {
    define(name, ctor, options);
  } catch {
    // already registered in this window
  }
};
