# demo-material-symbols

Lit plugin. Production entry is `src/oscd-demo-material-symbols.ts`. The playground defines `oscd-demo-material-symbols-dev` from `src/main.ts` only.

The icon set is a separate chunk, `material-symbols.js`, loaded when the plugin opens. Do not inline dynamic imports in the Vite build. That would put the icon JSON into `index.js`.

`src/oscd-svg-icon.ts` is a copyable template. It imports only `lit` and `dompurify` and does not call `customElements.define`. The plugin registers it in `scopedElements`.
