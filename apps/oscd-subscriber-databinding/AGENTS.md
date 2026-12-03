# oscd-subscriber-databinding

Lit plugin (`static styles` in the bundle). Production entry is `src/oscd-editor-subscriber-databinding.ts`. The playground defines `oscd-editor-subscriber-databinding-dev` from `src/main.ts` only.

The production bundle does not include `@webcomponents/scoped-custom-element-registry`. The host loads that polyfill. `main.ts` and `vitest.setup.ts` import it for the playground and tests.

Subscribe and unsubscribe go through `@openscd/scl-lib` and dispatch EditV2. The playground applies those edits in `libs/global/dev/apply-edit.ts`.

Colors use `--md-sys-color-*`, mapped from `--oscd-plugin-internal-*` in `oscd-editor-subscriber-databinding.ts`. Do not set `--oscd-*` in the plugin.
