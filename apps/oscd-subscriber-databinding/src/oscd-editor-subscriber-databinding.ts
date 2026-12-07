// NOTE: `@webcomponents/scoped-custom-element-registry` is intentionally
// NOT bundled here.
//
// OpenSCD / CoMPAS load their own copy of that polyfill globally from
// `public/polyfill/scoped-custom-elements-polyfill.js` in `index.html`.
// If we also bundle it into this plugin, a second copy of the polyfill
// runs after the host's copy and re-patches `window.HTMLElement`,
// `window.customElements.define`, and `attachShadow`. The host's
// already-instantiated custom elements (e.g. `<compas-layout>`) then
// re-render through Lit templates that were parsed against the FIRST
// polyfill's `HTMLElement`, so `TemplateInstance._clone` throws
// `TypeError: e.j is not a function` inside
// `scoped-custom-elements-polyfill.js`, taking the whole CoMPAS UI
// (menus, layout, our plugin) down with it. That is exactly the
// "nothing renders" symptom this plugin was hitting.
//
// The dev-server entry (`src/main.ts`) and the Vitest setup
// (`src/vitest.setup.ts`) still import the polyfill so standalone
// `nx serve` and unit tests keep working without a host.

import { css, html, LitElement, unsafeCSS, type TemplateResult } from 'lit';
import themeBridgeCss from './theme-bridge.css?inline';
import { property, query } from 'lit/decorators.js';
import { msg } from '@lit/localize';
import { ScopedElementsMixin } from '@open-wc/scoped-elements/lit-element.js';

import { OscdIcon } from '@omicronenergy/oscd-ui/icon/OscdIcon.js';
import OscdSclDialogs from '@omicronenergy/oscd-scl-dialogs/OscdSclDialogs.js';
import { OscdOutlinedSegmentedButton } from '@omicronenergy/oscd-ui/labs/segmentedbutton/OscdOutlinedSegmentedButton.js';
import { OscdOutlinedSegmentedButtonSet } from '@omicronenergy/oscd-ui/labs/segmentedbuttonset/OscdOutlinedSegmentedButtonSet.js';

import { newEditEventV2 } from '@openscd/oscd-api/utils.js';

import { Nsdoc, initializeNsdoc } from './foundation/nsdoc.js';

import { FcdaBindingList } from './components/fcda-binding-list.js';
import { ExtRefLnBindingList } from './components/ext-ref-ln-binding-list.js';
import { ControlTag } from './foundation.js';

const viewStorageKey = 'oscd-editor-subscriber-databinding$controlTag';

/**
 * OpenSCD editor plugin for GOOSE, Sampled Values, and Report subscriber data binding.
 *
 * Production entry: the host (OpenSCD / CoMPAS) imports this bundle and calls
 * `customElements.define(tag, mod.default)`. This module intentionally does NOT
 * bundle `@webcomponents/scoped-custom-element-registry`; the host is expected
 * to load the polyfill globally (see `src/main.ts` and `src/vitest.setup.ts`
 * for the dev-server / Vitest equivalents).
 */
export default class OscdEditorSubscriberDatabinding extends ScopedElementsMixin(
  LitElement,
) {
  static scopedElements = {
    'oscd-icon': OscdIcon,
    'oscd-outlined-segmented-button': OscdOutlinedSegmentedButton,
    'oscd-outlined-segmented-button-set': OscdOutlinedSegmentedButtonSet,
    'fcda-binding-list': FcdaBindingList,
    'extref-ln-binding-list': ExtRefLnBindingList,
    'oscd-scl-dialogs': OscdSclDialogs,
  };

  /** The document being edited as provided to plugins by [[`OpenSCD`]]. */
  @property({ attribute: false })
  doc!: XMLDocument;

  @property({ attribute: false })
  docVersion?: unknown;

  @property({ attribute: false })
  nsdoc: Nsdoc = initializeNsdoc();

  @property({ type: String })
  controlTag: ControlTag =
    (localStorage.getItem(viewStorageKey) as ControlTag | null) ??
    'SampledValueControl';

  @query('oscd-scl-dialogs')
  private sclDialogs!: OscdSclDialogs;

  private handleEditDialogEvent = async (event: Event): Promise<void> => {
    event.stopPropagation();
    const detail = (event as CustomEvent).detail;
    const edits = await this.sclDialogs.edit(detail);
    this.dispatchEvent(newEditEventV2(edits));
  };

  override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('oscd-scl-dialogs-edit', this.handleEditDialogEvent);
  }

  override disconnectedCallback(): void {
    this.removeEventListener(
      'oscd-scl-dialogs-edit',
      this.handleEditDialogEvent,
    );
    super.disconnectedCallback();
  }

  private onControlTagChange(controlTag: ControlTag): void {
    this.controlTag = controlTag;
    localStorage.setItem(viewStorageKey, controlTag);
  }

  render(): TemplateResult {
    return html`<div>
      <header class="header">
        <oscd-outlined-segmented-button-set class="control-switch">
          <oscd-outlined-segmented-button
            label="${msg('GOOSE')}"
            no-checkmark
            ?selected=${this.controlTag === 'GSEControl'}
            @click=${() => this.onControlTagChange('GSEControl')}
          >
            <oscd-icon slot="icon">gooseIcon</oscd-icon>
          </oscd-outlined-segmented-button>
          <oscd-outlined-segmented-button
            label="${msg('Sampled Values')}"
            no-checkmark
            ?selected=${this.controlTag === 'SampledValueControl'}
            @click=${() => this.onControlTagChange('SampledValueControl')}
          >
            <oscd-icon slot="icon">smvIcon</oscd-icon>
          </oscd-outlined-segmented-button>
          <oscd-outlined-segmented-button
            label="${msg('Report')}"
            no-checkmark
            ?selected=${this.controlTag === 'ReportControl'}
            @click=${() => this.onControlTagChange('ReportControl')}
          >
            <oscd-icon slot="icon">reportIcon</oscd-icon>
          </oscd-outlined-segmented-button>
        </oscd-outlined-segmented-button-set>
      </header>
      <div class="container">
        <fcda-binding-list
          class="column"
          controlTag=${this.controlTag}
          .docVersion=${this.docVersion}
          .doc="${this.doc}"
        >
        </fcda-binding-list>
        <extref-ln-binding-list
          class="column"
          controlTag=${this.controlTag}
          .docVersion=${this.docVersion}
          .doc="${this.doc}"
          .nsdoc="${this.nsdoc}"
        >
        </extref-ln-binding-list>
      </div>
      <oscd-scl-dialogs></oscd-scl-dialogs>
    </div>`;
  }

  static styles = [
    unsafeCSS(themeBridgeCss),
    css`
    /*
     * LitElement defaults :host to display: inline, which collapses the
     * plugin to 0 layout height when OpenSCD/CoMPAS embeds it in a flex
     * container. Fill the plugin slot and let the lists take the space
     * under the header, so a left navigation can shrink that area.
     */
    :host {
      display: flex;
      flex-direction: column;
      width: 100%;
      height: 100%;
      min-height: 0;
      box-sizing: border-box;
      font-family: var(--oscd-plugin-internal-text-font);
    }

    :host > div {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-width: 0;
      min-height: 0;
    }

    * {
      --md-sys-color-primary: var(--oscd-plugin-internal-primary);
      --md-sys-color-secondary: var(--oscd-plugin-internal-secondary);
      --md-sys-typescale-body-large-font: var(--oscd-plugin-internal-text-font);
      --md-sys-color-surface: var(--oscd-plugin-internal-base3);
      --md-sys-color-on-surface: var(--oscd-plugin-internal-base00);
      --md-sys-color-on-primary: var(--oscd-plugin-internal-base3);
      --md-sys-color-on-surface-variant: var(--oscd-plugin-internal-base00);
      --md-sys-color-surface-container-highest: var(
        --oscd-plugin-internal-base2
      );
    }

    .header {
      display: flex;
      flex-shrink: 0;
      align-items: flex-start;
      gap: 16px;
      padding: 8px 12px;
      flex-wrap: wrap;
      background-color: var(--md-sys-color-surface);
    }

    .title-group {
      min-width: 0;
      flex: 1;
    }

    .title-group h1 {
      margin: 0;
      font-size: 1.25rem;
      line-height: 1.4;
      color: var(--md-sys-color-on-surface);
      font-weight: 400;
    }

    .title-group p {
      margin: 4px 0 0;
      color: var(--md-sys-color-on-surface-variant, #5f6368);
      font-size: 0.9rem;
      line-height: 1.35;
    }

    .control-switch {
      flex-shrink: 0;
      align-self: flex-start;
      inline-size: min(100%, 42rem);
      --md-outlined-segmented-button-selected-container-color: var(
        --md-sys-color-primary,
        #005ac1
      );
      --md-outlined-segmented-button-selected-label-text-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-icon-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-hover-label-text-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-hover-icon-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-focus-label-text-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-focus-icon-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-pressed-label-text-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-pressed-icon-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-hover-state-layer-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
      --md-outlined-segmented-button-selected-pressed-state-layer-color: var(
        --md-sys-color-on-primary,
        #ffffff
      );
    }

    .control-switch oscd-outlined-segmented-button {
      min-inline-size: 0;
    }

    .container {
      display: flex;
      flex: 1;
      min-height: 0;
      overflow: hidden;
      padding: 8px 6px 8px;
      gap: 12px;
      background-color: var(--md-sys-color-surface);
    }

    .column {
      flex: 1 1 0;
      width: 100%;
      min-width: 0;
      min-height: 0;
      height: 100%;
      overflow-y: auto;
    }

    @media (max-width: 900px) {
      .container {
        flex-direction: column;
      }

      .column {
        width: 100%;
      }
    }
  `,
  ];
}
