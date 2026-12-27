/**
 * OpenSCD plugin that browses Material Symbols and copies a data URL.
 *
 * The host imports this bundle and calls `customElements.define(tag, mod.default)`.
 * This module does not bundle the scoped-custom-element polyfill. The dev entry
 * and the Vitest setup load it.
 */
import type { IconifyJSON } from '@iconify/types';
import { grid } from '@lit-labs/virtualizer/layouts/grid.js';
import { virtualize } from '@lit-labs/virtualizer/virtualize.js';
import { ScopedElementsMixin } from '@open-wc/scoped-elements/lit-element.js';
import { LitElement, type PropertyValues, css, html, nothing, unsafeCSS } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';

// Shared stylesheets, not an Nx library. The CSS @import wrapper only existed to hide this path from the boundary rule.
// eslint-disable-next-line @nx/enforce-module-boundaries
import themeBridgeCss from '../../../libs/global/oscd-theme-bridge.css?inline';
// eslint-disable-next-line @nx/enforce-module-boundaries
import typographyCss from '../../../libs/global/oscd-typography.css?inline';
import {
  type CatalogIcon,
  type IconCatalog,
  type IconFill,
  type IconStyle,
  buildCatalog,
  resolveVariant,
  visibleIcons,
} from './catalog';
import { iconSvg, svgDataUrl } from './data-url';
import { loadIconSet } from './load-icons';
import { OscdSvgIcon } from './oscd-svg-icon';

const iconGrid = grid({
  itemSize: { width: '128px', height: '112px' },
  gap: '8px',
  justify: 'start',
});

const removedIconsTitle =
  'Names removed from the current Material Symbols catalog. The SVG is still available.';

export default class OscdDemoMaterialSymbols extends ScopedElementsMixin(LitElement) {
  static scopedElements = {
    'oscd-svg-icon': OscdSvgIcon,
  };

  /** Set by the host. This plugin does not read or write the document. */
  @property({ attribute: false })
  doc?: XMLDocument;

  @state()
  private phase: 'loading' | 'ready' | 'error' = 'loading';

  @state()
  private loadError = '';

  @state()
  private query = '';

  @state()
  private iconStyle: IconStyle = 'outlined';

  @state()
  private fill: IconFill = 'outline';

  @state()
  private showRemoved = false;

  @state()
  private selected: string | null = null;

  @state()
  private useBase64 = false;

  @state()
  private copied = false;

  @query('textarea')
  private urlField?: HTMLTextAreaElement;

  @query('.grid-scroll')
  private gridScroll?: HTMLElement;

  private pendingScrollReset = false;

  private iconSet: IconifyJSON | null = null;
  private catalog: IconCatalog | null = null;
  private visible: CatalogIcon[] = [];
  private copyTimer = 0;

  static styles = [
    unsafeCSS(themeBridgeCss),
    unsafeCSS(typographyCss),
    css`
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 0;
        box-sizing: border-box;
        color: var(--oscd-plugin-internal-base02);
        background: var(--oscd-plugin-internal-base3);
        font-family: var(--oscd-plugin-internal-text-font);
        font-size: 14px;
      }

      .status {
        display: flex;
        flex: 1;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        margin: 0;
      }

      .spinner {
        width: 32px;
        height: 32px;
        border: 3px solid var(--oscd-plugin-internal-base1);
        border-top-color: var(--oscd-plugin-internal-primary);
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }

      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }

      .toolbar {
        display: flex;
        flex: none;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        padding: 8px;
        background: color-mix(
          in srgb,
          var(--oscd-plugin-internal-base2) 40%,
          var(--oscd-plugin-internal-base3)
        );
      }

      .search-field,
      .select-field {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 36px;
        padding: 0 12px;
        border: 1px solid var(--oscd-plugin-internal-base1);
        border-radius: var(--oscd-plugin-internal-shape-extra-small);
        background: var(--oscd-plugin-internal-base3);
        color: inherit;
      }

      .search-field {
        flex: 1;
        min-width: 180px;
      }

      .search-field:focus-within,
      .select-field:focus-within {
        outline: 1px solid var(--oscd-plugin-internal-primary);
      }

      .search-icon {
        flex: none;
        width: 20px;
        height: 20px;
        color: var(--oscd-plugin-internal-base01);
      }

      .search,
      select {
        flex: 1;
        min-width: 0;
        height: 100%;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
      }

      .search:focus,
      select:focus {
        outline: none;
      }

      .check {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 36px;
      }

      .workspace {
        display: flex;
        flex: 1;
        min-height: 0;
      }

      .grid-scroll {
        flex: 1;
        min-width: 0;
        min-height: 0;
      }

      .grid-scroll lit-virtualizer {
        display: block;
        height: 100%;
      }

      .empty {
        margin: 16px;
      }

      .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 6px;
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        padding: 8px 4px;
        border: 3px solid transparent;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }

      .tile:focus-visible {
        outline: 1px solid var(--oscd-plugin-internal-primary);
      }

      .tile.selected {
        background: var(--oscd-plugin-internal-base2);
        border-color: var(--oscd-plugin-internal-primary);
      }

      .glyph {
        display: flex;
        width: 48px;
        height: 48px;
      }

      .glyph svg {
        width: 48px;
        height: 48px;
      }

      .label {
        font-size: 12px;
        line-height: 1.2;
        text-align: center;
        word-break: break-all;
      }

      .detail {
        box-sizing: border-box;
        flex: none;
        width: 360px;
        padding: 16px;
        overflow: auto;
        border-left: 1px solid var(--oscd-plugin-internal-base1);
        background: var(--oscd-plugin-internal-base3);
      }

      .detail-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 8px;
      }

      .detail-name {
        font-size: 16px;
        word-break: break-all;
      }

      button {
        border: 1px solid var(--oscd-plugin-internal-primary);
        border-radius: var(--oscd-plugin-internal-shape-extra-small);
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }

      .close {
        display: flex;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
      }

      .copy {
        padding: 4px 10px;
        border: 0;
        background: var(--oscd-plugin-internal-primary);
        color: var(--oscd-plugin-internal-base2);
      }

      .previews {
        display: flex;
        gap: 16px;
        align-items: center;
        margin: 16px 0;
      }

      .preview {
        width: 96px;
        height: 96px;
        color: var(--oscd-plugin-internal-base02);
      }

      .url-label {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }

      textarea {
        box-sizing: border-box;
        width: 100%;
        min-height: 120px;
        padding: 8px;
        border: 1px solid var(--oscd-plugin-internal-base1);
        border-radius: var(--oscd-plugin-internal-shape-extra-small);
        background: var(--oscd-plugin-internal-base2);
        color: inherit;
        font-family: var(--oscd-plugin-internal-text-font-mono);
        font-size: 12px;
        resize: vertical;
      }

      .url-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 8px;
      }
    `,
  ];

  override connectedCallback(): void {
    super.connectedCallback();
    void this.load();
    window.addEventListener('keydown', this.onKeydown);
  }

  override disconnectedCallback(): void {
    window.removeEventListener('keydown', this.onKeydown);
    window.clearTimeout(this.copyTimer);
    super.disconnectedCallback();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (
      changed.has('query') ||
      changed.has('iconStyle') ||
      changed.has('fill') ||
      changed.has('showRemoved')
    ) {
      this.pendingScrollReset = true;
    }
    this.visible =
      this.iconSet && this.catalog
        ? visibleIcons(
            this.catalog,
            this.iconSet,
            this.query,
            this.iconStyle,
            this.fill,
            this.showRemoved,
          )
        : [];
    if (
      this.selected &&
      !this.visible.some(icon => icon.base === this.selected)
    ) {
      this.selected = null;
    }
  }

  protected override updated(): void {
    if (!this.pendingScrollReset || !this.gridScroll) return;
    this.pendingScrollReset = false;
    this.gridScroll.scrollTop = 0;
  }

  private async load(): Promise<void> {
    try {
      const set = await loadIconSet();
      this.iconSet = set;
      this.catalog = buildCatalog(set);
      this.phase = 'ready';
    } catch (error) {
      this.phase = 'error';
      this.loadError =
        error instanceof Error ? error.message : 'Could not load icons';
    }
  }

  private onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.selected) this.selected = null;
  };

  private toggle(base: string): void {
    this.selected = this.selected === base ? null : base;
  }

  private onStyle(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'outlined' || value === 'rounded' || value === 'sharp') {
      this.iconStyle = value;
    }
  }

  private onFill(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (value === 'filled' || value === 'outline') this.fill = value;
  }

  private async copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.copied = true;
      window.clearTimeout(this.copyTimer);
      this.copyTimer = window.setTimeout(() => {
        this.copied = false;
      }, 1500);
    } catch {
      this.copied = false;
      this.urlField?.select();
    }
  }

  private selectedSvg(): { label: string; svg: string; url: string } | null {
    if (!this.selected || !this.iconSet || !this.catalog) return null;
    const icon = this.catalog.icons.find(item => item.base === this.selected);
    if (!icon) return null;
    const name = resolveVariant(
      this.catalog.names,
      icon.base,
      this.iconStyle,
      this.fill,
    );
    if (!name) return null;
    const svg = iconSvg(this.iconSet, name);
    if (!svg) return null;
    return { label: icon.label, svg, url: svgDataUrl(svg, this.useBase64) };
  }

  private renderTile(icon: CatalogIcon) {
    const svg =
      this.iconSet && this.catalog
        ? iconSvg(
            this.iconSet,
            resolveVariant(
              this.catalog.names,
              icon.base,
              this.iconStyle,
              this.fill,
            ) ?? '',
          )
        : null;
    return html`
      <button
        type="button"
        class="tile ${this.selected === icon.base ? 'selected' : ''}"
        aria-pressed=${this.selected === icon.base}
        @click=${() => this.toggle(icon.base)}
      >
        <span class="glyph" aria-hidden="true">${unsafeHTML(svg ?? '')}</span>
        <span class="label">${icon.label}</span>
      </button>
    `;
  }

  private renderDetail() {
    const detail = this.selectedSvg();
    if (!detail) return nothing;
    return html`
      <aside class="detail">
        <div class="detail-head">
          <div class="detail-name">${detail.label}</div>
          <button
            type="button"
            class="close"
            aria-label="Close"
            @click=${() => {
              this.selected = null;
            }}
          >
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>
        <div class="previews">
          <oscd-svg-icon class="preview" src=${detail.url}></oscd-svg-icon>
          <img class="preview" src=${detail.url} alt="" />
        </div>
        <label class="url-label">
          Data URL
          <textarea readonly .value=${detail.url}></textarea>
        </label>
        <div class="url-row">
          <span>${detail.url.length} characters</span>
          <button
            type="button"
            class="copy"
            @click=${() => this.copy(detail.url)}
          >
            ${this.copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <label class="check">
          <input
            type="checkbox"
            .checked=${this.useBase64}
            @change=${(event: Event) => {
              this.useBase64 = (event.target as HTMLInputElement).checked;
            }}
          />
          use Base64
        </label>
      </aside>
    `;
  }

  private renderWorkspace() {
    return html`
      <div class="toolbar">
        <label class="search-field">
          <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14"
            />
          </svg>
          <input
            class="search"
            type="search"
            placeholder="Search icons"
            .value=${this.query}
            @input=${(event: Event) => {
              this.query = (event.target as HTMLInputElement).value;
            }}
          />
        </label>
        <label class="select-field">
          <span>Style</span>
          <select .value=${this.iconStyle} @change=${this.onStyle}>
            <option value="outlined">Outlined</option>
            <option value="rounded">Rounded</option>
            <option value="sharp">Sharp</option>
          </select>
        </label>
        <label class="select-field">
          <span>Fill</span>
          <select .value=${this.fill} @change=${this.onFill}>
            <option value="filled">Filled</option>
            <option value="outline">Outline</option>
          </select>
        </label>
        <label class="check" title=${removedIconsTitle}>
          <input
            type="checkbox"
            .checked=${this.showRemoved}
            @change=${(event: Event) => {
              this.showRemoved = (event.target as HTMLInputElement).checked;
            }}
          />
          Show removed icons
        </label>
      </div>
      <div class="workspace">
        <div class="grid-scroll">
          ${this.visible.length
            ? virtualize({
                items: this.visible,
                scroller: true,
                layout: iconGrid,
                // A shrinking filter can notify a range past the new list.
                // Those slots are undefined until the layout catches up.
                keyFunction: (icon: CatalogIcon | undefined, index: number) =>
                  icon?.base ?? index,
                renderItem: (icon: CatalogIcon | undefined) =>
                  icon ? this.renderTile(icon) : html``,
              })
            : html`<p class="empty">No icons</p>`}
        </div>
        ${this.renderDetail()}
      </div>
    `;
  }

  override render() {
    if (this.phase === 'error') {
      return html`<p class="status">${this.loadError}</p>`;
    }
    if (this.phase !== 'ready') {
      return html`
        <div class="status">
          <div class="spinner"></div>
          <p>Loading icons…</p>
        </div>
      `;
    }
    return this.renderWorkspace();
  }
}
