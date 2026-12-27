/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function pe(s) {
  return s === "horizontal" ? "width" : "height";
}
function en(s) {
  return s === "horizontal" ? "height" : "width";
}
class no {
  _getDefaultConfig() {
    return {
      direction: "vertical"
    };
  }
  constructor(t, e) {
    this._latestCoords = { left: 0, top: 0 }, this._direction = null, this._viewportSize = { width: 0, height: 0 }, this.totalScrollSize = { width: 0, height: 0 }, this.offsetWithinScroller = { left: 0, top: 0 }, this._pendingReflow = !1, this._pendingLayoutUpdate = !1, this._pin = null, this._firstVisible = 0, this._lastVisible = 0, this._physicalMin = 0, this._physicalMax = 0, this._first = -1, this._last = -1, this._sizeDim = "height", this._secondarySizeDim = "width", this._positionDim = "top", this._secondaryPositionDim = "left", this._scrollPosition = 0, this._scrollError = 0, this._items = [], this._scrollSize = 1, this._overhang = 1e3, this._hostSink = t, Promise.resolve().then(() => this.config = e || this._getDefaultConfig());
  }
  set config(t) {
    Object.assign(this, Object.assign({}, this._getDefaultConfig(), t));
  }
  get config() {
    return {
      direction: this.direction
    };
  }
  /**
   * Maximum index of children + 1, to help estimate total height of the scroll
   * space.
   */
  get items() {
    return this._items;
  }
  set items(t) {
    this._setItems(t);
  }
  _setItems(t) {
    t !== this._items && (this._items = t, this._scheduleReflow());
  }
  /**
   * Primary scrolling direction.
   */
  get direction() {
    return this._direction;
  }
  set direction(t) {
    t = t === "horizontal" ? t : "vertical", t !== this._direction && (this._direction = t, this._sizeDim = t === "horizontal" ? "width" : "height", this._secondarySizeDim = t === "horizontal" ? "height" : "width", this._positionDim = t === "horizontal" ? "left" : "top", this._secondaryPositionDim = t === "horizontal" ? "top" : "left", this._triggerReflow());
  }
  /**
   * Height and width of the viewport.
   */
  get viewportSize() {
    return this._viewportSize;
  }
  set viewportSize(t) {
    const { _viewDim1: e, _viewDim2: i } = this;
    Object.assign(this._viewportSize, t), i !== this._viewDim2 ? this._scheduleLayoutUpdate() : e !== this._viewDim1 && this._checkThresholds();
  }
  /**
   * Scroll offset of the viewport.
   */
  get viewportScroll() {
    return this._latestCoords;
  }
  set viewportScroll(t) {
    Object.assign(this._latestCoords, t);
    const e = this._scrollPosition;
    this._scrollPosition = this._latestCoords[this._positionDim], Math.abs(e - this._scrollPosition) >= 1 && this._checkThresholds();
  }
  /**
   * Perform a reflow if one has been scheduled.
   */
  reflowIfNeeded(t = !1) {
    (t || this._pendingReflow) && (this._pendingReflow = !1, this._reflow());
  }
  set pin(t) {
    this._pin = t, this._triggerReflow();
  }
  get pin() {
    if (this._pin !== null) {
      const { index: t, block: e } = this._pin;
      return {
        index: Math.max(0, Math.min(t, this.items.length - 1)),
        block: e
      };
    }
    return null;
  }
  _clampScrollPosition(t) {
    return Math.max(-this.offsetWithinScroller[this._positionDim], Math.min(t, this.totalScrollSize[pe(this.direction)] - this._viewDim1));
  }
  unpin() {
    this._pin !== null && (this._sendUnpinnedMessage(), this._pin = null);
  }
  _updateLayout() {
  }
  // protected _viewDim2Changed(): void {
  //   this._scheduleLayoutUpdate();
  // }
  /**
   * The height or width of the viewport, whichever corresponds to the scrolling direction.
   */
  get _viewDim1() {
    return this._viewportSize[this._sizeDim];
  }
  /**
   * The height or width of the viewport, whichever does NOT correspond to the scrolling direction.
   */
  get _viewDim2() {
    return this._viewportSize[this._secondarySizeDim];
  }
  _scheduleReflow() {
    this._pendingReflow = !0;
  }
  _scheduleLayoutUpdate() {
    this._pendingLayoutUpdate = !0, this._scheduleReflow();
  }
  // For triggering a reflow based on incoming changes to
  // the layout config.
  _triggerReflow() {
    this._scheduleLayoutUpdate(), Promise.resolve().then(() => this.reflowIfNeeded());
  }
  _reflow() {
    this._pendingLayoutUpdate && (this._updateLayout(), this._pendingLayoutUpdate = !1), this._updateScrollSize(), this._setPositionFromPin(), this._getActiveItems(), this._updateVisibleIndices(), this._sendStateChangedMessage();
  }
  /**
   * If we are supposed to be pinned to a particular
   * item or set of coordinates, we set `_scrollPosition`
   * accordingly and adjust `_scrollError` as needed
   * so that the virtualizer can keep the scroll
   * position in the DOM in sync
   */
  _setPositionFromPin() {
    if (this.pin !== null) {
      const t = this._scrollPosition, { index: e, block: i } = this.pin;
      this._scrollPosition = this._calculateScrollIntoViewPosition({
        index: e,
        block: i || "start"
      }) - this.offsetWithinScroller[this._positionDim], this._scrollError = t - this._scrollPosition;
    }
  }
  /**
   * Calculate the coordinates to scroll to, given
   * a request to scroll to the element at a specific
   * index.
   *
   * Supports the same positioning options (`start`,
   * `center`, `end`, `nearest`) as the standard
   * `Element.scrollIntoView()` method, but currently
   * only considers the provided value in the `block`
   * dimension, since we don't yet have any layouts
   * that support virtualization in two dimensions.
   */
  _calculateScrollIntoViewPosition(t) {
    const { block: e } = t, i = Math.min(this.items.length, Math.max(0, t.index)), n = this._getItemPosition(i)[this._positionDim];
    let r = n;
    if (e !== "start") {
      const l = this._getItemSize(i)[this._sizeDim];
      if (e === "center")
        r = n - 0.5 * this._viewDim1 + 0.5 * l;
      else {
        const c = n - this._viewDim1 + l;
        if (e === "end")
          r = c;
        else {
          const d = this._scrollPosition;
          r = Math.abs(d - n) < Math.abs(d - c) ? n : c;
        }
      }
    }
    return r += this.offsetWithinScroller[this._positionDim], this._clampScrollPosition(r);
  }
  getScrollIntoViewCoordinates(t) {
    return {
      [this._positionDim]: this._calculateScrollIntoViewPosition(t)
    };
  }
  _sendUnpinnedMessage() {
    this._hostSink({
      type: "unpinned"
    });
  }
  _sendVisibilityChangedMessage() {
    this._hostSink({
      type: "visibilityChanged",
      firstVisible: this._firstVisible,
      lastVisible: this._lastVisible
    });
  }
  _sendStateChangedMessage() {
    const t = /* @__PURE__ */ new Map();
    if (this._first !== -1 && this._last !== -1)
      for (let i = this._first; i <= this._last; i++)
        t.set(i, this._getItemPosition(i));
    const e = {
      type: "stateChanged",
      scrollSize: {
        [this._sizeDim]: this._scrollSize,
        [this._secondarySizeDim]: null
      },
      range: {
        first: this._first,
        last: this._last,
        firstVisible: this._firstVisible,
        lastVisible: this._lastVisible
      },
      childPositions: t
    };
    this._scrollError && (e.scrollError = {
      [this._positionDim]: this._scrollError,
      [this._secondaryPositionDim]: 0
    }, this._scrollError = 0), this._hostSink(e);
  }
  /**
   * Number of items to display.
   */
  get _num() {
    return this._first === -1 || this._last === -1 ? 0 : this._last - this._first + 1;
  }
  _checkThresholds() {
    if (this._viewDim1 === 0 && this._num > 0 || this._pin !== null)
      this._scheduleReflow();
    else {
      const t = Math.max(0, this._scrollPosition - this._overhang), e = Math.min(this._scrollSize, this._scrollPosition + this._viewDim1 + this._overhang);
      this._physicalMin > t || this._physicalMax < e ? this._scheduleReflow() : this._updateVisibleIndices({ emit: !0 });
    }
  }
  /**
   * Find the indices of the first and last items to intersect the viewport.
   * Emit a visibleindiceschange event when either index changes.
   */
  _updateVisibleIndices(t) {
    if (this._first === -1 || this._last === -1)
      return;
    let e = this._first;
    for (; e < this._last && Math.round(this._getItemPosition(e)[this._positionDim] + this._getItemSize(e)[this._sizeDim]) <= Math.round(this._scrollPosition); )
      e++;
    let i = this._last;
    for (; i > this._first && Math.round(this._getItemPosition(i)[this._positionDim]) >= Math.round(this._scrollPosition + this._viewDim1); )
      i--;
    (e !== this._firstVisible || i !== this._lastVisible) && (this._firstVisible = e, this._lastVisible = i, t && t.emit && this._sendVisibilityChangedMessage());
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function oo(s) {
  return s === "match-gap" ? 1 / 0 : parseInt(s);
}
function ro(s) {
  return s === "auto" ? 1 / 0 : parseInt(s);
}
function lo(s) {
  return s === "horizontal" ? "column" : "row";
}
function sn(s) {
  return s === "horizontal" ? "row" : "column";
}
function ao(s) {
  return s === "horizontal" ? ["left", "right"] : ["top", "bottom"];
}
function co(s) {
  return s === "horizontal" ? ["top", "bottom"] : ["left", "right"];
}
class ho extends no {
  constructor() {
    super(...arguments), this._itemSize = {}, this._gaps = {}, this._padding = {};
  }
  _getDefaultConfig() {
    return Object.assign({}, super._getDefaultConfig(), {
      itemSize: { width: "300px", height: "300px" },
      gap: "8px",
      padding: "match-gap"
    });
  }
  // Temp, to support current flexWrap implementation
  get _gap() {
    return this._gaps.row;
  }
  // Temp, to support current flexWrap implementation
  get _idealSize() {
    return this._itemSize[pe(this.direction)];
  }
  get _idealSize1() {
    return this._itemSize[pe(this.direction)];
  }
  get _idealSize2() {
    return this._itemSize[en(this.direction)];
  }
  get _gap1() {
    return this._gaps[lo(this.direction)];
  }
  get _gap2() {
    return this._gaps[sn(this.direction)];
  }
  get _padding1() {
    const t = this._padding, [e, i] = ao(this.direction);
    return [t[e], t[i]];
  }
  get _padding2() {
    const t = this._padding, [e, i] = co(this.direction);
    return [t[e], t[i]];
  }
  set itemSize(t) {
    const e = this._itemSize;
    typeof t == "string" && (t = {
      width: t,
      height: t
    });
    const i = parseInt(t.width), n = parseInt(t.height);
    i !== e.width && (e.width = i, this._triggerReflow()), n !== e.height && (e.height = n, this._triggerReflow());
  }
  set gap(t) {
    this._setGap(t);
  }
  // This setter is overridden in specific layouts to narrow the accepted types
  _setGap(t) {
    const e = t.split(" ").map((n) => ro(n)), i = this._gaps;
    e[0] !== i.row && (i.row = e[0], this._triggerReflow()), e[1] === void 0 ? e[0] !== i.column && (i.column = e[0], this._triggerReflow()) : e[1] !== i.column && (i.column = e[1], this._triggerReflow());
  }
  set padding(t) {
    const e = this._padding, i = t.split(" ").map((n) => oo(n));
    i.length === 1 ? (e.top = e.right = e.bottom = e.left = i[0], this._triggerReflow()) : i.length === 2 ? (e.top = e.bottom = i[0], e.right = e.left = i[1], this._triggerReflow()) : i.length === 3 ? (e.top = i[0], e.right = e.left = i[1], e.bottom = i[2], this._triggerReflow()) : i.length === 4 && (["top", "right", "bottom", "left"].forEach((n, r) => e[n] = i[r]), this._triggerReflow());
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class uo extends ho {
  constructor() {
    super(...arguments), this._metrics = null, this.flex = null, this.justify = null;
  }
  _getDefaultConfig() {
    return Object.assign({}, super._getDefaultConfig(), {
      flex: !1,
      justify: "start"
    });
  }
  set gap(t) {
    super._setGap(t);
  }
  _updateLayout() {
    const t = this.justify, [e, i] = this._padding1, [n, r] = this._padding2;
    ["_gap1", "_gap2"].forEach((p) => {
      const m = this[p];
      if (m === 1 / 0 && !["space-between", "space-around", "space-evenly"].includes(t))
        throw new Error("grid layout: gap can only be set to 'auto' when justify is set to 'space-between', 'space-around' or 'space-evenly'");
      if (m === 1 / 0 && p === "_gap2")
        throw new Error(`grid layout: ${sn(this.direction)}-gap cannot be set to 'auto' when direction is set to ${this.direction}`);
    });
    const l = this.flex || ["start", "center", "end"].includes(t), c = {
      rolumns: -1,
      itemSize1: -1,
      itemSize2: -1,
      // Infinity represents 'auto', so we set an invalid placeholder until we can calculate
      gap1: this._gap1 === 1 / 0 ? -1 : this._gap1,
      gap2: l ? this._gap2 : 0,
      // Infinity represents 'match-gap', so we set padding to match gap
      padding1: {
        start: e === 1 / 0 ? this._gap1 : e,
        end: i === 1 / 0 ? this._gap1 : i
      },
      padding2: l ? {
        start: n === 1 / 0 ? this._gap2 : n,
        end: r === 1 / 0 ? this._gap2 : r
      } : {
        start: 0,
        end: 0
      },
      positions: []
    }, d = this._viewDim2 - c.padding2.start - c.padding2.end;
    if (d <= 0)
      c.rolumns = 0;
    else {
      const p = l ? c.gap2 : 0;
      let m = 0, S = 0;
      if (d >= this._idealSize2 && (m = Math.floor((d - this._idealSize2) / (this._idealSize2 + p)) + 1, S = m * this._idealSize2 + (m - 1) * p), this.flex)
        switch ((d - S) / (this._idealSize2 + p) >= 0.5 && (m = m + 1), c.rolumns = m, c.itemSize2 = Math.round((d - p * (m - 1)) / m), this.flex === !0 ? "area" : this.flex.preserve) {
          case "aspect-ratio":
            c.itemSize1 = Math.round(this._idealSize1 / this._idealSize2 * c.itemSize2);
            break;
          case pe(this.direction):
            c.itemSize1 = Math.round(this._idealSize1);
            break;
          case "area":
          default:
            c.itemSize1 = Math.round(this._idealSize1 * this._idealSize2 / c.itemSize2);
        }
      else
        c.itemSize1 = this._idealSize1, c.itemSize2 = this._idealSize2, c.rolumns = m;
      let _;
      if (l) {
        const E = c.rolumns * c.itemSize2 + (c.rolumns - 1) * c.gap2;
        _ = this.flex || t === "start" ? c.padding2.start : t === "end" ? this._viewDim2 - c.padding2.end - E : Math.round(this._viewDim2 / 2 - E / 2);
      } else {
        const E = d - c.rolumns * c.itemSize2;
        t === "space-between" ? (c.gap2 = Math.round(E / (c.rolumns - 1)), _ = 0) : t === "space-around" ? (c.gap2 = Math.round(E / c.rolumns), _ = Math.round(c.gap2 / 2)) : (c.gap2 = Math.round(E / (c.rolumns + 1)), _ = c.gap2), this._gap1 === 1 / 0 && (c.gap1 = c.gap2, e === 1 / 0 && (c.padding1.start = _), i === 1 / 0 && (c.padding1.end = _));
      }
      for (let E = 0; E < c.rolumns; E++)
        c.positions.push(_), _ += c.itemSize2 + c.gap2;
    }
    this._metrics = c;
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const fo = (s) => Object.assign({
  type: po
}, s);
class po extends uo {
  /**
   * Returns the average size (precise or estimated) of an item in the scrolling direction,
   * including any surrounding space.
   */
  get _delta() {
    return this._metrics.itemSize1 + this._metrics.gap1;
  }
  _getItemSize(t) {
    return {
      [this._sizeDim]: this._metrics.itemSize1,
      [this._secondarySizeDim]: this._metrics.itemSize2
    };
  }
  _getActiveItems() {
    const t = this._metrics, { rolumns: e } = t;
    if (e === 0)
      this._first = -1, this._last = -1, this._physicalMin = 0, this._physicalMax = 0;
    else {
      const { padding1: i } = t, n = Math.max(0, this._scrollPosition - this._overhang), r = Math.min(this._scrollSize, this._scrollPosition + this._viewDim1 + this._overhang), l = Math.max(0, Math.floor((n - i.start) / this._delta)), c = Math.max(0, Math.ceil((r - i.start) / this._delta));
      this._first = l * e, this._last = Math.min(c * e - 1, this.items.length - 1), this._physicalMin = i.start + this._delta * l, this._physicalMax = i.start + this._delta * c;
    }
  }
  _getItemPosition(t) {
    const { rolumns: e, padding1: i, positions: n, itemSize1: r, itemSize2: l } = this._metrics;
    return {
      [this._positionDim]: i.start + Math.floor(t / e) * this._delta,
      [this._secondaryPositionDim]: n[t % e],
      [pe(this.direction)]: r,
      [en(this.direction)]: l
    };
  }
  _updateScrollSize() {
    const { rolumns: t, gap1: e, padding1: i, itemSize1: n } = this._metrics;
    let r = 1;
    if (t > 0) {
      const l = Math.ceil(this.items.length / t);
      r = i.start + l * n + (l - 1) * e + i.end;
    }
    this._scrollSize = r;
  }
}
/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ue = window, Ui = Ue.ShadowRoot && (Ue.ShadyCSS === void 0 || Ue.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, Fi = Symbol(), gs = /* @__PURE__ */ new WeakMap();
let nn = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== Fi) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (Ui && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = gs.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && gs.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Mi = (s) => new nn(typeof s == "string" ? s : s + "", void 0, Fi), on = (s, ...t) => {
  const e = s.length === 1 ? s[0] : t.reduce((i, n, r) => i + ((l) => {
    if (l._$cssResult$ === !0) return l.cssText;
    if (typeof l == "number") return l;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + l + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(n) + s[r + 1], s[0]);
  return new nn(e, s, Fi);
}, rn = (s, t) => {
  Ui ? s.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet) : t.forEach((e) => {
    const i = document.createElement("style"), n = Ue.litNonce;
    n !== void 0 && i.setAttribute("nonce", n), i.textContent = e.cssText, s.appendChild(i);
  });
}, ys = Ui ? (s) => s : (s) => s instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return Mi(e);
})(s) : s;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
var mi;
const Ve = window, vs = Ve.trustedTypes, mo = vs ? vs.emptyScript : "", bs = Ve.reactiveElementPolyfillSupport, Li = { toAttribute(s, t) {
  switch (t) {
    case Boolean:
      s = s ? mo : null;
      break;
    case Object:
    case Array:
      s = s == null ? s : JSON.stringify(s);
  }
  return s;
}, fromAttribute(s, t) {
  let e = s;
  switch (t) {
    case Boolean:
      e = s !== null;
      break;
    case Number:
      e = s === null ? null : Number(s);
      break;
    case Object:
    case Array:
      try {
        e = JSON.parse(s);
      } catch {
        e = null;
      }
  }
  return e;
} }, ln = (s, t) => t !== s && (t == t || s == s), _i = { attribute: !0, type: String, converter: Li, reflect: !1, hasChanged: ln }, ki = "finalized";
let Xt = class extends HTMLElement {
  constructor() {
    super(), this._$Ei = /* @__PURE__ */ new Map(), this.isUpdatePending = !1, this.hasUpdated = !1, this._$El = null, this._$Eu();
  }
  static addInitializer(t) {
    var e;
    this.finalize(), ((e = this.h) !== null && e !== void 0 ? e : this.h = []).push(t);
  }
  static get observedAttributes() {
    this.finalize();
    const t = [];
    return this.elementProperties.forEach((e, i) => {
      const n = this._$Ep(i, e);
      n !== void 0 && (this._$Ev.set(n, i), t.push(n));
    }), t;
  }
  static createProperty(t, e = _i) {
    if (e.state && (e.attribute = !1), this.finalize(), this.elementProperties.set(t, e), !e.noAccessor && !this.prototype.hasOwnProperty(t)) {
      const i = typeof t == "symbol" ? Symbol() : "__" + t, n = this.getPropertyDescriptor(t, i, e);
      n !== void 0 && Object.defineProperty(this.prototype, t, n);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    return { get() {
      return this[e];
    }, set(n) {
      const r = this[t];
      this[e] = n, this.requestUpdate(t, r, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) || _i;
  }
  static finalize() {
    if (this.hasOwnProperty(ki)) return !1;
    this[ki] = !0;
    const t = Object.getPrototypeOf(this);
    if (t.finalize(), t.h !== void 0 && (this.h = [...t.h]), this.elementProperties = new Map(t.elementProperties), this._$Ev = /* @__PURE__ */ new Map(), this.hasOwnProperty("properties")) {
      const e = this.properties, i = [...Object.getOwnPropertyNames(e), ...Object.getOwnPropertySymbols(e)];
      for (const n of i) this.createProperty(n, e[n]);
    }
    return this.elementStyles = this.finalizeStyles(this.styles), !0;
  }
  static finalizeStyles(t) {
    const e = [];
    if (Array.isArray(t)) {
      const i = new Set(t.flat(1 / 0).reverse());
      for (const n of i) e.unshift(ys(n));
    } else t !== void 0 && e.push(ys(t));
    return e;
  }
  static _$Ep(t, e) {
    const i = e.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof t == "string" ? t.toLowerCase() : void 0;
  }
  _$Eu() {
    var t;
    this._$E_ = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$Eg(), this.requestUpdate(), (t = this.constructor.h) === null || t === void 0 || t.forEach((e) => e(this));
  }
  addController(t) {
    var e, i;
    ((e = this._$ES) !== null && e !== void 0 ? e : this._$ES = []).push(t), this.renderRoot !== void 0 && this.isConnected && ((i = t.hostConnected) === null || i === void 0 || i.call(t));
  }
  removeController(t) {
    var e;
    (e = this._$ES) === null || e === void 0 || e.splice(this._$ES.indexOf(t) >>> 0, 1);
  }
  _$Eg() {
    this.constructor.elementProperties.forEach((t, e) => {
      this.hasOwnProperty(e) && (this._$Ei.set(e, this[e]), delete this[e]);
    });
  }
  createRenderRoot() {
    var t;
    const e = (t = this.shadowRoot) !== null && t !== void 0 ? t : this.attachShadow(this.constructor.shadowRootOptions);
    return rn(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    var t;
    this.renderRoot === void 0 && (this.renderRoot = this.createRenderRoot()), this.enableUpdating(!0), (t = this._$ES) === null || t === void 0 || t.forEach((e) => {
      var i;
      return (i = e.hostConnected) === null || i === void 0 ? void 0 : i.call(e);
    });
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    var t;
    (t = this._$ES) === null || t === void 0 || t.forEach((e) => {
      var i;
      return (i = e.hostDisconnected) === null || i === void 0 ? void 0 : i.call(e);
    });
  }
  attributeChangedCallback(t, e, i) {
    this._$AK(t, i);
  }
  _$EO(t, e, i = _i) {
    var n;
    const r = this.constructor._$Ep(t, i);
    if (r !== void 0 && i.reflect === !0) {
      const l = (((n = i.converter) === null || n === void 0 ? void 0 : n.toAttribute) !== void 0 ? i.converter : Li).toAttribute(e, i.type);
      this._$El = t, l == null ? this.removeAttribute(r) : this.setAttribute(r, l), this._$El = null;
    }
  }
  _$AK(t, e) {
    var i;
    const n = this.constructor, r = n._$Ev.get(t);
    if (r !== void 0 && this._$El !== r) {
      const l = n.getPropertyOptions(r), c = typeof l.converter == "function" ? { fromAttribute: l.converter } : ((i = l.converter) === null || i === void 0 ? void 0 : i.fromAttribute) !== void 0 ? l.converter : Li;
      this._$El = r, this[r] = c.fromAttribute(e, l.type), this._$El = null;
    }
  }
  requestUpdate(t, e, i) {
    let n = !0;
    t !== void 0 && (((i = i || this.constructor.getPropertyOptions(t)).hasChanged || ln)(this[t], e) ? (this._$AL.has(t) || this._$AL.set(t, e), i.reflect === !0 && this._$El !== t && (this._$EC === void 0 && (this._$EC = /* @__PURE__ */ new Map()), this._$EC.set(t, i))) : n = !1), !this.isUpdatePending && n && (this._$E_ = this._$Ej());
  }
  async _$Ej() {
    this.isUpdatePending = !0;
    try {
      await this._$E_;
    } catch (e) {
      Promise.reject(e);
    }
    const t = this.scheduleUpdate();
    return t != null && await t, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    var t;
    if (!this.isUpdatePending) return;
    this.hasUpdated, this._$Ei && (this._$Ei.forEach((n, r) => this[r] = n), this._$Ei = void 0);
    let e = !1;
    const i = this._$AL;
    try {
      e = this.shouldUpdate(i), e ? (this.willUpdate(i), (t = this._$ES) === null || t === void 0 || t.forEach((n) => {
        var r;
        return (r = n.hostUpdate) === null || r === void 0 ? void 0 : r.call(n);
      }), this.update(i)) : this._$Ek();
    } catch (n) {
      throw e = !1, this._$Ek(), n;
    }
    e && this._$AE(i);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    var e;
    (e = this._$ES) === null || e === void 0 || e.forEach((i) => {
      var n;
      return (n = i.hostUpdated) === null || n === void 0 ? void 0 : n.call(i);
    }), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
  }
  _$Ek() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$E_;
  }
  shouldUpdate(t) {
    return !0;
  }
  update(t) {
    this._$EC !== void 0 && (this._$EC.forEach((e, i) => this._$EO(i, this[i], e)), this._$EC = void 0), this._$Ek();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
Xt[ki] = !0, Xt.elementProperties = /* @__PURE__ */ new Map(), Xt.elementStyles = [], Xt.shadowRootOptions = { mode: "open" }, bs?.({ ReactiveElement: Xt }), ((mi = Ve.reactiveElementVersions) !== null && mi !== void 0 ? mi : Ve.reactiveElementVersions = []).push("1.6.3");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
var gi;
const Be = window, te = Be.trustedTypes, Ss = te ? te.createPolicy("lit-html", { createHTML: (s) => s }) : void 0, Di = "$lit$", Tt = `lit$${(Math.random() + "").slice(9)}$`, an = "?" + Tt, _o = `<${an}>`, Ft = document, me = () => Ft.createComment(""), _e = (s) => s === null || typeof s != "object" && typeof s != "function", cn = Array.isArray, go = (s) => cn(s) || typeof s?.[Symbol.iterator] == "function", yi = `[ 	
\f\r]`, ce = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Es = /-->/g, ws = />/g, zt = RegExp(`>|${yi}(?:([^\\s"'>=/]+)(${yi}*=${yi}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), As = /'/g, Ts = /"/g, hn = /^(?:script|style|textarea|title)$/i, yo = (s) => (t, ...e) => ({ _$litType$: s, strings: t, values: e }), ft = yo(1), _t = Symbol.for("lit-noChange"), F = Symbol.for("lit-nothing"), xs = /* @__PURE__ */ new WeakMap(), Ut = Ft.createTreeWalker(Ft, 129, null, !1);
function un(s, t) {
  if (!Array.isArray(s) || !s.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Ss !== void 0 ? Ss.createHTML(t) : t;
}
const vo = (s, t) => {
  const e = s.length - 1, i = [];
  let n, r = t === 2 ? "<svg>" : "", l = ce;
  for (let c = 0; c < e; c++) {
    const d = s[c];
    let p, m, S = -1, _ = 0;
    for (; _ < d.length && (l.lastIndex = _, m = l.exec(d), m !== null); ) _ = l.lastIndex, l === ce ? m[1] === "!--" ? l = Es : m[1] !== void 0 ? l = ws : m[2] !== void 0 ? (hn.test(m[2]) && (n = RegExp("</" + m[2], "g")), l = zt) : m[3] !== void 0 && (l = zt) : l === zt ? m[0] === ">" ? (l = n ?? ce, S = -1) : m[1] === void 0 ? S = -2 : (S = l.lastIndex - m[2].length, p = m[1], l = m[3] === void 0 ? zt : m[3] === '"' ? Ts : As) : l === Ts || l === As ? l = zt : l === Es || l === ws ? l = ce : (l = zt, n = void 0);
    const E = l === zt && s[c + 1].startsWith("/>") ? " " : "";
    r += l === ce ? d + _o : S >= 0 ? (i.push(p), d.slice(0, S) + Di + d.slice(S) + Tt + E) : d + Tt + (S === -2 ? (i.push(void 0), c) : E);
  }
  return [un(s, r + (s[e] || "<?>") + (t === 2 ? "</svg>" : "")), i];
};
class ge {
  constructor({ strings: t, _$litType$: e }, i) {
    let n;
    this.parts = [];
    let r = 0, l = 0;
    const c = t.length - 1, d = this.parts, [p, m] = vo(t, e);
    if (this.el = ge.createElement(p, i), Ut.currentNode = this.el.content, e === 2) {
      const S = this.el.content, _ = S.firstChild;
      _.remove(), S.append(..._.childNodes);
    }
    for (; (n = Ut.nextNode()) !== null && d.length < c; ) {
      if (n.nodeType === 1) {
        if (n.hasAttributes()) {
          const S = [];
          for (const _ of n.getAttributeNames()) if (_.endsWith(Di) || _.startsWith(Tt)) {
            const E = m[l++];
            if (S.push(_), E !== void 0) {
              const O = n.getAttribute(E.toLowerCase() + Di).split(Tt), R = /([.?@])?(.*)/.exec(E);
              d.push({ type: 1, index: r, name: R[2], strings: O, ctor: R[1] === "." ? So : R[1] === "?" ? wo : R[1] === "@" ? Ao : qe });
            } else d.push({ type: 6, index: r });
          }
          for (const _ of S) n.removeAttribute(_);
        }
        if (hn.test(n.tagName)) {
          const S = n.textContent.split(Tt), _ = S.length - 1;
          if (_ > 0) {
            n.textContent = te ? te.emptyScript : "";
            for (let E = 0; E < _; E++) n.append(S[E], me()), Ut.nextNode(), d.push({ type: 2, index: ++r });
            n.append(S[_], me());
          }
        }
      } else if (n.nodeType === 8) if (n.data === an) d.push({ type: 2, index: r });
      else {
        let S = -1;
        for (; (S = n.data.indexOf(Tt, S + 1)) !== -1; ) d.push({ type: 7, index: r }), S += Tt.length - 1;
      }
      r++;
    }
  }
  static createElement(t, e) {
    const i = Ft.createElement("template");
    return i.innerHTML = t, i;
  }
}
function ee(s, t, e = s, i) {
  var n, r, l, c;
  if (t === _t) return t;
  let d = i !== void 0 ? (n = e._$Co) === null || n === void 0 ? void 0 : n[i] : e._$Cl;
  const p = _e(t) ? void 0 : t._$litDirective$;
  return d?.constructor !== p && ((r = d?._$AO) === null || r === void 0 || r.call(d, !1), p === void 0 ? d = void 0 : (d = new p(s), d._$AT(s, e, i)), i !== void 0 ? ((l = (c = e)._$Co) !== null && l !== void 0 ? l : c._$Co = [])[i] = d : e._$Cl = d), d !== void 0 && (t = ee(s, d._$AS(s, t.values), d, i)), t;
}
class bo {
  constructor(t, e) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = e;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    var e;
    const { el: { content: i }, parts: n } = this._$AD, r = ((e = t?.creationScope) !== null && e !== void 0 ? e : Ft).importNode(i, !0);
    Ut.currentNode = r;
    let l = Ut.nextNode(), c = 0, d = 0, p = n[0];
    for (; p !== void 0; ) {
      if (c === p.index) {
        let m;
        p.type === 2 ? m = new ie(l, l.nextSibling, this, t) : p.type === 1 ? m = new p.ctor(l, p.name, p.strings, this, t) : p.type === 6 && (m = new To(l, this, t)), this._$AV.push(m), p = n[++d];
      }
      c !== p?.index && (l = Ut.nextNode(), c++);
    }
    return Ut.currentNode = Ft, r;
  }
  v(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class ie {
  constructor(t, e, i, n) {
    var r;
    this.type = 2, this._$AH = F, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = n, this._$Cp = (r = n?.isConnected) === null || r === void 0 || r;
  }
  get _$AU() {
    var t, e;
    return (e = (t = this._$AM) === null || t === void 0 ? void 0 : t._$AU) !== null && e !== void 0 ? e : this._$Cp;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const e = this._$AM;
    return e !== void 0 && t?.nodeType === 11 && (t = e.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, e = this) {
    t = ee(this, t, e), _e(t) ? t === F || t == null || t === "" ? (this._$AH !== F && this._$AR(), this._$AH = F) : t !== this._$AH && t !== _t && this._(t) : t._$litType$ !== void 0 ? this.g(t) : t.nodeType !== void 0 ? this.$(t) : go(t) ? this.T(t) : this._(t);
  }
  k(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  $(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.k(t));
  }
  _(t) {
    this._$AH !== F && _e(this._$AH) ? this._$AA.nextSibling.data = t : this.$(Ft.createTextNode(t)), this._$AH = t;
  }
  g(t) {
    var e;
    const { values: i, _$litType$: n } = t, r = typeof n == "number" ? this._$AC(t) : (n.el === void 0 && (n.el = ge.createElement(un(n.h, n.h[0]), this.options)), n);
    if (((e = this._$AH) === null || e === void 0 ? void 0 : e._$AD) === r) this._$AH.v(i);
    else {
      const l = new bo(r, this), c = l.u(this.options);
      l.v(i), this.$(c), this._$AH = l;
    }
  }
  _$AC(t) {
    let e = xs.get(t.strings);
    return e === void 0 && xs.set(t.strings, e = new ge(t)), e;
  }
  T(t) {
    cn(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, n = 0;
    for (const r of t) n === e.length ? e.push(i = new ie(this.k(me()), this.k(me()), this, this.options)) : i = e[n], i._$AI(r), n++;
    n < e.length && (this._$AR(i && i._$AB.nextSibling, n), e.length = n);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    var i;
    for ((i = this._$AP) === null || i === void 0 || i.call(this, !1, !0, e); t && t !== this._$AB; ) {
      const n = t.nextSibling;
      t.remove(), t = n;
    }
  }
  setConnected(t) {
    var e;
    this._$AM === void 0 && (this._$Cp = t, (e = this._$AP) === null || e === void 0 || e.call(this, t));
  }
}
class qe {
  constructor(t, e, i, n, r) {
    this.type = 1, this._$AH = F, this._$AN = void 0, this.element = t, this.name = e, this._$AM = n, this.options = r, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = F;
  }
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t, e = this, i, n) {
    const r = this.strings;
    let l = !1;
    if (r === void 0) t = ee(this, t, e, 0), l = !_e(t) || t !== this._$AH && t !== _t, l && (this._$AH = t);
    else {
      const c = t;
      let d, p;
      for (t = r[0], d = 0; d < r.length - 1; d++) p = ee(this, c[i + d], e, d), p === _t && (p = this._$AH[d]), l || (l = !_e(p) || p !== this._$AH[d]), p === F ? t = F : t !== F && (t += (p ?? "") + r[d + 1]), this._$AH[d] = p;
    }
    l && !n && this.j(t);
  }
  j(t) {
    t === F ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
class So extends qe {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === F ? void 0 : t;
  }
}
const Eo = te ? te.emptyScript : "";
class wo extends qe {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    t && t !== F ? this.element.setAttribute(this.name, Eo) : this.element.removeAttribute(this.name);
  }
}
class Ao extends qe {
  constructor(t, e, i, n, r) {
    super(t, e, i, n, r), this.type = 5;
  }
  _$AI(t, e = this) {
    var i;
    if ((t = (i = ee(this, t, e, 0)) !== null && i !== void 0 ? i : F) === _t) return;
    const n = this._$AH, r = t === F && n !== F || t.capture !== n.capture || t.once !== n.once || t.passive !== n.passive, l = t !== F && (n === F || r);
    r && this.element.removeEventListener(this.name, this, n), l && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    var e, i;
    typeof this._$AH == "function" ? this._$AH.call((i = (e = this.options) === null || e === void 0 ? void 0 : e.host) !== null && i !== void 0 ? i : this.element, t) : this._$AH.handleEvent(t);
  }
}
class To {
  constructor(t, e, i) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    ee(this, t);
  }
}
const xo = { I: ie }, Cs = Be.litHtmlPolyfillSupport;
Cs?.(ge, ie), ((gi = Be.litHtmlVersions) !== null && gi !== void 0 ? gi : Be.litHtmlVersions = []).push("2.8.0");
const Co = (s, t, e) => {
  var i, n;
  const r = (i = e?.renderBefore) !== null && i !== void 0 ? i : t;
  let l = r._$litPart$;
  if (l === void 0) {
    const c = (n = e?.renderBefore) !== null && n !== void 0 ? n : null;
    r._$litPart$ = l = new ie(t.insertBefore(me(), c), c, void 0, e ?? {});
  }
  return l._$AI(s), l;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
var vi, bi;
let Jt = class extends Xt {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    var t, e;
    const i = super.createRenderRoot();
    return (t = (e = this.renderOptions).renderBefore) !== null && t !== void 0 || (e.renderBefore = i.firstChild), i;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = Co(e, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    var t;
    super.connectedCallback(), (t = this._$Do) === null || t === void 0 || t.setConnected(!0);
  }
  disconnectedCallback() {
    var t;
    super.disconnectedCallback(), (t = this._$Do) === null || t === void 0 || t.setConnected(!1);
  }
  render() {
    return _t;
  }
};
Jt.finalized = !0, Jt._$litElement$ = !0, (vi = globalThis.litElementHydrateSupport) === null || vi === void 0 || vi.call(globalThis, { LitElement: Jt });
const $s = globalThis.litElementPolyfillSupport;
$s?.({ LitElement: Jt });
((bi = globalThis.litElementVersions) !== null && bi !== void 0 ? bi : globalThis.litElementVersions = []).push("3.3.3");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ye = { CHILD: 2 }, Hi = (s) => (...t) => ({ _$litDirective$: s, values: t });
let Vi = class {
  constructor(t) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t, e, i) {
    this._$Ct = t, this._$AM = e, this._$Ci = i;
  }
  _$AS(t, e) {
    return this.update(t, e);
  }
  update(t, e) {
    return this.render(...e);
  }
};
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { I: $o } = xo, Ro = (s) => s.strings === void 0, Rs = () => document.createComment(""), he = (s, t, e) => {
  var i;
  const n = s._$AA.parentNode, r = t === void 0 ? s._$AB : t._$AA;
  if (e === void 0) {
    const l = n.insertBefore(Rs(), r), c = n.insertBefore(Rs(), r);
    e = new $o(l, c, s, s.options);
  } else {
    const l = e._$AB.nextSibling, c = e._$AM, d = c !== s;
    if (d) {
      let p;
      (i = e._$AQ) === null || i === void 0 || i.call(e, s), e._$AM = s, e._$AP !== void 0 && (p = s._$AU) !== c._$AU && e._$AP(p);
    }
    if (l !== r || d) {
      let p = e._$AA;
      for (; p !== l; ) {
        const m = p.nextSibling;
        n.insertBefore(p, r), p = m;
      }
    }
  }
  return e;
}, Nt = (s, t, e = s) => (s._$AI(t, e), s), Oo = {}, Mo = (s, t = Oo) => s._$AH = t, Lo = (s) => s._$AH, Si = (s) => {
  var t;
  (t = s._$AP) === null || t === void 0 || t.call(s, !1, !0);
  let e = s._$AA;
  const i = s._$AB.nextSibling;
  for (; e !== i; ) {
    const n = e.nextSibling;
    e.remove(), e = n;
  }
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const fe = (s, t) => {
  var e, i;
  const n = s._$AN;
  if (n === void 0) return !1;
  for (const r of n) (i = (e = r)._$AO) === null || i === void 0 || i.call(e, t, !1), fe(r, t);
  return !0;
}, je = (s) => {
  let t, e;
  do {
    if ((t = s._$AM) === void 0) break;
    e = t._$AN, e.delete(s), s = t;
  } while (e?.size === 0);
}, dn = (s) => {
  for (let t; t = s._$AM; s = t) {
    let e = t._$AN;
    if (e === void 0) t._$AN = e = /* @__PURE__ */ new Set();
    else if (e.has(s)) break;
    e.add(s), zo(t);
  }
};
function ko(s) {
  this._$AN !== void 0 ? (je(this), this._$AM = s, dn(this)) : this._$AM = s;
}
function Do(s, t = !1, e = 0) {
  const i = this._$AH, n = this._$AN;
  if (n !== void 0 && n.size !== 0) if (t) if (Array.isArray(i)) for (let r = e; r < i.length; r++) fe(i[r], !1), je(i[r]);
  else i != null && (fe(i, !1), je(i));
  else fe(this, s);
}
const zo = (s) => {
  var t, e, i, n;
  s.type == Ye.CHILD && ((t = (i = s)._$AP) !== null && t !== void 0 || (i._$AP = Do), (e = (n = s)._$AQ) !== null && e !== void 0 || (n._$AQ = ko));
};
let No = class extends Vi {
  constructor() {
    super(...arguments), this._$AN = void 0;
  }
  _$AT(t, e, i) {
    super._$AT(t, e, i), dn(this), this.isConnected = t._$AU;
  }
  _$AO(t, e = !0) {
    var i, n;
    t !== this.isConnected && (this.isConnected = t, t ? (i = this.reconnected) === null || i === void 0 || i.call(this) : (n = this.disconnected) === null || n === void 0 || n.call(this)), e && (fe(this, t), je(this));
  }
  setValue(t) {
    if (Ro(this._$Ct)) this._$Ct._$AI(t, this);
    else {
      const e = [...this._$Ct._$AH];
      e[this._$Ci] = t, this._$Ct._$AI(e, this, 0);
    }
  }
  disconnected() {
  }
  reconnected() {
  }
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Os = (s, t, e) => {
  const i = /* @__PURE__ */ new Map();
  for (let n = t; n <= e; n++) i.set(s[n], n);
  return i;
}, Io = Hi(class extends Vi {
  constructor(s) {
    if (super(s), s.type !== Ye.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  ct(s, t, e) {
    let i;
    e === void 0 ? e = t : t !== void 0 && (i = t);
    const n = [], r = [];
    let l = 0;
    for (const c of s) n[l] = i ? i(c, l) : l, r[l] = e(c, l), l++;
    return { values: r, keys: n };
  }
  render(s, t, e) {
    return this.ct(s, t, e).values;
  }
  update(s, [t, e, i]) {
    var n;
    const r = Lo(s), { values: l, keys: c } = this.ct(t, e, i);
    if (!Array.isArray(r)) return this.ut = c, l;
    const d = (n = this.ut) !== null && n !== void 0 ? n : this.ut = [], p = [];
    let m, S, _ = 0, E = r.length - 1, O = 0, R = l.length - 1;
    for (; _ <= E && O <= R; ) if (r[_] === null) _++;
    else if (r[E] === null) E--;
    else if (d[_] === c[O]) p[O] = Nt(r[_], l[O]), _++, O++;
    else if (d[E] === c[R]) p[R] = Nt(r[E], l[R]), E--, R--;
    else if (d[_] === c[R]) p[R] = Nt(r[_], l[R]), he(s, p[R + 1], r[_]), _++, R--;
    else if (d[E] === c[O]) p[O] = Nt(r[E], l[O]), he(s, r[_], r[E]), E--, O++;
    else if (m === void 0 && (m = Os(c, O, R), S = Os(d, _, E)), m.has(d[_])) if (m.has(d[E])) {
      const x = S.get(c[O]), z = x !== void 0 ? r[x] : null;
      if (z === null) {
        const ot = he(s, r[_]);
        Nt(ot, l[O]), p[O] = ot;
      } else p[O] = Nt(z, l[O]), he(s, r[_], z), r[x] = null;
      O++;
    } else Si(r[E]), E--;
    else Si(r[_]), _++;
    for (; O <= R; ) {
      const x = he(s, p[R + 1]);
      Nt(x, l[O]), p[O++] = x;
    }
    for (; _ <= E; ) {
      const x = r[_++];
      x !== null && Si(x);
    }
    return this.ut = c, Mo(s, p), _t;
  }
});
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class Ke extends Event {
  constructor(t) {
    super(Ke.eventName, { bubbles: !1 }), this.first = t.first, this.last = t.last;
  }
}
Ke.eventName = "rangeChanged";
class Xe extends Event {
  constructor(t) {
    super(Xe.eventName, { bubbles: !1 }), this.first = t.first, this.last = t.last;
  }
}
Xe.eventName = "visibilityChanged";
class Ze extends Event {
  constructor() {
    super(Ze.eventName, { bubbles: !1 });
  }
}
Ze.eventName = "unpinned";
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class Po {
  constructor(t) {
    this._element = null;
    const e = t ?? window;
    this._node = e, t && (this._element = t);
  }
  get element() {
    return this._element || document.scrollingElement || document.documentElement;
  }
  get scrollTop() {
    return this.element.scrollTop || window.scrollY;
  }
  get scrollLeft() {
    return this.element.scrollLeft || window.scrollX;
  }
  get scrollHeight() {
    return this.element.scrollHeight;
  }
  get scrollWidth() {
    return this.element.scrollWidth;
  }
  get viewportHeight() {
    return this._element ? this._element.getBoundingClientRect().height : window.innerHeight;
  }
  get viewportWidth() {
    return this._element ? this._element.getBoundingClientRect().width : window.innerWidth;
  }
  get maxScrollTop() {
    return this.scrollHeight - this.viewportHeight;
  }
  get maxScrollLeft() {
    return this.scrollWidth - this.viewportWidth;
  }
}
class Uo extends Po {
  constructor(t, e) {
    super(e), this._clients = /* @__PURE__ */ new Set(), this._retarget = null, this._end = null, this.__destination = null, this.correctingScrollError = !1, this._checkForArrival = this._checkForArrival.bind(this), this._updateManagedScrollTo = this._updateManagedScrollTo.bind(this), this.scrollTo = this.scrollTo.bind(this), this.scrollBy = this.scrollBy.bind(this);
    const i = this._node;
    this._originalScrollTo = i.scrollTo, this._originalScrollBy = i.scrollBy, this._originalScroll = i.scroll, this._attach(t);
  }
  get _destination() {
    return this.__destination;
  }
  get scrolling() {
    return this._destination !== null;
  }
  scrollTo(t, e) {
    const i = typeof t == "number" && typeof e == "number" ? { left: t, top: e } : t;
    this._scrollTo(i);
  }
  scrollBy(t, e) {
    const i = typeof t == "number" && typeof e == "number" ? { left: t, top: e } : t;
    i.top !== void 0 && (i.top += this.scrollTop), i.left !== void 0 && (i.left += this.scrollLeft), this._scrollTo(i);
  }
  _nativeScrollTo(t) {
    this._originalScrollTo.bind(this._element || window)(t);
  }
  _scrollTo(t, e = null, i = null) {
    this._end !== null && this._end(), t.behavior === "smooth" ? (this._setDestination(t), this._retarget = e, this._end = i) : this._resetScrollState(), this._nativeScrollTo(t);
  }
  _setDestination(t) {
    let { top: e, left: i } = t;
    return e = e === void 0 ? void 0 : Math.max(0, Math.min(e, this.maxScrollTop)), i = i === void 0 ? void 0 : Math.max(0, Math.min(i, this.maxScrollLeft)), this._destination !== null && i === this._destination.left && e === this._destination.top ? !1 : (this.__destination = { top: e, left: i, behavior: "smooth" }, !0);
  }
  _resetScrollState() {
    this.__destination = null, this._retarget = null, this._end = null;
  }
  _updateManagedScrollTo(t) {
    this._destination && this._setDestination(t) && this._nativeScrollTo(this._destination);
  }
  managedScrollTo(t, e, i) {
    return this._scrollTo(t, e, i), this._updateManagedScrollTo;
  }
  correctScrollError(t) {
    this.correctingScrollError = !0, requestAnimationFrame(() => requestAnimationFrame(() => this.correctingScrollError = !1)), this._nativeScrollTo(t), this._retarget && this._setDestination(this._retarget()), this._destination && this._nativeScrollTo(this._destination);
  }
  _checkForArrival() {
    if (this._destination !== null) {
      const { scrollTop: t, scrollLeft: e } = this;
      let { top: i, left: n } = this._destination;
      i = Math.min(i || 0, this.maxScrollTop), n = Math.min(n || 0, this.maxScrollLeft);
      const r = Math.abs(i - t), l = Math.abs(n - e);
      r < 1 && l < 1 && (this._end && this._end(), this._resetScrollState());
    }
  }
  detach(t) {
    return this._clients.delete(t), this._clients.size === 0 && (this._node.scrollTo = this._originalScrollTo, this._node.scrollBy = this._originalScrollBy, this._node.scroll = this._originalScroll, this._node.removeEventListener("scroll", this._checkForArrival)), null;
  }
  _attach(t) {
    this._clients.add(t), this._clients.size === 1 && (this._node.scrollTo = this.scrollTo, this._node.scrollBy = this.scrollBy, this._node.scroll = this.scrollTo, this._node.addEventListener("scroll", this._checkForArrival));
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
let Ms = typeof window < "u" ? window.ResizeObserver : void 0;
const Fo = Symbol("virtualizerRef"), Ne = "virtualizer-sizer";
let Ls;
class Ho {
  constructor(t) {
    if (this._benchmarkStart = null, this._layout = null, this._clippingAncestors = [], this._scrollSize = null, this._scrollError = null, this._childrenPos = null, this._childMeasurements = null, this._toBeMeasured = /* @__PURE__ */ new Map(), this._rangeChanged = !0, this._itemsChanged = !0, this._visibilityChanged = !0, this._scrollerController = null, this._isScroller = !1, this._sizer = null, this._hostElementRO = null, this._childrenRO = null, this._mutationObserver = null, this._scrollEventListeners = [], this._scrollEventListenerOptions = {
      passive: !0
    }, this._loadListener = this._childLoaded.bind(this), this._scrollIntoViewTarget = null, this._updateScrollIntoViewCoordinates = null, this._items = [], this._first = -1, this._last = -1, this._firstVisible = -1, this._lastVisible = -1, this._scheduled = /* @__PURE__ */ new WeakSet(), this._measureCallback = null, this._measureChildOverride = null, this._layoutCompletePromise = null, this._layoutCompleteResolver = null, this._layoutCompleteRejecter = null, this._pendingLayoutComplete = null, this._layoutInitialized = null, this._connected = !1, !t)
      throw new Error("Virtualizer constructor requires a configuration object");
    if (t.hostElement)
      this._init(t);
    else
      throw new Error('Virtualizer configuration requires the "hostElement" property');
  }
  set items(t) {
    Array.isArray(t) && t !== this._items && (this._itemsChanged = !0, this._items = t, this._schedule(this._updateLayout));
  }
  _init(t) {
    this._isScroller = !!t.scroller, this._initHostElement(t);
    const e = t.layout || {};
    this._layoutInitialized = this._initLayout(e);
  }
  _initObservers() {
    this._mutationObserver = new MutationObserver(this._finishDOMUpdate.bind(this)), this._hostElementRO = new Ms(() => this._hostElementSizeChanged()), this._childrenRO = new Ms(this._childrenSizeChanged.bind(this));
  }
  _initHostElement(t) {
    const e = this._hostElement = t.hostElement;
    this._applyVirtualizerStyles(), e[Fo] = this;
  }
  connected() {
    this._initObservers();
    const t = this._isScroller;
    this._clippingAncestors = jo(this._hostElement, t), this._scrollerController = new Uo(this, this._clippingAncestors[0]), this._schedule(this._updateLayout), this._observeAndListen(), this._connected = !0;
  }
  _observeAndListen() {
    this._mutationObserver.observe(this._hostElement, { childList: !0 }), this._hostElementRO.observe(this._hostElement), this._scrollEventListeners.push(window), window.addEventListener("scroll", this, this._scrollEventListenerOptions), this._clippingAncestors.forEach((t) => {
      t.addEventListener("scroll", this, this._scrollEventListenerOptions), this._scrollEventListeners.push(t), this._hostElementRO.observe(t);
    }), this._hostElementRO.observe(this._scrollerController.element), this._children.forEach((t) => this._childrenRO.observe(t)), this._scrollEventListeners.forEach((t) => t.addEventListener("scroll", this, this._scrollEventListenerOptions));
  }
  disconnected() {
    this._scrollEventListeners.forEach((t) => t.removeEventListener("scroll", this, this._scrollEventListenerOptions)), this._scrollEventListeners = [], this._clippingAncestors = [], this._scrollerController?.detach(this), this._scrollerController = null, this._mutationObserver?.disconnect(), this._mutationObserver = null, this._hostElementRO?.disconnect(), this._hostElementRO = null, this._childrenRO?.disconnect(), this._childrenRO = null, this._rejectLayoutCompletePromise("disconnected"), this._connected = !1;
  }
  _applyVirtualizerStyles() {
    const e = this._hostElement.style;
    e.display = e.display || "block", e.position = e.position || "relative", e.contain = e.contain || "size layout", this._isScroller && (e.overflow = e.overflow || "auto", e.minHeight = e.minHeight || "150px");
  }
  _getSizer() {
    const t = this._hostElement;
    if (!this._sizer) {
      let e = t.querySelector(`[${Ne}]`);
      e || (e = document.createElement("div"), e.setAttribute(Ne, ""), t.appendChild(e)), Object.assign(e.style, {
        position: "absolute",
        margin: "-2px 0 0 0",
        padding: 0,
        visibility: "hidden",
        fontSize: "2px"
      }), e.textContent = "&nbsp;", e.setAttribute(Ne, ""), this._sizer = e;
    }
    return this._sizer;
  }
  async updateLayoutConfig(t) {
    await this._layoutInitialized;
    const e = t.type || // The new config is compatible with the current layout,
    // so we update the config and return true to indicate
    // a successful update
    Ls;
    if (typeof e == "function" && this._layout instanceof e) {
      const i = { ...t };
      return delete i.type, this._layout.config = i, !0;
    }
    return !1;
  }
  async _initLayout(t) {
    let e, i;
    if (typeof t.type == "function") {
      i = t.type;
      const n = { ...t };
      delete n.type, e = n;
    } else
      e = t;
    i === void 0 && (Ls = i = await Promise.reject(new Error("A virtualizer layout is required"))), this._layout = new i((n) => this._handleLayoutMessage(n), e), this._layout.measureChildren && typeof this._layout.updateItemSizes == "function" && (typeof this._layout.measureChildren == "function" && (this._measureChildOverride = this._layout.measureChildren), this._measureCallback = this._layout.updateItemSizes.bind(this._layout)), this._layout.listenForChildLoadEvents && this._hostElement.addEventListener("load", this._loadListener, !0), this._schedule(this._updateLayout);
  }
  // TODO (graynorton): Rework benchmarking so that it has no API and
  // instead is always on except in production builds
  startBenchmarking() {
    this._benchmarkStart === null && (this._benchmarkStart = window.performance.now());
  }
  stopBenchmarking() {
    if (this._benchmarkStart !== null) {
      const t = window.performance.now(), e = t - this._benchmarkStart, n = performance.getEntriesByName("uv-virtualizing", "measure").filter((r) => r.startTime >= this._benchmarkStart && r.startTime < t).reduce((r, l) => r + l.duration, 0);
      return this._benchmarkStart = null, { timeElapsed: e, virtualizationTime: n };
    }
    return null;
  }
  _measureChildren() {
    const t = {}, e = this._children, i = this._measureChildOverride || this._measureChild;
    for (let n = 0; n < e.length; n++) {
      const r = e[n], l = this._first + n;
      (this._itemsChanged || this._toBeMeasured.has(r)) && (t[l] = i.call(this, r, this._items[l]));
    }
    this._childMeasurements = t, this._schedule(this._updateLayout), this._toBeMeasured.clear();
  }
  /**
   * Returns the width, height, and margins of the given child.
   */
  _measureChild(t) {
    const { width: e, height: i } = t.getBoundingClientRect();
    return Object.assign({ width: e, height: i }, Vo(t));
  }
  async _schedule(t) {
    this._scheduled.has(t) || (this._scheduled.add(t), await Promise.resolve(), this._scheduled.delete(t), t.call(this));
  }
  async _updateDOM(t) {
    this._scrollSize = t.scrollSize, this._adjustRange(t.range), this._childrenPos = t.childPositions, this._scrollError = t.scrollError || null;
    const { _rangeChanged: e, _itemsChanged: i } = this;
    this._visibilityChanged && (this._notifyVisibility(), this._visibilityChanged = !1), (e || i) && (this._notifyRange(), this._rangeChanged = !1), this._finishDOMUpdate();
  }
  _finishDOMUpdate() {
    this._connected && (this._children.forEach((t) => this._childrenRO.observe(t)), this._checkScrollIntoViewTarget(this._childrenPos), this._positionChildren(this._childrenPos), this._sizeHostElement(this._scrollSize), this._correctScrollError(), this._benchmarkStart && "mark" in window.performance && window.performance.mark("uv-end"));
  }
  _updateLayout() {
    this._layout && this._connected && (this._layout.items = this._items, this._updateView(), this._childMeasurements !== null && (this._measureCallback && this._measureCallback(this._childMeasurements), this._childMeasurements = null), this._layout.reflowIfNeeded(), this._benchmarkStart && "mark" in window.performance && window.performance.mark("uv-end"));
  }
  _handleScrollEvent() {
    if (this._benchmarkStart && "mark" in window.performance) {
      try {
        window.performance.measure("uv-virtualizing", "uv-start", "uv-end");
      } catch (t) {
        console.warn("Error measuring performance data: ", t);
      }
      window.performance.mark("uv-start");
    }
    this._scrollerController.correctingScrollError === !1 && this._layout?.unpin(), this._schedule(this._updateLayout);
  }
  handleEvent(t) {
    switch (t.type) {
      case "scroll":
        (t.currentTarget === window || this._clippingAncestors.includes(t.currentTarget)) && this._handleScrollEvent();
        break;
      default:
        console.warn("event not handled", t);
    }
  }
  _handleLayoutMessage(t) {
    t.type === "stateChanged" ? this._updateDOM(t) : t.type === "visibilityChanged" ? (this._firstVisible = t.firstVisible, this._lastVisible = t.lastVisible, this._notifyVisibility()) : t.type === "unpinned" && this._hostElement.dispatchEvent(new Ze());
  }
  get _children() {
    const t = [];
    let e = this._hostElement.firstElementChild;
    for (; e; )
      e.hasAttribute(Ne) || t.push(e), e = e.nextElementSibling;
    return t;
  }
  _updateView() {
    const t = this._hostElement, e = this._scrollerController?.element, i = this._layout;
    if (t && e && i) {
      let n, r, l, c;
      const d = t.getBoundingClientRect();
      n = 0, r = 0, l = window.innerHeight, c = window.innerWidth;
      const p = this._clippingAncestors.map((z) => z.getBoundingClientRect());
      p.unshift(d);
      for (const z of p)
        n = Math.max(n, z.top), r = Math.max(r, z.left), l = Math.min(l, z.bottom), c = Math.min(c, z.right);
      const m = e.getBoundingClientRect(), S = {
        left: d.left - m.left,
        top: d.top - m.top
      }, _ = {
        width: e.scrollWidth,
        height: e.scrollHeight
      }, E = n - d.top + t.scrollTop, O = r - d.left + t.scrollLeft, R = Math.max(0, l - n), x = Math.max(0, c - r);
      i.viewportSize = { width: x, height: R }, i.viewportScroll = { top: E, left: O }, i.totalScrollSize = _, i.offsetWithinScroller = S;
    }
  }
  /**
   * Styles the host element so that its size reflects the
   * total size of all items.
   */
  _sizeHostElement(t) {
    const i = t && t.width !== null ? Math.min(82e5, t.width) : 0, n = t && t.height !== null ? Math.min(82e5, t.height) : 0;
    if (this._isScroller)
      this._getSizer().style.transform = `translate(${i}px, ${n}px)`;
    else {
      const r = this._hostElement.style;
      r.minWidth = i ? `${i}px` : "100%", r.minHeight = n ? `${n}px` : "100%";
    }
  }
  /**
   * Sets the top and left transform style of the children from the values in
   * pos.
   */
  _positionChildren(t) {
    t && t.forEach(({ top: e, left: i, width: n, height: r, xOffset: l, yOffset: c }, d) => {
      const p = this._children[d - this._first];
      p && (p.style.position = "absolute", p.style.boxSizing = "border-box", p.style.transform = `translate(${i}px, ${e}px)`, n !== void 0 && (p.style.width = n + "px"), r !== void 0 && (p.style.height = r + "px"), p.style.left = l === void 0 ? null : l + "px", p.style.top = c === void 0 ? null : c + "px");
    });
  }
  async _adjustRange(t) {
    const { _first: e, _last: i, _firstVisible: n, _lastVisible: r } = this;
    this._first = t.first, this._last = t.last, this._firstVisible = t.firstVisible, this._lastVisible = t.lastVisible, this._rangeChanged = this._rangeChanged || this._first !== e || this._last !== i, this._visibilityChanged = this._visibilityChanged || this._firstVisible !== n || this._lastVisible !== r;
  }
  _correctScrollError() {
    if (this._scrollError) {
      const { scrollTop: t, scrollLeft: e } = this._scrollerController, { top: i, left: n } = this._scrollError;
      this._scrollError = null, this._scrollerController.correctScrollError({
        top: t - i,
        left: e - n
      });
    }
  }
  element(t) {
    return t === 1 / 0 && (t = this._items.length - 1), this._items?.[t] === void 0 ? void 0 : {
      scrollIntoView: (e = {}) => this._scrollElementIntoView({ ...e, index: t })
    };
  }
  _scrollElementIntoView(t) {
    if (t.index >= this._first && t.index <= this._last)
      this._children[t.index - this._first].scrollIntoView(t);
    else if (t.index = Math.min(t.index, this._items.length - 1), t.behavior === "smooth") {
      const e = this._layout.getScrollIntoViewCoordinates(t), { behavior: i } = t;
      this._updateScrollIntoViewCoordinates = this._scrollerController.managedScrollTo(Object.assign(e, { behavior: i }), () => this._layout.getScrollIntoViewCoordinates(t), () => this._scrollIntoViewTarget = null), this._scrollIntoViewTarget = t;
    } else
      this._layout.pin = t;
  }
  /**
   * If we are smoothly scrolling to an element and the target element
   * is in the DOM, we update our target coordinates as needed
   */
  _checkScrollIntoViewTarget(t) {
    const { index: e } = this._scrollIntoViewTarget || {};
    e && t?.has(e) && this._updateScrollIntoViewCoordinates(this._layout.getScrollIntoViewCoordinates(this._scrollIntoViewTarget));
  }
  /**
   * Emits a rangechange event with the current first, last, firstVisible, and
   * lastVisible.
   */
  _notifyRange() {
    this._hostElement.dispatchEvent(new Ke({ first: this._first, last: this._last }));
  }
  _notifyVisibility() {
    this._hostElement.dispatchEvent(new Xe({
      first: this._firstVisible,
      last: this._lastVisible
    }));
  }
  get layoutComplete() {
    return this._layoutCompletePromise || (this._layoutCompletePromise = new Promise((t, e) => {
      this._layoutCompleteResolver = t, this._layoutCompleteRejecter = e;
    })), this._layoutCompletePromise;
  }
  _rejectLayoutCompletePromise(t) {
    this._layoutCompleteRejecter !== null && this._layoutCompleteRejecter(t), this._resetLayoutCompleteState();
  }
  _scheduleLayoutComplete() {
    this._layoutCompletePromise && this._pendingLayoutComplete === null && (this._pendingLayoutComplete = requestAnimationFrame(() => requestAnimationFrame(() => this._resolveLayoutCompletePromise())));
  }
  _resolveLayoutCompletePromise() {
    this._layoutCompleteResolver !== null && this._layoutCompleteResolver(), this._resetLayoutCompleteState();
  }
  _resetLayoutCompleteState() {
    this._layoutCompletePromise = null, this._layoutCompleteResolver = null, this._layoutCompleteRejecter = null, this._pendingLayoutComplete = null;
  }
  /**
   * Render and update the view at the next opportunity with the given
   * hostElement size.
   */
  _hostElementSizeChanged() {
    this._schedule(this._updateLayout);
  }
  // TODO (graynorton): Rethink how this works. Probably child loading is too specific
  // to have dedicated support for; might want some more generic lifecycle hooks for
  // layouts to use. Possibly handle measurement this way, too, or maybe that remains
  // a first-class feature?
  _childLoaded() {
  }
  // This is the callback for the ResizeObserver that watches the
  // virtualizer's children. We land here at the end of every virtualizer
  // update cycle that results in changes to physical items, and we also
  // end up here if one or more children change size independently of
  // the virtualizer update cycle.
  _childrenSizeChanged(t) {
    if (this._layout?.measureChildren) {
      for (const e of t)
        this._toBeMeasured.set(e.target, e.contentRect);
      this._measureChildren();
    }
    this._scheduleLayoutComplete(), this._itemsChanged = !1, this._rangeChanged = !1;
  }
}
function Vo(s) {
  const t = window.getComputedStyle(s);
  return {
    marginTop: Ie(t.marginTop),
    marginRight: Ie(t.marginRight),
    marginBottom: Ie(t.marginBottom),
    marginLeft: Ie(t.marginLeft)
  };
}
function Ie(s) {
  const t = s ? parseFloat(s) : NaN;
  return Number.isNaN(t) ? 0 : t;
}
function ks(s) {
  if (s.assignedSlot !== null)
    return s.assignedSlot;
  if (s.parentElement !== null)
    return s.parentElement;
  const t = s.parentNode;
  return t && t.nodeType === Node.DOCUMENT_FRAGMENT_NODE && t.host || null;
}
function Bo(s, t = !1) {
  const e = [];
  let i = t ? s : ks(s);
  for (; i !== null; )
    e.push(i), i = ks(i);
  return e;
}
function jo(s, t = !1) {
  let e = !1;
  return Bo(s, t).filter((i) => {
    if (e)
      return !1;
    const n = getComputedStyle(i);
    return e = n.position === "fixed", n.overflow !== "visible";
  });
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Wo = (s) => s, Go = (s, t) => ft`${t}: ${JSON.stringify(s, null, 2)}`;
class qo extends No {
  constructor(t) {
    if (super(t), this._virtualizer = null, this._first = 0, this._last = -1, this._renderItem = (e, i) => Go(e, i + this._first), this._keyFunction = (e, i) => Wo(e, i + this._first), this._items = [], t.type !== Ye.CHILD)
      throw new Error("The virtualize directive can only be used in child expressions");
  }
  render(t) {
    t && this._setFunctions(t);
    const e = [];
    if (this._first >= 0 && this._last >= this._first)
      for (let i = this._first; i <= this._last; i++)
        e.push(this._items[i]);
    return Io(e, this._keyFunction, this._renderItem);
  }
  update(t, [e]) {
    this._setFunctions(e);
    const i = this._items !== e.items;
    return this._items = e.items || [], this._virtualizer ? this._updateVirtualizerConfig(t, e) : this._initialize(t, e), i ? _t : this.render();
  }
  async _updateVirtualizerConfig(t, e) {
    if (!await this._virtualizer.updateLayoutConfig(e.layout || {})) {
      const n = t.parentNode;
      this._makeVirtualizer(n, e);
    }
    this._virtualizer.items = this._items;
  }
  _setFunctions(t) {
    const { renderItem: e, keyFunction: i } = t;
    e && (this._renderItem = (n, r) => e(n, r + this._first)), i && (this._keyFunction = (n, r) => i(n, r + this._first));
  }
  _makeVirtualizer(t, e) {
    this._virtualizer && this._virtualizer.disconnected();
    const { layout: i, scroller: n, items: r } = e;
    this._virtualizer = new Ho({ hostElement: t, layout: i, scroller: n }), this._virtualizer.items = r, this._virtualizer.connected();
  }
  _initialize(t, e) {
    const i = t.parentNode;
    i && i.nodeType === 1 && (i.addEventListener("rangeChanged", (n) => {
      this._first = n.first, this._last = n.last, this.setValue(this.render());
    }), this._makeVirtualizer(i, e));
  }
  disconnected() {
    this._virtualizer?.disconnected();
  }
  reconnected() {
    this._virtualizer?.connected();
  }
}
const Yo = Hi(qo), fn = /* @__PURE__ */ new WeakMap();
function Ko(s, t) {
  let e = t;
  for (; e; ) {
    if (fn.get(e) === s)
      return !0;
    e = Object.getPrototypeOf(e);
  }
  return !1;
}
function pn(s) {
  return (t) => {
    if (Ko(s, t))
      return t;
    const e = s(t);
    return fn.set(e, s), e;
  };
}
const zi = "3.0.0", Ds = window.scopedElementsVersions || (window.scopedElementsVersions = []);
Ds.includes(zi) || Ds.push(zi);
const Xo = (s) => (
  /** @type {ScopedElementsHost} */
  class extends s {
    /**
     * Obtains the scoped elements definitions map if specified.
     *
     * @type {ScopedElementsMap=}
     */
    static scopedElements;
    static get scopedElementsVersion() {
      return zi;
    }
    /** @type {CustomElementRegistry=} */
    static __registry;
    /**
     * Obtains the CustomElementRegistry associated to the ShadowRoot.
     *
     * @returns {CustomElementRegistry=}
     */
    get registry() {
      return (
        /** @type {typeof ScopedElementsHost} */
        this.constructor.__registry
      );
    }
    /**
     * Set the CustomElementRegistry associated to the ShadowRoot
     *
     * @param {CustomElementRegistry} registry
     */
    set registry(e) {
      this.constructor.__registry = e;
    }
    /**
     * @param {ShadowRootInit} options
     * @returns {ShadowRoot}
     */
    attachShadow(e) {
      const { scopedElements: i } = (
        /** @type {typeof ScopedElementsHost} */
        this.constructor
      );
      if (!this.registry || // @ts-ignore
      this.registry === this.constructor.__registry && !Object.prototype.hasOwnProperty.call(this.constructor, "__registry")) {
        this.registry = new CustomElementRegistry();
        for (const [r, l] of Object.entries(i ?? {}))
          this.registry.define(r, l);
      }
      return super.attachShadow({
        ...e,
        // The polyfill currently expects the registry to be passed as `customElements`
        customElements: this.registry,
        // But the proposal has moved forward, and renamed it to `registry`
        // For backwards compatibility, we pass it as both
        registry: this.registry
      });
    }
  }
), Zo = pn(Xo), Jo = (s) => (
  /** @type {ScopedElementsHost} */
  class extends Zo(s) {
    createRenderRoot() {
      const { shadowRootOptions: e, elementStyles: i } = (
        /** @type {TypeofLitElement} */
        this.constructor
      ), n = this.attachShadow(e);
      return this.renderOptions.creationScope = n, rn(n, i), this.renderOptions.renderBefore ??= n.firstChild, n;
    }
  }
), Qo = pn(Jo);
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const tr = (s, t) => t.kind === "method" && t.descriptor && !("value" in t.descriptor) ? { ...t, finisher(e) {
  e.createProperty(t.key, s);
} } : { kind: "field", key: Symbol(), placement: "own", descriptor: {}, originalKey: t.key, initializer() {
  typeof t.initializer == "function" && (this[t.key] = t.initializer.call(this));
}, finisher(e) {
  e.createProperty(t.key, s);
} }, er = (s, t, e) => {
  t.constructor.createProperty(e, s);
};
function Bi(s) {
  return (t, e) => e !== void 0 ? er(s, t, e) : tr(s, t);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function gt(s) {
  return Bi({ ...s, state: !0 });
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ir = ({ finisher: s, descriptor: t }) => (e, i) => {
  var n;
  if (i === void 0) {
    const r = (n = e.originalKey) !== null && n !== void 0 ? n : e.key, l = t != null ? { kind: "method", placement: "prototype", key: r, descriptor: t(e.key) } : { ...e, key: r };
    return s != null && (l.finisher = function(c) {
      s(c, r);
    }), l;
  }
  {
    const r = e.constructor;
    t !== void 0 && Object.defineProperty(e, i, t(i)), s?.(r, i);
  }
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function mn(s, t) {
  return ir({ descriptor: (e) => ({ get() {
    var n, r;
    return (r = (n = this.renderRoot) === null || n === void 0 ? void 0 : n.querySelector(s)) !== null && r !== void 0 ? r : null;
  }, enumerable: !0, configurable: !0 }) });
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
var Ei;
((Ei = window.HTMLSlotElement) === null || Ei === void 0 ? void 0 : Ei.prototype.assignedElements) != null;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class Ni extends Vi {
  constructor(t) {
    if (super(t), this.et = F, t.type !== Ye.CHILD) throw Error(this.constructor.directiveName + "() can only be used in child bindings");
  }
  render(t) {
    if (t === F || t == null) return this.ft = void 0, this.et = t;
    if (t === _t) return t;
    if (typeof t != "string") throw Error(this.constructor.directiveName + "() called with a non-string value");
    if (t === this.et) return this.ft;
    this.et = t;
    const e = [t];
    return e.raw = e, this.ft = { _$litType$: this.constructor.resultType, strings: e, values: [] };
  }
}
Ni.directiveName = "unsafeHTML", Ni.resultType = 1;
const _n = Hi(Ni), sr = ':root,:host{--oscd-plugin-internal-primary: var(--oscd-theme-primary, var(--oscd-primary, #2aa198));--oscd-plugin-internal-secondary: var(--oscd-theme-secondary, var(--oscd-secondary, #6c71c4));--oscd-plugin-internal-error: var(--oscd-theme-error, var(--oscd-error, #dc322f));--oscd-plugin-internal-warning: var(--oscd-theme-warning, var(--oscd-warning, #b58900));--oscd-plugin-internal-base03: var(--oscd-theme-base03, var(--oscd-base03, light-dark(#002b36, #fdf6e3)));--oscd-plugin-internal-base02: var(--oscd-theme-base02, var(--oscd-base02, light-dark(#073642, #eee8d5)));--oscd-plugin-internal-base01: var(--oscd-theme-base01, var(--oscd-base01, light-dark(#586e75, #93a1a1)));--oscd-plugin-internal-base00: var(--oscd-theme-base00, var(--oscd-base00, light-dark(#657b83, #839496)));--oscd-plugin-internal-base0: var(--oscd-theme-base0, var(--oscd-base0, light-dark(#839496, #657b83)));--oscd-plugin-internal-base1: var(--oscd-theme-base1, var(--oscd-base1, light-dark(#93a1a1, #586e75)));--oscd-plugin-internal-base2: var(--oscd-theme-base2, var(--oscd-base2, light-dark(#eee8d5, #073642)));--oscd-plugin-internal-base3: var(--oscd-theme-base3, var(--oscd-base3, light-dark(#fdf6e3, #002b36)));--oscd-plugin-internal-yellow: var(--oscd-theme-yellow, var(--oscd-yellow, #b58900));--oscd-plugin-internal-orange: var(--oscd-theme-orange, var(--oscd-orange, #cb4b16));--oscd-plugin-internal-red: var(--oscd-theme-red, var(--oscd-red, #dc322f));--oscd-plugin-internal-magenta: var(--oscd-theme-magenta, var(--oscd-magenta, #d33682));--oscd-plugin-internal-violet: var(--oscd-theme-violet, var(--oscd-violet, #6c71c4));--oscd-plugin-internal-blue: var(--oscd-theme-blue, var(--oscd-blue, #268bd2));--oscd-plugin-internal-cyan: var(--oscd-theme-cyan, var(--oscd-cyan, #2aa198));--oscd-plugin-internal-green: var(--oscd-theme-green, var(--oscd-green, #859900));--oscd-plugin-internal-text-font: var(--oscd-theme-text-font, var(--oscd-text-font, "Roboto"));--oscd-plugin-internal-text-font-mono: var(--oscd-theme-text-font-mono, var(--oscd-text-font-mono, "Roboto Mono"));--oscd-plugin-internal-icon-font: var(--oscd-theme-icon-font, "Material Symbols Outlined");--oscd-plugin-internal-shape: var(--oscd-theme-shape, var(--oscd-shape, 8px));--oscd-plugin-internal-shape-none: 0;--oscd-plugin-internal-shape-extra-small: calc(.5 * var(--oscd-plugin-internal-shape));--oscd-plugin-internal-shape-small: var(--oscd-plugin-internal-shape);--oscd-plugin-internal-shape-medium: calc(1.5 * var(--oscd-plugin-internal-shape));--oscd-plugin-internal-shape-large: calc(2 * var(--oscd-plugin-internal-shape));--oscd-plugin-internal-nav-primary: var(--oscd-compas-theme-nav-primary, var(--oscd-theme-nav-primary, var(--oscd-plugin-internal-cyan)));--oscd-plugin-internal-nav-primary-active: var(--oscd-compas-theme-nav-primary-active, var(--oscd-theme-nav-primary-active, var(--oscd-plugin-internal-violet)));--oscd-plugin-internal-nav-primary-text: var(--oscd-compas-theme-nav-primary-text, var(--oscd-theme-nav-primary-text, #fff));--oscd-plugin-internal-nav-primary-text-active: var(--oscd-compas-theme-nav-primary-text-active, var(--oscd-theme-nav-primary-text-active, #fff))}:root,:host{--mdc-theme-primary: var(--oscd-plugin-internal-primary);--mdc-theme-surface: var(--oscd-plugin-internal-base3);--mdc-theme-on-surface: var(--oscd-plugin-internal-base03);--mdc-shape-none: var(--oscd-plugin-internal-shape-none);--mdc-shape-extra-small: var(--oscd-plugin-internal-shape-extra-small);--mdc-shape-small: var(--oscd-plugin-internal-shape-small);--mdc-shape-medium: var(--oscd-plugin-internal-shape-medium);--mdc-shape-large: var(--oscd-plugin-internal-shape-large);--mdc-icon-font: var(--oscd-plugin-internal-icon-font)}.mdc-text-field--outlined,.mdc-select--outlined,.mdc-select--outlined .mdc-select__anchor{border-radius:var(--oscd-plugin-internal-shape-small)}.mdc-text-field:not(.mdc-text-field--disabled) .mdc-floating-label{color:color-mix(in srgb,var(--oscd-plugin-internal-base02) 60%,transparent)}.mdc-text-field:not(.mdc-text-field--disabled) .mdc-text-field__input{color:color-mix(in srgb,var(--oscd-plugin-internal-base02) 87%,transparent)}.mdc-text-field:not(.mdc-text-field--disabled) .mdc-text-field__icon--leading{color:color-mix(in srgb,var(--oscd-plugin-internal-base02) 54%,transparent)}.mdc-select:not(.mdc-select--disabled) .mdc-select__selected-text{color:color-mix(in srgb,var(--oscd-plugin-internal-base02) 87%,transparent)}.mdc-select:not(.mdc-select--disabled) .mdc-select__dropdown-icon{fill:color-mix(in srgb,var(--oscd-plugin-internal-base02) 54%,transparent)}.mdc-menu .mdc-deprecated-list{color:color-mix(in srgb,var(--oscd-plugin-internal-base02) 87%,transparent)}', nr = '.oscd-icons,.material-icons,.material-icons-outlined,.material-symbols-outlined,.mdc-text-field__icon,.mdc-select__icon{font-family:var(--oscd-plugin-internal-icon-font);font-weight:400;font-style:normal;font-size:24px;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;word-wrap:normal;direction:ltr;-webkit-font-feature-settings:"liga";-webkit-font-smoothing:antialiased}', or = [
  "outline-rounded",
  "outline-sharp",
  "outline",
  "rounded",
  "sharp"
];
function rr(s) {
  return [...Object.keys(s.icons), ...Object.keys(s.aliases ?? {})];
}
function lr(s, t) {
  for (const e of or) {
    const i = `-${e}`;
    if (!s.endsWith(i)) continue;
    const n = s.slice(0, -i.length);
    if (n && t.has(n)) return n;
  }
  return s;
}
function ar(s, t) {
  const e = t.aliases ?? {}, i = /* @__PURE__ */ new Set();
  let n = s;
  for (; e[n]?.parent && !i.has(n); )
    i.add(n), n = e[n].parent;
  return n;
}
function cr(s) {
  const t = new Set(rr(s)), e = /* @__PURE__ */ new Map();
  for (const n of t) {
    const r = lr(ar(n, s), t), l = e.get(r);
    l ? l.push(n) : e.set(r, [n]);
  }
  return { icons: [...e.keys()].sort().map((n) => ({
    base: n,
    label: n.split("-").join("_"),
    search: (e.get(n) ?? []).map((r) => r.toLowerCase().split("_").join("-")).join(" ")
  })), names: t };
}
function zs(s, t, e) {
  const i = t === "rounded" ? "rounded" : t === "sharp" ? "sharp" : "";
  return e === "outline" ? i ? `${s}-outline-${i}` : `${s}-outline` : i ? `${s}-${i}` : s;
}
function Ii(s, t, e, i) {
  const n = zs(t, e, i);
  if (s.has(n)) return n;
  if (i === "outline") {
    const r = zs(t, e, "filled");
    if (s.has(r)) return r;
  }
  return null;
}
function hr(s, t) {
  const e = /* @__PURE__ */ new Set();
  let i = t;
  for (; !e.has(i); ) {
    e.add(i);
    const n = s.icons[i];
    if (n) return n.hidden === !0;
    const r = s.aliases?.[i];
    if (!r) return !1;
    if (r.hidden) return !0;
    i = r.parent;
  }
  return !1;
}
function ur(s, t, e, i, n, r) {
  const l = e.trim().toLowerCase().split("_").join("-"), c = [];
  for (const d of s.icons) {
    if (l && !d.search.includes(l)) continue;
    const p = Ii(s.names, d.base, i, n);
    p && (!r && hr(t, p) || c.push(d));
  }
  return c;
}
const dr = Object.freeze({
  left: 0,
  top: 0,
  width: 16,
  height: 16
}), We = Object.freeze({
  rotate: 0,
  vFlip: !1,
  hFlip: !1
}), gn = Object.freeze({
  ...dr,
  ...We
}), fr = Object.freeze({
  ...gn,
  body: "",
  hidden: !1
}), pr = Object.freeze({
  width: null,
  height: null
}), mr = Object.freeze({
  ...pr,
  ...We
});
function _r(s, t) {
  const e = {};
  !s.hFlip != !t.hFlip && (e.hFlip = !0), !s.vFlip != !t.vFlip && (e.vFlip = !0);
  const i = ((s.rotate || 0) + (t.rotate || 0)) % 4;
  return i && (e.rotate = i), e;
}
function Ns(s, t) {
  const e = _r(s, t);
  for (const i in fr) i in We ? i in s && !(i in e) && (e[i] = We[i]) : i in t ? e[i] = t[i] : i in s && (e[i] = s[i]);
  return e;
}
function gr(s, t) {
  const e = s.icons, i = s.aliases || /* @__PURE__ */ Object.create(null), n = /* @__PURE__ */ Object.create(null);
  function r(l) {
    if (e[l]) return n[l] = [];
    if (!(l in n)) {
      n[l] = null;
      const c = i[l] && i[l].parent, d = c && r(c);
      d && (n[l] = [c].concat(d));
    }
    return n[l];
  }
  return (t || Object.keys(e).concat(Object.keys(i))).forEach(r), n;
}
function Is(s, t, e) {
  const i = s.icons, n = s.aliases || /* @__PURE__ */ Object.create(null);
  let r = {};
  function l(c) {
    r = Ns(i[c] || n[c], r);
  }
  return l(t), e.forEach(l), Ns(s, r);
}
function yr(s, t) {
  if (s.icons[t]) return Is(s, t, []);
  const e = gr(s, [t])[t];
  return e ? Is(s, t, e) : null;
}
const vr = /(-?[0-9.]*[0-9]+[0-9.]*)/g, br = /^-?[0-9.]*[0-9]+[0-9.]*$/g;
function Ps(s, t, e) {
  if (t === 1) return s;
  if (e = e || 100, typeof s == "number") return Math.ceil(s * t * e) / e;
  if (typeof s != "string") return s;
  const i = s.split(vr);
  if (i === null || !i.length) return s;
  const n = [];
  let r = i.shift(), l = br.test(r);
  for (; ; ) {
    if (l) {
      const c = parseFloat(r);
      isNaN(c) ? n.push(r) : n.push(Math.ceil(c * t * e) / e);
    } else n.push(r);
    if (r = i.shift(), r === void 0) return n.join("");
    l = !l;
  }
}
function Sr(s, t = "defs") {
  let e = "";
  const i = s.indexOf("<" + t);
  for (; i >= 0; ) {
    const n = s.indexOf(">", i), r = s.indexOf("</" + t);
    if (n === -1 || r === -1) break;
    const l = s.indexOf(">", r);
    if (l === -1) break;
    e += s.slice(n + 1, r).trim(), s = s.slice(0, i).trim() + s.slice(l + 1);
  }
  return {
    defs: e,
    content: s
  };
}
function Er(s, t) {
  return s ? "<defs>" + s + "</defs>" + t : t;
}
function wr(s, t, e) {
  const i = Sr(s);
  return Er(i.defs, t + i.content + e);
}
const Ar = (s) => s === "unset" || s === "undefined" || s === "none";
function Tr(s, t) {
  const e = {
    ...gn,
    ...s
  }, i = {
    ...mr,
    ...t
  }, n = {
    left: e.left,
    top: e.top,
    width: e.width,
    height: e.height
  };
  let r = e.body;
  [e, i].forEach((R) => {
    const x = [], z = R.hFlip, ot = R.vFlip;
    let U = R.rotate;
    z ? ot ? U += 2 : (x.push("translate(" + (n.width + n.left).toString() + " " + (0 - n.top).toString() + ")"), x.push("scale(-1 1)"), n.top = n.left = 0) : ot && (x.push("translate(" + (0 - n.left).toString() + " " + (n.height + n.top).toString() + ")"), x.push("scale(1 -1)"), n.top = n.left = 0);
    let N;
    switch (U < 0 && (U -= Math.floor(U / 4) * 4), U = U % 4, U) {
      case 1:
        N = n.height / 2 + n.top, x.unshift("rotate(90 " + N.toString() + " " + N.toString() + ")");
        break;
      case 2:
        x.unshift("rotate(180 " + (n.width / 2 + n.left).toString() + " " + (n.height / 2 + n.top).toString() + ")");
        break;
      case 3:
        N = n.width / 2 + n.left, x.unshift("rotate(-90 " + N.toString() + " " + N.toString() + ")");
    }
    U % 2 === 1 && (n.left !== n.top && (N = n.left, n.left = n.top, n.top = N), n.width !== n.height && (N = n.width, n.width = n.height, n.height = N)), x.length && (r = wr(r, '<g transform="' + x.join(" ") + '">', "</g>"));
  });
  const l = i.width, c = i.height, d = n.width, p = n.height;
  let m, S;
  l === null ? (S = c === null ? "1em" : c === "auto" ? p : c, m = Ps(S, d / p)) : (m = l === "auto" ? d : l, S = c === null ? Ps(m, p / d) : c === "auto" ? p : c);
  const _ = {}, E = (R, x) => {
    Ar(x) || (_[R] = x.toString());
  };
  E("width", m), E("height", S);
  const O = [
    n.left,
    n.top,
    d,
    p
  ];
  return _.viewBox = O.join(" "), {
    attributes: _,
    viewBox: O,
    body: r
  };
}
function Us(s, t) {
  const e = yr(s, t);
  if (!e) return null;
  const i = Tr(e);
  return `<svg xmlns="http://www.w3.org/2000/svg" ${Object.entries(i.attributes).filter((r) => r[1] !== void 0).map(([r, l]) => `${r}="${l}"`).join(" ")}>${i.body}</svg>`;
}
function xr(s, t) {
  if (!t)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
  const e = new TextEncoder().encode(s);
  let i = "";
  for (const n of e) i += String.fromCharCode(n);
  return `data:image/svg+xml;base64,${btoa(i)}`;
}
let wi;
function Cr() {
  return wi ??= import("./material-symbols.js").then((s) => {
    const t = s.default;
    if (!t?.icons) throw new Error("Material Symbols icon set is missing");
    return t;
  }).catch((s) => {
    throw wi = void 0, s;
  }), wi;
}
/*! @license DOMPurify 3.5.2 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.5.2/LICENSE */
function Fs(s, t) {
  (t == null || t > s.length) && (t = s.length);
  for (var e = 0, i = Array(t); e < t; e++) i[e] = s[e];
  return i;
}
function $r(s, t) {
  var e = s == null ? null : typeof Symbol < "u" && s[Symbol.iterator] || s["@@iterator"];
  if (Array.isArray(s) && (e == null || e === (typeof Symbol < "u" && [][Symbol.iterator]) || e === []["@@iterator"])) return s;
  if (e != null) {
    var i, n, r, l, c = [], d = !0, p = !1;
    try {
      if (r = (e = e.call(s)).next, t !== 0) for (; !(d = (i = r.call(e)).done) && (c.push(i.value), c.length !== t); d = !0) ;
    } catch (m) {
      p = !0, n = m;
    } finally {
      try {
        if (!d && (l = e.return) != null && (l = l.call(e), Object(l) !== l)) return;
      } finally {
        if (p) throw n;
      }
    }
    return c;
  }
}
function Rr() {
  throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`);
}
/*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */
function Or(s, t) {
  return $r(s, t) || Mr(s, t) || Rr();
}
function Mr(s, t) {
  if (s) {
    if (typeof s == "string") return Fs(s, t);
    var e = {}.toString.call(s).slice(8, -1);
    return e === "Object" && s.constructor && (e = s.constructor.name), e === "Map" || e === "Set" ? Array.from(s) : e === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(e) ? Fs(s, t) : void 0;
  }
}
const Lr = Object.entries, kr = Object.keys, Dr = Object.setPrototypeOf, yn = Object.getPrototypeOf, vn = Object.getOwnPropertyDescriptor, q = Object.freeze, H = Object.seal, It = Object.create, bn = Reflect.apply, zr = Reflect.construct, L = {
  element: 1,
  text: 3,
  processingInstruction: 7,
  comment: 8,
  document: 9,
  documentFragment: 11
}, G = k(Array.prototype.forEach), Nr = k(Array.prototype.lastIndexOf), Hs = k(Array.prototype.pop), Pt = k(Array.prototype.push), Pi = k(Array.prototype.slice), Ir = k(Array.prototype.splice), Qt = Array.isArray, Fe = ji(Set), He = k(Set.prototype.add), Zt = k(Set.prototype.has), Pr = k(Set.prototype.delete), Ur = ji(Map), Vs = k(Map.prototype.get), Bs = k(Map.prototype.set), et = k(String.prototype.toLowerCase), Ai = k(String.prototype.toString), Fr = k(String.prototype.match), Kt = k(String.prototype.replace), X = k(String.prototype.indexOf), Hr = k(String.prototype.trim), Vr = k(Number.prototype.toString), Br = k(Boolean.prototype.toString), js = typeof BigInt > "u" ? null : k(BigInt.prototype.toString), Ws = typeof Symbol > "u" ? null : k(Symbol.prototype.toString), Z = k(Object.prototype.hasOwnProperty), ue = k(Object.prototype.toString), jr = RegExp.prototype.test, j = function(t, e) {
  return t instanceof RegExp && (t.lastIndex = 0), bn(jr, t, [e]);
}, dt = ji(TypeError);
function k(s) {
  return function(t) {
    for (var e = arguments.length, i = new Array(e > 1 ? e - 1 : 0), n = 1; n < e; n++) i[n - 1] = arguments[n];
    return bn(s, t, i);
  };
}
function ji(s) {
  return function() {
    for (var t = arguments.length, e = new Array(t), i = 0; i < t; i++) e[i] = arguments[i];
    return zr(s, e);
  };
}
function C(s, t) {
  let e = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : et;
  if (Dr(s, null), !Qt(t)) return s;
  let i = t.length;
  for (; i--; ) {
    const n = t[i];
    s[typeof n == "string" ? e(n) : n] = !0;
  }
  return s;
}
function Wr(s) {
  const t = [];
  for (let e = 0; e < s.length; e++) t[e] = Z(s, e) ? s[e] : null;
  return t;
}
function Ge(s) {
  const t = It(null);
  for (const i of Lr(s)) {
    var e = Or(i, 2);
    const n = e[0], r = e[1];
    Qt(r) ? t[n] = Wr(r) : r && typeof r == "object" && r.constructor === Object ? t[n] = Ge(r) : t[n] = r;
  }
  return t;
}
function de(s) {
  const t = It(null), e = kr(s);
  let i = e.length;
  for (; i--; ) t[e[i]] = s[e[i]];
  return t;
}
function Gr(s) {
  switch (typeof s) {
    case "string":
      return s;
    case "number":
      return Vr(s);
    case "boolean":
      return Br(s);
    case "bigint":
      return js ? js(s) : "0";
    case "symbol":
      return Ws ? Ws(s) : "Symbol()";
    case "undefined":
      return ue(s);
    case "function":
    case "object": {
      if (s === null) return ue(s);
      const t = s, e = it(t, "toString");
      if (typeof e == "function") {
        const i = e(t);
        return typeof i == "string" ? i : ue(i);
      }
      return ue(s);
    }
    default:
      return ue(s);
  }
}
function it(s, t) {
  for (; s !== null; ) {
    const i = vn(s, t);
    if (i) {
      if (i.get) return k(i.get);
      if (typeof i.value == "function") return k(i.value);
    }
    s = yn(s);
  }
  function e() {
    return null;
  }
  return e;
}
function qr(s, t) {
  for (; s !== null; ) {
    const e = vn(s, t);
    if (e) return e.get ? k(e.get) : null;
    s = yn(s);
  }
  return null;
}
function Yr(s) {
  if (!s) return !1;
  try {
    return j(s, ""), !0;
  } catch {
    return !1;
  }
}
const Gs = q([
  "a",
  "abbr",
  "acronym",
  "address",
  "area",
  "article",
  "aside",
  "audio",
  "b",
  "bdi",
  "bdo",
  "big",
  "blink",
  "blockquote",
  "body",
  "br",
  "button",
  "canvas",
  "caption",
  "center",
  "cite",
  "code",
  "col",
  "colgroup",
  "content",
  "data",
  "datalist",
  "dd",
  "decorator",
  "del",
  "details",
  "dfn",
  "dialog",
  "dir",
  "div",
  "dl",
  "dt",
  "element",
  "em",
  "fieldset",
  "figcaption",
  "figure",
  "font",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "head",
  "header",
  "hgroup",
  "hr",
  "html",
  "i",
  "img",
  "input",
  "ins",
  "kbd",
  "label",
  "legend",
  "li",
  "main",
  "map",
  "mark",
  "marquee",
  "menu",
  "menuitem",
  "meter",
  "nav",
  "nobr",
  "ol",
  "optgroup",
  "option",
  "output",
  "p",
  "picture",
  "pre",
  "progress",
  "q",
  "rp",
  "rt",
  "ruby",
  "s",
  "samp",
  "search",
  "section",
  "select",
  "shadow",
  "slot",
  "small",
  "source",
  "spacer",
  "span",
  "strike",
  "strong",
  "style",
  "sub",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "template",
  "textarea",
  "tfoot",
  "th",
  "thead",
  "time",
  "tr",
  "track",
  "tt",
  "u",
  "ul",
  "var",
  "video",
  "wbr"
]), Ti = q([
  "svg",
  "a",
  "altglyph",
  "altglyphdef",
  "altglyphitem",
  "animatecolor",
  "animatemotion",
  "animatetransform",
  "circle",
  "clippath",
  "defs",
  "desc",
  "ellipse",
  "filter",
  "font",
  "g",
  "glyph",
  "glyphref",
  "hkern",
  "image",
  "line",
  "lineargradient",
  "marker",
  "mask",
  "metadata",
  "mpath",
  "path",
  "pattern",
  "polygon",
  "polyline",
  "radialgradient",
  "rect",
  "stop",
  "style",
  "switch",
  "symbol",
  "text",
  "textpath",
  "title",
  "tref",
  "tspan",
  "view",
  "vkern"
]), xi = q([
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feDistantLight",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feImage",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
  "fePointLight",
  "feSpecularLighting",
  "feSpotLight",
  "feTile",
  "feTurbulence"
]), Kr = q([
  "animate",
  "color-profile",
  "cursor",
  "discard",
  "font-face",
  "font-face-format",
  "font-face-name",
  "font-face-src",
  "font-face-uri",
  "foreignobject",
  "hatch",
  "hatchpath",
  "mesh",
  "meshgradient",
  "meshpatch",
  "meshrow",
  "missing-glyph",
  "script",
  "set",
  "solidcolor",
  "unknown",
  "use"
]), Ci = q([
  "math",
  "menclose",
  "merror",
  "mfenced",
  "mfrac",
  "mglyph",
  "mi",
  "mlabeledtr",
  "mmultiscripts",
  "mn",
  "mo",
  "mover",
  "mpadded",
  "mphantom",
  "mroot",
  "mrow",
  "ms",
  "mspace",
  "msqrt",
  "mstyle",
  "msub",
  "msup",
  "msubsup",
  "mtable",
  "mtd",
  "mtext",
  "mtr",
  "munder",
  "munderover",
  "mprescripts"
]), Xr = q([
  "maction",
  "maligngroup",
  "malignmark",
  "mlongdiv",
  "mscarries",
  "mscarry",
  "msgroup",
  "mstack",
  "msline",
  "msrow",
  "semantics",
  "annotation",
  "annotation-xml",
  "none"
]), qs = q(["#text"]), Ys = q([
  "accept",
  "action",
  "align",
  "alt",
  "autocapitalize",
  "autocomplete",
  "autopictureinpicture",
  "autoplay",
  "background",
  "bgcolor",
  "border",
  "capture",
  "cellpadding",
  "cellspacing",
  "checked",
  "cite",
  "class",
  "clear",
  "color",
  "cols",
  "colspan",
  "command",
  "commandfor",
  "controls",
  "controlslist",
  "coords",
  "crossorigin",
  "datetime",
  "decoding",
  "default",
  "dir",
  "disabled",
  "disablepictureinpicture",
  "disableremoteplayback",
  "download",
  "draggable",
  "enctype",
  "enterkeyhint",
  "exportparts",
  "face",
  "for",
  "headers",
  "height",
  "hidden",
  "high",
  "href",
  "hreflang",
  "id",
  "inert",
  "inputmode",
  "integrity",
  "ismap",
  "kind",
  "label",
  "lang",
  "list",
  "loading",
  "loop",
  "low",
  "max",
  "maxlength",
  "media",
  "method",
  "min",
  "minlength",
  "multiple",
  "muted",
  "name",
  "nonce",
  "noshade",
  "novalidate",
  "nowrap",
  "open",
  "optimum",
  "part",
  "pattern",
  "placeholder",
  "playsinline",
  "popover",
  "popovertarget",
  "popovertargetaction",
  "poster",
  "preload",
  "pubdate",
  "radiogroup",
  "readonly",
  "rel",
  "required",
  "rev",
  "reversed",
  "role",
  "rows",
  "rowspan",
  "spellcheck",
  "scope",
  "selected",
  "shape",
  "size",
  "sizes",
  "slot",
  "span",
  "srclang",
  "start",
  "src",
  "srcset",
  "step",
  "style",
  "summary",
  "tabindex",
  "title",
  "translate",
  "type",
  "usemap",
  "valign",
  "value",
  "width",
  "wrap",
  "xmlns"
]), $i = q([
  "accent-height",
  "accumulate",
  "additive",
  "alignment-baseline",
  "amplitude",
  "ascent",
  "attributename",
  "attributetype",
  "azimuth",
  "basefrequency",
  "baseline-shift",
  "begin",
  "bias",
  "by",
  "class",
  "clip",
  "clippathunits",
  "clip-path",
  "clip-rule",
  "color",
  "color-interpolation",
  "color-interpolation-filters",
  "color-profile",
  "color-rendering",
  "cx",
  "cy",
  "d",
  "dx",
  "dy",
  "diffuseconstant",
  "direction",
  "display",
  "divisor",
  "dominant-baseline",
  "dur",
  "edgemode",
  "elevation",
  "end",
  "exponent",
  "fill",
  "fill-opacity",
  "fill-rule",
  "filter",
  "filterunits",
  "flood-color",
  "flood-opacity",
  "font-family",
  "font-size",
  "font-size-adjust",
  "font-stretch",
  "font-style",
  "font-variant",
  "font-weight",
  "fx",
  "fy",
  "g1",
  "g2",
  "glyph-name",
  "glyphref",
  "gradientunits",
  "gradienttransform",
  "height",
  "href",
  "id",
  "image-rendering",
  "in",
  "in2",
  "intercept",
  "k",
  "k1",
  "k2",
  "k3",
  "k4",
  "kerning",
  "keypoints",
  "keysplines",
  "keytimes",
  "lang",
  "lengthadjust",
  "letter-spacing",
  "kernelmatrix",
  "kernelunitlength",
  "lighting-color",
  "local",
  "marker-end",
  "marker-mid",
  "marker-start",
  "markerheight",
  "markerunits",
  "markerwidth",
  "maskcontentunits",
  "maskunits",
  "max",
  "mask",
  "mask-type",
  "media",
  "method",
  "mode",
  "min",
  "name",
  "numoctaves",
  "offset",
  "operator",
  "opacity",
  "order",
  "orient",
  "orientation",
  "origin",
  "overflow",
  "paint-order",
  "path",
  "pathlength",
  "patterncontentunits",
  "patterntransform",
  "patternunits",
  "pointer-events",
  "points",
  "preservealpha",
  "preserveaspectratio",
  "primitiveunits",
  "r",
  "rx",
  "ry",
  "radius",
  "refx",
  "refy",
  "repeatcount",
  "repeatdur",
  "restart",
  "result",
  "rotate",
  "scale",
  "seed",
  "shape-rendering",
  "slope",
  "specularconstant",
  "specularexponent",
  "spreadmethod",
  "startoffset",
  "stddeviation",
  "stitchtiles",
  "stop-color",
  "stop-opacity",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke",
  "stroke-width",
  "style",
  "surfacescale",
  "systemlanguage",
  "tabindex",
  "tablevalues",
  "targetx",
  "targety",
  "transform",
  "transform-origin",
  "text-anchor",
  "text-decoration",
  "text-orientation",
  "text-rendering",
  "textlength",
  "type",
  "u1",
  "u2",
  "unicode",
  "values",
  "vector-effect",
  "viewbox",
  "visibility",
  "version",
  "vert-adv-y",
  "vert-origin-x",
  "vert-origin-y",
  "width",
  "word-spacing",
  "wrap",
  "writing-mode",
  "xchannelselector",
  "ychannelselector",
  "x",
  "x1",
  "x2",
  "xmlns",
  "y",
  "y1",
  "y2",
  "z",
  "zoomandpan"
]), Ks = q([
  "accent",
  "accentunder",
  "align",
  "bevelled",
  "close",
  "columnalign",
  "columnlines",
  "columnspacing",
  "columnspan",
  "denomalign",
  "depth",
  "dir",
  "display",
  "displaystyle",
  "encoding",
  "fence",
  "frame",
  "height",
  "href",
  "id",
  "largeop",
  "length",
  "linethickness",
  "lquote",
  "lspace",
  "mathbackground",
  "mathcolor",
  "mathsize",
  "mathvariant",
  "maxsize",
  "minsize",
  "movablelimits",
  "notation",
  "numalign",
  "open",
  "rowalign",
  "rowlines",
  "rowspacing",
  "rowspan",
  "rspace",
  "rquote",
  "scriptlevel",
  "scriptminsize",
  "scriptsizemultiplier",
  "selection",
  "separator",
  "separators",
  "stretchy",
  "subscriptshift",
  "supscriptshift",
  "symmetric",
  "voffset",
  "width",
  "xmlns"
]), Pe = q([
  "xlink:href",
  "xml:id",
  "xlink:title",
  "xml:space",
  "xmlns:xlink"
]), Zr = H(/{{[\w\W]*|^[\w\W]*}}/g), Jr = H(/<%[\w\W]*|^[\w\W]*%>/g), Qr = H(/\${[\w\W]*/g), Xs = H(/{{|}}|\${|<%|%>/), tl = H(/[{}%$<]+$/g), el = H(/[^\t\n\f\r ]/), Zs = H(/\u0000/g), il = H(/^data-[\-\w.\u00B7-\uFFFF]+$/), sl = H(/^aria-[\-\w]+$/), Js = H(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i), nl = H(/^(?:\w+script|data):/i), ol = H(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g), rl = H(/^html$/i), ll = H(/^[a-z][.\w]*(-[.\w]+)+$/i), Ri = H(/<[/\w!]/g), al = H(/<[/\w]/g), cl = H(/<[/\w]|^-?>|--!?>|<!-$/g), hl = H(/<\/no(script|embed|frames)/i), Qs = H(/\/>/i), ul = H(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i), dl = H(/^[\r\n\t ]+/);
function fl(s) {
  const t = s.getAttributes, e = s.getChildNodes, i = s.getParentNode, n = s.getShadowRoot, r = s.removeChild, l = s.MutationObserver, c = s.readNodeType, d = s.readNodeName, p = s.isDocumentFragment, m = s.stripAttributeNode, S = s.isPatchLinkageAttribute, _ = s.transformCase, E = s.isAllowedAttribute, O = s.isSafeForXml, R = s.getRemoved, x = s.createNodeIterator, z = s.sanitizeNode, ot = s.runShadowNodeHooks;
  let U = null, N = null;
  const at = function() {
    return {
      visitedNodes: U,
      returnCounts: N
    };
  }, ye = function() {
    U = Fe(), N = Ur();
  }, rt = function(y) {
    U = y.visitedNodes, N = y.returnCounts;
  }, J = function(y, v) {
    let $ = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : !1;
    const T = [y];
    for (; T.length > 0; ) {
      const Y = T.pop();
      if (v(Y) === !1) continue;
      if ($ && c(Y) === L.element) {
        const ct = n(Y);
        p(ct) && T.push(ct);
      }
      const V = e(Y);
      if (V) for (let ct = V.length - 1; ct >= 0; --ct) T.push(V[ct]);
    }
  }, xt = function(y, v) {
    const $ = t(y);
    if ($)
      for (let T = $.length - 1; T >= 0; --T) {
        const Y = $[T], V = Y && Y.name;
        typeof V == "string" && !(v && E(V)) && m(y, Y, V);
      }
  }, Ct = function(y) {
    J(y, (v) => {
      c(v) === L.element && xt(v, !0);
    });
  }, ve = function(y) {
    Ct(y);
    const v = e(y);
    v && G(Pi(v), ($) => {
      try {
        r(y, $);
      } catch {
      }
    }), c(y) === L.element && xt(y, !1);
  }, yt = function(y) {
    const v = [];
    return J(y, ($) => {
      v.push($);
    }, !0), v;
  }, Je = function(y) {
    let v = null;
    return l && G(y, ($) => {
      c($) === L.element && _(d($)) === "selectedcontent" && (v = v || new l(() => {
      }), v.observe($, { childList: !0 }));
    }), v;
  }, Q = function(y) {
    G(y.takeRecords(), (v) => {
      G(v.addedNodes, Ct), G(v.removedNodes, Ct);
    }), y.disconnect();
  }, vt = function(y, v) {
    const $ = Fe();
    G(yt(y), (T) => {
      c(T) === L.element && He($, T);
    }), G(v, (T) => {
      c(T) === L.element && !Zt($, T) && xt(T, !0);
    });
  }, Ht = function(y, v) {
    let $ = !1;
    return G(R(), (T) => {
      T.element && ($ = $ || T.element === y, Ct(T.element));
    }), vt(y, v), $;
  }, be = function(y, v) {
    ve(y), Ht(y, v);
  }, Vt = 8, Se = "the tree kept changing during in-place sanitization; refusing to return it", Ee = function(y) {
    if (!U) return;
    He(U, y);
    const v = Vs(N, y);
    if (v !== void 0) {
      if (v >= Vt) throw dt(Se);
      Bs(N, y, v + 1);
    }
  }, $t = function(y) {
    U && (Pr(U, y), Vs(N, y) === void 0 && Bs(N, y, 0));
  }, Qe = function(y, v, $, T) {
    const Y = x(y);
    let V;
    for (; V = Y.nextNode(); )
      !Zt(T, V) || Zt(U, V) || (v && ot(V), z(V, $));
  };
  return {
    saveTracking: at,
    startTracking: ye,
    restoreTracking: rt,
    markVisited: Ee,
    unmarkVisited: $t,
    neutralizeSubtree: Ct,
    neutralizePatchLinkage: function(y) {
      O() && J(y, (v) => {
        const $ = c(v);
        if ($ === L.processingInstruction || $ === L.comment && j(al, v.data)) {
          const T = v === y ? null : i(v);
          return T && (Pt(R(), { element: v }), r(T, v)), !1;
        }
        if ($ === L.element) {
          const T = v, Y = _(d(v));
          try {
            T.hasAttribute && T.hasAttribute("patchsrc") && T.removeAttribute("patchsrc"), T.hasAttribute && T.hasAttribute("for") && S("for", Y) && T.removeAttribute("for");
          } catch {
          }
        }
        return !0;
      });
    },
    collectLiveNodes: yt,
    observeMirrorTargets: Je,
    neutralizeMirrorCopies: Q,
    sanitizeUnvisitedNodes: function(y, v) {
      const $ = U;
      let T = null;
      const Y = () => (T || (T = Fe(), G(v, (V) => {
        He(T, V);
      })), T);
      for (let V = 0; ; V++) {
        const ct = yt(y), I = [y];
        let se = !1;
        if (G(ct, (bt) => {
          c(bt) === L.documentFragment ? Pt(I, bt) : !se && !Zt($, bt) && (se = Zt(Y(), bt));
        }), !se) return;
        if (V >= Vt) throw dt(Se);
        G(I, (bt, ti) => {
          Qe(bt, ti > 0, y, Y());
        });
      }
    },
    neutralizeDiscarded: Ht,
    failClosed: be
  };
}
const pl = q(C({}, [
  "style",
  "script",
  "xmp",
  "iframe",
  "noembed",
  "noframes",
  "plaintext",
  "noscript"
])), ml = q(C({}, ["textarea", "title"])), _l = q(C({}, [
  "area",
  "base",
  "basefont",
  "bgsound",
  "br",
  "col",
  "embed",
  "frame",
  "hr",
  "img",
  "input",
  "keygen",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr"
])), gl = function() {
  return typeof window > "u" ? null : window;
}, yl = function(t, e) {
  if (typeof t != "object" || typeof t.createPolicy != "function") return null;
  let i = null;
  const n = "data-tt-policy-suffix";
  e && e.hasAttribute(n) && (i = e.getAttribute(n));
  const r = "dompurify" + (i ? "#" + i : "");
  try {
    return t.createPolicy(r, {
      createHTML(l) {
        return l;
      },
      createScriptURL(l) {
        return l;
      }
    });
  } catch {
    return console.warn("TrustedTypes policy " + r + " could not be created."), null;
  }
}, tn = function() {
  return {
    afterSanitizeAttributes: [],
    afterSanitizeElements: [],
    afterSanitizeShadowDOM: [],
    beforeSanitizeAttributes: [],
    beforeSanitizeElements: [],
    beforeSanitizeShadowDOM: [],
    uponSanitizeAttribute: [],
    uponSanitizeElement: [],
    uponSanitizeShadowNode: []
  };
}, At = function(t, e, i, n) {
  return Z(t, e) && Qt(t[e]) ? C(n.base ? de(n.base) : {}, t[e], n.transform) : i;
}, Oi = function(t, e, i) {
  const n = Z(t, e) ? t[e] : void 0;
  return n && typeof n == "object" ? Ge(n) : i;
};
function Sn() {
  let s = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : gl();
  const t = (f) => Sn(f);
  if (t.version = "3.5.2", t.removed = [], !s || !s.document || s.document.nodeType !== L.document || !s.Element)
    return t.isSupported = !1, t;
  let e = s.document;
  const i = e, n = s.HTMLTemplateElement, r = s.Node, l = s.Element, c = s.NodeFilter, d = s.DOMParser, p = s.MutationObserver, m = s.trustedTypes, S = l.prototype, _ = it(S, "removeChild"), E = it(S, "removeAttributeNode"), O = it(S, "nextSibling"), R = it(S, "closest"), x = it(S, "childNodes"), z = it(S, "parentNode"), ot = it(S, "shadowRoot"), U = it(S, "attributes"), N = r && r.prototype ? it(r.prototype, "nodeType") : null, at = r && r.prototype ? it(r.prototype, "nodeName") : null, ye = r && r.prototype ? it(r.prototype, "ownerDocument") : null, rt = function(o) {
    return N ? N(o) : o.nodeType;
  }, J = function(o) {
    return at ? at(o) : o.nodeName;
  }, xt = i.currentScript, Ct = xt && at && et(at(xt)) === "script" ? xt : null, ve = qr(S, "namespaceURI"), yt = function(o) {
    return ve ? ve(o) : o.namespaceURI;
  }, Je = function(o) {
    return rt(o) === L.element ? U(o) : null;
  };
  if (typeof n == "function") {
    const f = e.createElement("template");
    f.content && f.content.ownerDocument && (e = f.content.ownerDocument);
  }
  let Q, vt = "", Ht, be = !1, Vt = 0;
  const Se = function() {
    if (Vt > 0) throw dt('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.');
  }, Ee = function(o, a) {
    Se(), Vt++;
    try {
      return Q[o](a);
    } finally {
      Vt--;
    }
  }, $t = function(o) {
    return Ee("createHTML", o);
  }, Qe = function(o) {
    return Ee("createScriptURL", o);
  }, W = function(o) {
    return Q && ri ? $t(o) : o;
  }, y = function() {
    return be || (Ht = yl(m, Ct), be = !0), Ht;
  }, v = e, $ = v.implementation, T = v.createNodeIterator, Y = v.createDocumentFragment, V = v.getElementsByTagName, ct = i.importNode;
  let I = tn();
  t.isSupported = !!$ && typeof $.createDocument == "function";
  const se = Zr, bt = Jr, ti = Qr, wn = il, An = sl, Tn = nl, xn = ol, Cn = ll;
  let Wi = Js, D = null;
  const ei = C({}, [
    ...Gs,
    ...Ti,
    ...xi,
    ...Ci,
    ...qs
  ]);
  let P = null;
  const ii = C({}, [
    ...Ys,
    ...$i,
    ...Ks,
    ...Pe
  ]);
  let ht = null, ne = null, Gi = null, oe = null, we = null, qi = !0, si = !0, Yi = !1, ni = !0, pt = !1, Rt = !0, Ot = !1, Ae = !1, Te = null, xe = null, oi = !1, Bt = !1, Ce = !1, ri = !1, Ki = !0, Xi = !1;
  const Zi = "user-content-";
  let li = !0, ai = !1, Mt = null, jt = !1, Lt = null;
  const Ji = C({}, [
    "annotation-xml",
    "audio",
    "colgroup",
    "desc",
    "foreignobject",
    "head",
    "iframe",
    "math",
    "mi",
    "mn",
    "mo",
    "ms",
    "mtext",
    "noembed",
    "noframes",
    "noscript",
    "plaintext",
    "script",
    "selectedcontent",
    "style",
    "svg",
    "template",
    "thead",
    "title",
    "video",
    "xmp"
  ]);
  let Qi = null;
  const ts = C({}, [
    "audio",
    "video",
    "img",
    "source",
    "image",
    "track"
  ]);
  let es = null;
  const is = C({}, [
    "alt",
    "class",
    "for",
    "id",
    "label",
    "name",
    "pattern",
    "placeholder",
    "role",
    "summary",
    "title",
    "value",
    "style",
    "xmlns"
  ]), $e = "http://www.w3.org/1998/Math/MathML", Re = "http://www.w3.org/2000/svg", lt = "http://www.w3.org/1999/xhtml";
  let Wt = lt, ss = null;
  const $n = C({}, [
    $e,
    Re,
    lt
  ], Ai), Rn = q(C({}, [
    "mi",
    "mo",
    "mn",
    "ms",
    "mtext"
  ]));
  let ci = null;
  const On = q(C({}, ["annotation-xml"]));
  let hi = null;
  const Mn = q(It(null)), Ln = C({}, [
    "title",
    "style",
    "font",
    "a",
    "script"
  ]);
  let kt = null;
  const kn = ["application/xhtml+xml", "text/html"], Dn = "text/html";
  let B = null, re = null, Oe = null;
  const zn = e.createElement("form"), ns = function(o) {
    return o instanceof RegExp || o instanceof Function;
  }, Me = function() {
    let o = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    (!o || typeof o != "object") && (o = {}), o = Ge(o), kt = kn.indexOf(o.PARSER_MEDIA_TYPE) === -1 ? Dn : o.PARSER_MEDIA_TYPE, B = kt === "application/xhtml+xml" ? Ai : et, D = At(o, "ALLOWED_TAGS", ei, { transform: B }), P = At(o, "ALLOWED_ATTR", ii, { transform: B }), ss = At(o, "ALLOWED_NAMESPACES", $n, { transform: Ai }), es = At(o, "ADD_URI_SAFE_ATTR", is, {
      transform: B,
      base: is
    }), Qi = At(o, "ADD_DATA_URI_TAGS", ts, {
      transform: B,
      base: ts
    }), Lt = At(o, "FORBID_CONTENTS", Ji, { transform: B }), ne = At(o, "FORBID_TAGS", It(null), { transform: B }), Gi = At(o, "FORBID_ATTR", It(null), { transform: B }), jt = Z(o, "USE_PROFILES") ? o.USE_PROFILES && typeof o.USE_PROFILES == "object" ? Ge(o.USE_PROFILES) : o.USE_PROFILES : !1, qi = o.ALLOW_ARIA_ATTR !== !1, si = o.ALLOW_DATA_ATTR !== !1, Yi = o.ALLOW_UNKNOWN_PROTOCOLS || !1, ni = o.ALLOW_SELF_CLOSE_IN_ATTR !== !1, pt = o.SAFE_FOR_TEMPLATES || !1, Rt = o.SAFE_FOR_XML !== !1, Ot = o.WHOLE_DOCUMENT || !1, Bt = o.RETURN_DOM || !1, Ce = o.RETURN_DOM_FRAGMENT || !1, ri = o.RETURN_TRUSTED_TYPE || !1, oi = o.FORCE_BODY || !1, Ki = o.SANITIZE_DOM !== !1, Xi = o.SANITIZE_NAMED_PROPS || !1, li = o.KEEP_CONTENT !== !1, ai = o.IN_PLACE || !1, Wi = Yr(o.ALLOWED_URI_REGEXP) ? o.ALLOWED_URI_REGEXP : Js, Wt = typeof o.NAMESPACE == "string" ? o.NAMESPACE : lt, ci = Oi(o, "MATHML_TEXT_INTEGRATION_POINTS", Rn), hi = Oi(o, "HTML_INTEGRATION_POINTS", On);
    const a = Oi(o, "CUSTOM_ELEMENT_HANDLING", Mn);
    if (ht = It(null), Z(a, "tagNameCheck") && ns(a.tagNameCheck) && (ht.tagNameCheck = a.tagNameCheck), Z(a, "attributeNameCheck") && ns(a.attributeNameCheck) && (ht.attributeNameCheck = a.attributeNameCheck), Z(a, "allowCustomizedBuiltInElements") && typeof a.allowCustomizedBuiltInElements == "boolean" && (ht.allowCustomizedBuiltInElements = a.allowCustomizedBuiltInElements), H(ht), pt && (si = !1), Ce && (Bt = !0), jt && ((Z(o, "ALLOWED_TAGS") || Z(o, "ALLOWED_ATTR")) && typeof console < "u" && typeof console.warn == "function" && console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together."), D = C({}, qs), P = It(null), jt.html === !0 && (C(D, Gs), C(P, Ys)), jt.svg === !0 && (C(D, Ti), C(P, $i), C(P, Pe)), jt.svgFilters === !0 && (C(D, xi), C(P, $i), C(P, Pe)), jt.mathMl === !0 && (C(D, Ci), C(P, Ks), C(P, Pe))), oe = null, we = null, Z(o, "ADD_TAGS") && (typeof o.ADD_TAGS == "function" ? oe = o.ADD_TAGS : Qt(o.ADD_TAGS) && (D === ei && (D = de(D)), C(D, o.ADD_TAGS, B))), Z(o, "ADD_ATTR") && (typeof o.ADD_ATTR == "function" ? we = o.ADD_ATTR : Qt(o.ADD_ATTR) && (P === ii && (P = de(P)), C(P, o.ADD_ATTR, B))), Z(o, "ADD_FORBID_CONTENTS") && Qt(o.ADD_FORBID_CONTENTS) && (Lt === Ji && (Lt = de(Lt)), C(Lt, o.ADD_FORBID_CONTENTS, B)), li && (D["#text"] = !0), Ot && C(D, [
      "html",
      "head",
      "body"
    ]), D.table && (D.tbody = !0, delete ne.tbody), o.TRUSTED_TYPES_POLICY) {
      if (typeof o.TRUSTED_TYPES_POLICY.createHTML != "function") throw dt('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');
      if (typeof o.TRUSTED_TYPES_POLICY.createScriptURL != "function") throw dt('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');
      const h = Q;
      Q = o.TRUSTED_TYPES_POLICY;
      try {
        vt = $t("");
      } catch (u) {
        throw Q = h, u;
      }
    } else o.TRUSTED_TYPES_POLICY === null ? (Q = void 0, vt = "") : (Q === void 0 && (Q = y()), Q && typeof vt == "string" && (vt = $t("")));
    re = q(o);
  }, os = C({}, [
    ...Ti,
    ...xi,
    ...Kr
  ]), rs = C({}, [...Ci, ...Xr]), Nn = function(o, a, h) {
    return a === lt ? o === "svg" : a === $e ? o === "svg" && (h === "annotation-xml" || ci[h]) : !!os[o];
  }, In = function(o, a, h) {
    return a === lt ? o === "math" : a === Re ? o === "math" && hi[h] : !!rs[o];
  }, Pn = function(o, a, h) {
    return a === Re && !hi[h] || a === $e && !ci[h] ? !1 : !rs[o] && (Ln[o] || !os[o]);
  }, Un = function(o) {
    const a = yt(o), h = et(J(o)), u = z(o);
    let b = Wt, w = "template";
    return u && rt(u) === L.element && (b = yt(u), w = et(J(u))), ss[a] ? a === Re ? Nn(h, b, w) : a === $e ? In(h, b, w) : a === lt ? Pn(h, b, w) : kt === "application/xhtml+xml" : !1;
  }, St = function(o) {
    Pt(t.removed, { element: o }), K.unmarkVisited(o);
    const a = o ? z(o) : null;
    if (!a) throw dt("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place");
    _(a, o);
  }, ls = function(o, a, h) {
    try {
      E(o, a);
    } catch {
      try {
        o.removeAttribute(h);
      } catch {
      }
    }
  }, Gt = function(o, a, h) {
    if (!h) try {
      h = a.getAttributeNode(o);
    } catch {
      h = null;
    }
    if (Pt(t.removed, {
      attribute: h || null,
      from: a
    }), h) ls(a, h, o);
    else try {
      a.removeAttribute(o);
    } catch {
    }
    if (o === "is")
      if (Bt || Ce) try {
        St(a);
      } catch {
      }
      else try {
        a.setAttribute(o, "");
      } catch {
      }
  }, as = function(o, a) {
    return Rt ? o === "patchsrc" ? !0 : o === "for" && a !== "label" && a !== "output" : !1;
  }, K = fl({
    getAttributes: U,
    getChildNodes: x,
    getParentNode: z,
    getShadowRoot: ot,
    removeChild: _,
    MutationObserver: p,
    readNodeType: rt,
    readNodeName: J,
    isDocumentFragment: (f) => qt(f),
    stripAttributeNode: ls,
    isPatchLinkageAttribute: as,
    transformCase: (f) => B(f),
    isAllowedAttribute: (f) => !!P[B(f)],
    isSafeForXml: () => Rt,
    getRemoved: () => t.removed,
    createNodeIterator: (f) => le(f),
    sanitizeNode(f, o) {
      ze(f, o);
    },
    runShadowNodeHooks(f) {
      ut(I.uponSanitizeShadowNode, f, null);
    }
  }), Fn = function(o) {
    const a = x(o)[0];
    a && et(J(a)) === "remove" && St(a);
  }, cs = function(o) {
    let a = null, h = null;
    if (oi) o = "<remove></remove>" + o;
    else {
      const w = Fr(o, dl);
      h = w && w[0];
    }
    kt === "application/xhtml+xml" && Wt === lt && (o = '<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>' + o + "</body></html>");
    const u = Q ? $t(o) : o;
    if (Wt === lt) try {
      a = new d().parseFromString(u, kt);
    } catch {
    }
    if (!a || !a.documentElement) {
      a = $.createDocument(Wt, "template", null);
      try {
        a.documentElement.innerHTML = u;
      } catch {
      }
    }
    const b = a.body || a.documentElement;
    return oi && Fn(b), o && h && b.insertBefore(e.createTextNode(h), b.childNodes[0] || null), Wt === lt ? V.call(a, Ot ? "html" : "body")[0] : Ot ? a.documentElement : b;
  }, le = function(o) {
    let a = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : !1;
    const h = ye ? ye(o) : o.ownerDocument;
    return T.call(h || o, o, (a ? 0 : c.SHOW_ELEMENT) | c.SHOW_COMMENT | c.SHOW_TEXT | c.SHOW_PROCESSING_INSTRUCTION | c.SHOW_CDATA_SECTION, null);
  }, Le = function(o) {
    return o = Kt(o, se, " "), o = Kt(o, bt, " "), o = Kt(o, ti, " "), o;
  }, ui = function(o) {
    var a;
    di(o);
    const h = (a = o.querySelectorAll) === null || a === void 0 ? void 0 : a.call(o, "template");
    h && G(h, (u) => {
      qt(u.content) && ui(u.content);
    });
  }, Hn = "table,tbody,thead,tfoot,tr,colgroup", Vn = "caption caption,caption col,caption colgroup,caption tbody,caption td,caption tfoot,caption th,caption thead,caption tr,td caption,td col,td colgroup,td tbody,td td,td tfoot,td th,td thead,td tr,th caption,th col,th colgroup,th tbody,th td,th tfoot,th th,th thead,th tr", Bn = C({}, [
    "caption",
    "colgroup",
    "col",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "td",
    "th",
    "style",
    "script",
    "template"
  ]), jn = function(o) {
    var a;
    if (kt === "application/xhtml+xml") return;
    const h = (a = o.querySelectorAll) === null || a === void 0 ? void 0 : a.call(o, Hn);
    !h || h.length === 0 || G(h, (u) => {
      G(Pi(x(u)), (b) => {
        const w = rt(b);
        if (!(w === L.text ? j(el, b.data) : w === L.element && !Bn[et(J(b))])) return;
        let g = u;
        for (; g && et(J(g)) !== "table"; ) g = g === o ? null : z(g);
        const A = g && g !== o ? z(g) : null;
        if (A) try {
          A.insertBefore(b, g);
        } catch {
        }
      });
    });
  }, Wn = function(o) {
    var a;
    if (kt === "application/xhtml+xml") return !1;
    const h = (a = o.querySelectorAll) === null || a === void 0 ? void 0 : a.call(o, Vn);
    if (!h || h.length === 0) return !1;
    let u = !1;
    return G(h, (b) => {
      if (u) return;
      const w = z(b), g = w && rt(w) === L.element ? R(w, "table,caption,td,th") : null;
      g && et(J(g)) !== "table" && (u = !0);
    }), u;
  }, Gn = "{}%$<", qn = "{}%>", Yn = function(o, a) {
    return X(o, "{") !== -1 && X(a, "{") !== -1 || X(o, "}") !== -1 && X(a, "}") !== -1 || X(o, "$") !== -1 && X(a, "{") !== -1 || X(o, "<") !== -1 && X(a, "%") !== -1 || X(o, "%") !== -1 && X(a, ">") !== -1;
  }, di = function(o) {
    jn(o), o.normalize();
    const a = le(o, !0);
    let h = null;
    const u = [];
    let b = "", w = "", g = a.nextNode();
    for (; g; ) {
      let A = g.data;
      if (j(Zs, A) && (A = Kt(A, Zs, ""), g.data = A), j(Xs, A) && (A = Le(A), g.data = A), A && rt(g) === L.text) {
        const Et = A[0], Dt = A.slice(-1);
        if (X(Gn, Dt) !== -1 && (b += Dt, Pt(u, g)), X(qn, Et) !== -1 && (w += Et), h) {
          const tt = h.data, mt = tt[tt.length - 1] + A[0];
          j(Xs, mt) && (h.data = Le(tt + A[0]));
        }
        h = g;
      }
      g = a.nextNode();
    }
    Yn(b, w) && Wn(o) && G(u, (A) => {
      A.data = Kt(A.data, tl, "");
    });
  }, ke = function(o) {
    const a = at ? at(o) : null;
    return typeof a != "string" || B(a) !== "form" ? !1 : typeof o.nodeName != "string" || typeof o.textContent != "string" || typeof o.removeChild != "function" || o.attributes !== U(o) || typeof o.removeAttribute != "function" || typeof o.removeAttributeNode != "function" || typeof o.getAttributeNode != "function" || typeof o.setAttribute != "function" || typeof o.namespaceURI != "string" || typeof o.insertBefore != "function" || typeof o.hasChildNodes != "function" || o.nodeType !== N(o) || o.childNodes !== x(o);
  }, hs = function(o) {
    if (!N || typeof o != "object" || o === null) return null;
    try {
      const a = N(o);
      return typeof a == "number" ? a : null;
    } catch {
      return null;
    }
  }, qt = function(o) {
    return hs(o) === L.documentFragment;
  }, Yt = function(o) {
    return hs(o) !== null;
  };
  function ut(f, o, a) {
    f.length !== 0 && G(f, (h) => {
      h.call(t, o, a, re);
    });
  }
  const Kn = function(o, a) {
    const h = !!_l[a], u = !!pl[a];
    return !h && !u && !ml[a] || yt(o) !== lt ? !1 : h ? o.hasChildNodes() : Yt(o.firstElementChild) ? !0 : u && typeof o.textContent == "string" && j(Ri, o.textContent);
  }, Xn = function(o, a, h, u) {
    return !!(Rt && h === L.element && !(a === "body" && z(o) === u) && o.hasChildNodes() && !Yt(o.firstElementChild) && j(Ri, o.textContent) && j(Ri, o.innerHTML) || Rt && h === L.element && Kn(o, a) || h === L.processingInstruction || Rt && h === L.comment && j(cl, o.data));
  }, De = function(o, a) {
    if (o instanceof RegExp) return j(o, a);
    if (o instanceof Function) {
      for (var h = arguments.length, u = new Array(h > 2 ? h - 2 : 0), b = 2; b < h; b++) u[b - 2] = arguments[b];
      return !!o(a, ...u);
    }
    return !1;
  }, Zn = function(o, a, h) {
    if (!ne[a] && fs(a) && De(ht.tagNameCheck, a)) return !1;
    if (li && !Lt[a] && !Lt[et(a)]) {
      const u = z(o), b = x(o);
      if (b && u && o !== h) {
        const w = b.length;
        for (let g = w - 1; g >= 0; --g) u.insertBefore(b[g], O(o));
      }
    }
    return St(o), !0;
  }, us = function(o, a, h, u) {
    return o.length === 0 ? a : a === h || a === u ? de(a) : a;
  }, ae = function(o, a) {
    return o === a || z(o) !== null ? !1 : (ai && K.neutralizeSubtree(o), K.unmarkVisited(o), !0);
  }, Jn = function(o, a) {
    if (K.markVisited(o), ut(I.beforeSanitizeElements, o, null), ae(o, a)) return !0;
    if (ke(o))
      return St(o), !0;
    const h = B(J(o)), u = rt(o);
    if (D = us(I.uponSanitizeElement, D, ei, Te), ut(I.uponSanitizeElement, o, {
      tagName: h,
      allowedTags: D
    }), ae(o, a)) return !0;
    if (Xn(o, h, u, a))
      return St(o), !0;
    if ((ne[h] || !D[h] && !(oe && oe(h))) && Zn(o, h, a)) return !0;
    if (u === L.element && !Un(o) || (h === "noscript" || h === "noembed" || h === "noframes") && j(hl, o.innerHTML))
      return St(o), !0;
    if (pt && u === L.text) {
      const b = o.textContent, w = Le(b);
      b !== w && (Pt(t.removed, { element: o.cloneNode() }), o.textContent = w);
    }
    return ut(I.afterSanitizeElements, o, null), ae(o, a);
  }, ds = function(o, a, h) {
    if (Gi[a] || as(a, o) || Ki && (a === "id" || a === "name") && (h in e || h in zn)) return !1;
    if (si && j(wn, a) || qi && j(An, a)) return !0;
    if (!(P[a] || we && we(a, o))) return fs(o) && De(ht.tagNameCheck, o) && De(ht.attributeNameCheck, a, o) || a === "is" && ht.allowCustomizedBuiltInElements && De(ht.tagNameCheck, h);
    if (es[a]) return !0;
    const u = Kt(h, xn, "");
    return j(Wi, u) || (a === "src" || a === "xlink:href" || a === "href") && o !== "script" && X(h, "data:") === 0 && Qi[o] || Yi && !j(Tn, u) ? !0 : !h;
  }, Qn = C({}, [
    "annotation-xml",
    "color-profile",
    "font-face",
    "font-face-format",
    "font-face-name",
    "font-face-src",
    "font-face-uri",
    "missing-glyph"
  ]), fs = function(o) {
    return !Qn[et(o)] && j(Cn, o);
  }, to = function(o, a, h, u) {
    if (Q && typeof m == "object" && typeof m.getAttributeType == "function" && !h) switch (m.getAttributeType(o, a)) {
      case "TrustedHTML":
        return $t(u);
      case "TrustedScriptURL":
        return Qe(u);
    }
    return u;
  }, eo = function(o, a, h, u) {
    try {
      return h ? o.setAttributeNS(h, a, u) : o.setAttribute(a, u), ke(o) ? (St(o), !1) : !0;
    } catch {
      return Gt(a, o), !1;
    }
  }, ps = function(o, a) {
    return Rt && j(ul, a) ? !0 : et(o) === "attributename" && X(a, "href") !== -1;
  }, io = function(o, a) {
    if (ut(I.beforeSanitizeAttributes, o, null), ae(o, a)) return;
    const h = Je(o);
    if (!h || ke(o)) return;
    P = us(I.uponSanitizeAttribute, P, ii, xe);
    const u = {
      attrName: "",
      attrValue: "",
      keepAttr: !0,
      allowedAttributes: P,
      forceKeepAttr: void 0
    };
    let b = h.length;
    const w = B(J(o));
    for (; b--; ) {
      const g = h[b];
      if (!g) continue;
      const A = g.name, Et = g.namespaceURI, Dt = g.value, tt = B(A), mt = Dt;
      let M = A === "value" ? mt : Hr(mt), wt = !1;
      if (u.attrName = tt, u.attrValue = M, u.keepAttr = !0, u.forceKeepAttr = void 0, ut(I.uponSanitizeAttribute, o, u), M = u.attrValue, Xi && (tt === "id" || tt === "name") && X(M, Zi) !== 0 && (Gt(A, o, g), M = Zi + M, wt = !0), ps(A, M)) {
        Gt(A, o, g);
        continue;
      }
      if (!u.forceKeepAttr) {
        if (!u.keepAttr) {
          Gt(A, o, g);
          continue;
        }
        if (!ni && j(Qs, M)) {
          Gt(A, o, g);
          continue;
        }
        if (pt && (M = Le(M)), !ds(w, tt, M)) {
          Gt(A, o, g);
          continue;
        }
        M = to(w, tt, Et, M), M !== mt && eo(o, A, Et, M) && wt && Hs(t.removed);
      }
    }
    ut(I.afterSanitizeAttributes, o, null), ae(o, a);
  }, ze = function(o, a) {
    Jn(o, a), io(o, a), qt(o.content) && fi(o.content);
  }, ms = function(o) {
    var a;
    if (!D.selectedcontent && !oe) return;
    const h = (a = o.querySelectorAll) === null || a === void 0 ? void 0 : a.call(o, "selectedcontent");
    !h || h.length === 0 || G(Pi(h), (u) => {
      const b = le(u);
      let w = b.nextNode();
      for (; w = b.nextNode(); ) ze(w, u);
    });
  }, _s = function(o) {
    return Mt !== null && Zt(Mt, o);
  }, fi = function(o) {
    Mt && He(Mt, o);
    let a = null;
    const h = le(o);
    for (ut(I.beforeSanitizeShadowDOM, o, null); a = h.nextNode(); )
      if (ut(I.uponSanitizeShadowNode, a, null), ze(a, o), rt(a) === L.element) {
        const u = ot(a);
        qt(u) && !_s(u) && (pi(u), fi(u));
      }
    ms(o), pt && di(o), ut(I.afterSanitizeShadowDOM, o, null);
  }, pi = function(o) {
    const a = [{
      node: o,
      shadow: null
    }];
    for (; a.length > 0; ) {
      const h = a.pop();
      if (h.shadow) {
        _s(h.shadow) || fi(h.shadow);
        continue;
      }
      const u = h.node, b = rt(u) === L.element, w = x(u);
      if (w) for (let g = w.length - 1; g >= 0; --g) a.push({
        node: w[g],
        shadow: null
      });
      if (b) {
        const g = at ? at(u) : null;
        if (typeof g == "string" && B(g) === "template") {
          const A = u.content;
          qt(A) && a.push({
            node: A,
            shadow: null
          });
        }
      }
      if (b) {
        const g = ot(u);
        qt(g) && a.push({
          node: null,
          shadow: g
        }, {
          node: g,
          shadow: null
        });
      }
    }
  }, so = function(o) {
    let a = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {}, h = null, u = null, b = null, w = null;
    if (o || (o = ""), typeof o != "string" && !Yt(o) && (o = Gr(o), typeof o != "string"))
      throw dt("dirty is not a string, aborting");
    if (!t.isSupported) return o;
    Ae ? (D = Te, P = xe) : Me(a), Oe = re, t.removed = [];
    const g = ai && typeof o != "string" && Yt(o);
    let A = [];
    const Et = K.saveTracking();
    if (Mt = Yt(o) ? Fe() : null, g) {
      K.neutralizePatchLinkage(o), A = K.collectLiveNodes(o);
      const M = J(o);
      if (typeof M == "string") {
        const wt = B(M);
        if (!D[wt] || ne[wt])
          throw K.failClosed(o, A), dt("root node is forbidden and cannot be sanitized in-place");
      }
      if (ke(o))
        throw K.failClosed(o, A), dt("root node is clobbered and cannot be sanitized in-place");
      K.startTracking();
    } else if (Yt(o)) {
      h = cs("<!---->");
      const M = h.ownerDocument;
      u = M.importNode(o, !0);
      const wt = u.nodeType === L.element && yt(u) === lt;
      wt && M.body && u.nodeName === "BODY" ? (M.documentElement.replaceChild(u, M.body), h = u) : wt && u.nodeName === "HTML" ? (M.replaceChild(u, M.documentElement), h = u) : h.appendChild(u), pi(h);
    } else {
      if (!Bt && !pt && !Ot && o.indexOf("<") === -1) return W(o);
      if (h = cs(o), !h) return Bt ? null : ri ? vt : "";
    }
    const Dt = g ? o : h;
    let tt = null;
    try {
      g && (tt = K.observeMirrorTargets(A), pi(o));
      const M = le(Dt);
      for (; b = M.nextNode(); ) ze(b, Dt);
      g ? K.sanitizeUnvisitedNodes(o, A) : ms(h);
    } catch (M) {
      throw g && K.failClosed(o, A), M;
    } finally {
      tt && K.neutralizeMirrorCopies(tt), K.restoreTracking(Et);
    }
    if (g) {
      if (K.neutralizeDiscarded(o, A)) throw dt("a node selected for removal could not be safely returned; refusing to sanitize in place");
      return pt && ui(o), o;
    }
    if (Bt) {
      if (pt && ui(h), Ce)
        for (w = Y.call(h.ownerDocument); h.firstChild; ) w.appendChild(h.firstChild);
      else w = h;
      return (P.shadowroot || P.shadowrootmode) && (w = ct.call(i, w, !0)), w;
    }
    pt && di(h);
    let mt = Ot ? h.outerHTML : h.innerHTML;
    return Ot && D["!doctype"] && h.ownerDocument && h.ownerDocument.doctype && h.ownerDocument.doctype.name && j(rl, h.ownerDocument.doctype.name) && (mt = "<!DOCTYPE " + h.ownerDocument.doctype.name + `>
` + mt), W(mt);
  };
  return t.sanitize = function(f) {
    let o = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : {};
    const a = Oe, h = D, u = P, b = t.removed, w = Mt;
    Oe = null;
    try {
      return so(f, o);
    } finally {
      Oe = a, Mt = w, a && (Ae || Me(a), D = h, P = u, t.removed = b);
    }
  }, t.setConfig = function() {
    let f = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : {};
    Me(f), Ae = !0, Te = D, xe = P;
  }, t.clearConfig = function() {
    re = null, Ae = !1, Te = null, xe = null, Q = Ht, vt = "";
  }, t.isValidAttribute = function(f, o, a) {
    re || Me({});
    const h = B(f), u = B(o);
    return typeof a == "string" && (ps(o, a) || !ni && j(Qs, a)) ? !1 : ds(h, u, a);
  }, t.addHook = function(f, o) {
    typeof o == "function" && Z(I, f) && Pt(I[f], o);
  }, t.removeHook = function(f, o) {
    if (Z(I, f)) {
      if (o !== void 0) {
        const a = Nr(I[f], o);
        return a === -1 ? void 0 : Ir(I[f], a, 1)[0];
      }
      return Hs(I[f]);
    }
  }, t.removeHooks = function(f) {
    Z(I, f) && (I[f] = []);
  }, t.removeAllHooks = function() {
    I = tn();
  }, t;
}
var vl = Sn(), bl = Object.defineProperty, Sl = (s, t, e, i) => {
  for (var n = void 0, r = s.length - 1, l; r >= 0; r--)
    (l = s[r]) && (n = l(t, e, n) || n);
  return n && bl(t, e, n), n;
};
function El(s) {
  const t = s.trim();
  if (!t.toLowerCase().startsWith("data:")) return null;
  const e = t.indexOf(",");
  if (e === -1) return null;
  const i = t.slice(5, e).toLowerCase();
  if ((i.split(";", 1)[0]?.trim() ?? "") !== "image/svg+xml") return null;
  const r = t.slice(e + 1);
  let l;
  try {
    l = i.includes(";base64") ? atob(r) : decodeURIComponent(r);
  } catch {
    return null;
  }
  return vl.sanitize(l, { USE_PROFILES: { svg: !0 } });
}
class En extends Jt {
  constructor() {
    super(...arguments), this.src = "";
  }
  static {
    this.styles = on`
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
  }
  render() {
    if (!this.src.trim()) return F;
    const t = El(this.src);
    return t !== null ? ft`${_n(t)}` : ft`<img src=${this.src} alt="" />`;
  }
}
Sl([
  Bi()
], En.prototype, "src");
var wl = Object.defineProperty, st = (s, t, e, i) => {
  for (var n = void 0, r = s.length - 1, l; r >= 0; r--)
    (l = s[r]) && (n = l(t, e, n) || n);
  return n && wl(t, e, n), n;
};
const Al = fo({
  itemSize: { width: "128px", height: "112px" },
  gap: "8px",
  justify: "start"
}), Tl = "Names removed from the current Material Symbols catalog. The SVG is still available.";
class nt extends Qo(Jt) {
  constructor() {
    super(...arguments), this.phase = "loading", this.loadError = "", this.query = "", this.iconStyle = "outlined", this.fill = "outline", this.showRemoved = !1, this.selected = null, this.useBase64 = !1, this.copied = !1, this.pendingScrollReset = !1, this.iconSet = null, this.catalog = null, this.visible = [], this.copyTimer = 0, this.onKeydown = (t) => {
      t.key === "Escape" && this.selected && (this.selected = null);
    };
  }
  static {
    this.scopedElements = {
      "oscd-svg-icon": En
    };
  }
  static {
    this.styles = [
      Mi(sr),
      Mi(nr),
      on`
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
    `
    ];
  }
  connectedCallback() {
    super.connectedCallback(), this.load(), window.addEventListener("keydown", this.onKeydown);
  }
  disconnectedCallback() {
    window.removeEventListener("keydown", this.onKeydown), window.clearTimeout(this.copyTimer), super.disconnectedCallback();
  }
  willUpdate(t) {
    (t.has("query") || t.has("iconStyle") || t.has("fill") || t.has("showRemoved")) && (this.pendingScrollReset = !0), this.visible = this.iconSet && this.catalog ? ur(
      this.catalog,
      this.iconSet,
      this.query,
      this.iconStyle,
      this.fill,
      this.showRemoved
    ) : [], this.selected && !this.visible.some((e) => e.base === this.selected) && (this.selected = null);
  }
  updated() {
    !this.pendingScrollReset || !this.gridScroll || (this.pendingScrollReset = !1, this.gridScroll.scrollTop = 0);
  }
  async load() {
    try {
      const t = await Cr();
      this.iconSet = t, this.catalog = cr(t), this.phase = "ready";
    } catch (t) {
      this.phase = "error", this.loadError = t instanceof Error ? t.message : "Could not load icons";
    }
  }
  toggle(t) {
    this.selected = this.selected === t ? null : t;
  }
  onStyle(t) {
    const e = t.target.value;
    (e === "outlined" || e === "rounded" || e === "sharp") && (this.iconStyle = e);
  }
  onFill(t) {
    const e = t.target.value;
    (e === "filled" || e === "outline") && (this.fill = e);
  }
  async copy(t) {
    try {
      await navigator.clipboard.writeText(t), this.copied = !0, window.clearTimeout(this.copyTimer), this.copyTimer = window.setTimeout(() => {
        this.copied = !1;
      }, 1500);
    } catch {
      this.copied = !1, this.urlField?.select();
    }
  }
  selectedSvg() {
    if (!this.selected || !this.iconSet || !this.catalog) return null;
    const t = this.catalog.icons.find((n) => n.base === this.selected);
    if (!t) return null;
    const e = Ii(
      this.catalog.names,
      t.base,
      this.iconStyle,
      this.fill
    );
    if (!e) return null;
    const i = Us(this.iconSet, e);
    return i ? { label: t.label, svg: i, url: xr(i, this.useBase64) } : null;
  }
  renderTile(t) {
    const e = this.iconSet && this.catalog ? Us(
      this.iconSet,
      Ii(
        this.catalog.names,
        t.base,
        this.iconStyle,
        this.fill
      ) ?? ""
    ) : null;
    return ft`
      <button
        type="button"
        class="tile ${this.selected === t.base ? "selected" : ""}"
        aria-pressed=${this.selected === t.base}
        @click=${() => this.toggle(t.base)}
      >
        <span class="glyph" aria-hidden="true">${_n(e ?? "")}</span>
        <span class="label">${t.label}</span>
      </button>
    `;
  }
  renderDetail() {
    const t = this.selectedSvg();
    return t ? ft`
      <aside class="detail">
        <div class="detail-head">
          <div class="detail-name">${t.label}</div>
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
          <oscd-svg-icon class="preview" src=${t.url}></oscd-svg-icon>
          <img class="preview" src=${t.url} alt="" />
        </div>
        <label class="url-label">
          Data URL
          <textarea readonly .value=${t.url}></textarea>
        </label>
        <div class="url-row">
          <span>${t.url.length} characters</span>
          <button
            type="button"
            class="copy"
            @click=${() => this.copy(t.url)}
          >
            ${this.copied ? "Copied" : "Copy"}
          </button>
        </div>
        <label class="check">
          <input
            type="checkbox"
            .checked=${this.useBase64}
            @change=${(e) => {
      this.useBase64 = e.target.checked;
    }}
          />
          use Base64
        </label>
      </aside>
    ` : F;
  }
  renderWorkspace() {
    return ft`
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
            @input=${(t) => {
      this.query = t.target.value;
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
        <label class="check" title=${Tl}>
          <input
            type="checkbox"
            .checked=${this.showRemoved}
            @change=${(t) => {
      this.showRemoved = t.target.checked;
    }}
          />
          Show removed icons
        </label>
      </div>
      <div class="workspace">
        <div class="grid-scroll">
          ${this.visible.length ? Yo({
      items: this.visible,
      scroller: !0,
      layout: Al,
      // A shrinking filter can notify a range past the new list.
      // Those slots are undefined until the layout catches up.
      keyFunction: (t, e) => t?.base ?? e,
      renderItem: (t) => t ? this.renderTile(t) : ft``
    }) : ft`<p class="empty">No icons</p>`}
        </div>
        ${this.renderDetail()}
      </div>
    `;
  }
  render() {
    return this.phase === "error" ? ft`<p class="status">${this.loadError}</p>` : this.phase !== "ready" ? ft`
        <div class="status">
          <div class="spinner"></div>
          <p>Loading icons…</p>
        </div>
      ` : this.renderWorkspace();
  }
}
st([
  Bi({ attribute: !1 })
], nt.prototype, "doc");
st([
  gt()
], nt.prototype, "phase");
st([
  gt()
], nt.prototype, "loadError");
st([
  gt()
], nt.prototype, "query");
st([
  gt()
], nt.prototype, "iconStyle");
st([
  gt()
], nt.prototype, "fill");
st([
  gt()
], nt.prototype, "showRemoved");
st([
  gt()
], nt.prototype, "selected");
st([
  gt()
], nt.prototype, "useBase64");
st([
  gt()
], nt.prototype, "copied");
st([
  mn("textarea")
], nt.prototype, "urlField");
st([
  mn(".grid-scroll")
], nt.prototype, "gridScroll");
export {
  nt as default
};
