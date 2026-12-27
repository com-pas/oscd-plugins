import DOMPurify from 'dompurify';
import { LitElement, css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

export function embeddedSvgMarkup(url: string): string | null {
  const value = url.trim();
  if (!value.toLowerCase().startsWith('data:')) return null;
  const comma = value.indexOf(',');
  if (comma === -1) return null;
  const header = value.slice(5, comma).toLowerCase();
  const mime = header.split(';', 1)[0]?.trim() ?? '';
  if (mime !== 'image/svg+xml') return null;
  const payload = value.slice(comma + 1);
  let markup: string;
  try {
    markup = header.includes(';base64')
      ? atob(payload)
      : decodeURIComponent(payload);
  } catch {
    return null;
  }
  return DOMPurify.sanitize(markup, { USE_PROFILES: { svg: true } });
}

/**
 * Icon for an OpenSCD plugin. Copy this file into the plugin and register the class
 * with `ScopedElementsMixin`. This module does not call `customElements.define`.
 *
 * A `data:image/svg+xml` URL, percent-encoded or base64, is sanitized and inlined,
 * so `currentColor` follows the host. `http:`, `https:`, a path starting with `/`,
 * and any other `data:` URL are shown as an image. The host sets the size.
 */
export class OscdSvgIcon extends LitElement {
  /**
   * Icon URL. SVG data URLs are inlined. Every other URL is passed to an img.
   */
  @property()
  src = '';

  static styles = css`
    :host {
      display: inline-block;
      line-height: 0;
      color: inherit;
    }

    svg,
    img {
      display: block;
      width: 100%;
      height: 100%;
    }
  `;

  override render() {
    if (!this.src.trim()) return nothing;
    const embedded = embeddedSvgMarkup(this.src);
    if (embedded !== null) return html`${unsafeHTML(embedded)}`;
    return html`<img src=${this.src} alt="" />`;
  }
}
