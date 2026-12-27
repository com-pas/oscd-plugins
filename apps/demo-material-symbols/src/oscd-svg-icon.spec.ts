import { describe, expect, it } from 'vitest';

import { OscdSvgIcon, embeddedSvgMarkup } from './oscd-svg-icon';

function dataUrl(markup: string, base64 = false): string {
  if (!base64) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  }
  return `data:image/svg+xml;base64,${btoa(markup)}`;
}

describe('oscd-svg-icon', () => {
  // The polyfill only allows `new` for a constructor registered on the global registry.
  customElements.define('oscd-svg-icon-spec', OscdSvgIcon);

  const markup =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>alert(1)</script><path fill="currentColor" d="M1 1"/></svg>';

  it('embeds an svg data url and strips script', () => {
    const clean = embeddedSvgMarkup(dataUrl(markup));
    expect(clean).toContain('<svg');
    expect(clean).toContain('currentColor');
    expect(clean?.toLowerCase()).not.toContain('<script');
    expect(embeddedSvgMarkup(dataUrl(markup, true))?.toLowerCase()).not.toContain(
      '<script',
    );
  });

  it('leaves http, https, root paths, and other data urls alone', () => {
    expect(embeddedSvgMarkup('https://example.com/icon.svg')).toBeNull();
    expect(embeddedSvgMarkup('http://example.com/icon.svg')).toBeNull();
    expect(embeddedSvgMarkup('/icons/edit.svg')).toBeNull();
    expect(embeddedSvgMarkup('data:image/png;base64,aaaa')).toBeNull();
  });

  it('does not register a global custom element', () => {
    expect(customElements.get('oscd-svg-icon')).toBeUndefined();
  });

  it('renders an embedded svg or an img from src', async () => {
    const embedded = new OscdSvgIcon();
    embedded.src = dataUrl(markup);
    document.body.append(embedded);
    await embedded.updateComplete;
    expect(embedded.shadowRoot?.querySelector('svg')).toBeTruthy();
    expect(embedded.shadowRoot?.querySelector('script')).toBeNull();
    expect(embedded.shadowRoot?.querySelector('img')).toBeNull();

    const image = new OscdSvgIcon();
    image.src = 'https://example.com/icon.svg';
    document.body.append(image);
    await image.updateComplete;
    expect(image.shadowRoot?.querySelector('svg')).toBeNull();
    expect(image.shadowRoot?.querySelector('img')?.getAttribute('src')).toBe(
      'https://example.com/icon.svg',
    );
  });
});
