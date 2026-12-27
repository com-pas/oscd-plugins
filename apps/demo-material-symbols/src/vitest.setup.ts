import '@webcomponents/scoped-custom-element-registry';

const define = window.customElements.define.bind(window.customElements);
window.customElements.define = (name, ctor, options) => {
  if (customElements.get(name)) return;
  try {
    define(name, ctor, options);
  } catch {
    // already registered in this jsdom window
  }
};
