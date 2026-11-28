/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const W = globalThis, ie = W.ShadowRoot && (W.ShadyCSS === void 0 || W.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, se = Symbol(), he = /* @__PURE__ */ new WeakMap();
let Pe = class {
  constructor(e, s, i) {
    if (this._$cssResult$ = !0, i !== se) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = s;
  }
  get styleSheet() {
    let e = this.o;
    const s = this.t;
    if (ie && e === void 0) {
      const i = s !== void 0 && s.length === 1;
      i && (e = he.get(s)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && he.set(s, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const De = (t) => new Pe(typeof t == "string" ? t : t + "", void 0, se), Ne = (t, ...e) => {
  const s = t.length === 1 ? t[0] : e.reduce((i, o, n) => i + ((a) => {
    if (a._$cssResult$ === !0) return a.cssText;
    if (typeof a == "number") return a;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + a + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(o) + t[n + 1], t[0]);
  return new Pe(s, t, se);
}, qe = (t, e) => {
  if (ie) t.adoptedStyleSheets = e.map((s) => s instanceof CSSStyleSheet ? s : s.styleSheet);
  else for (const s of e) {
    const i = document.createElement("style"), o = W.litNonce;
    o !== void 0 && i.setAttribute("nonce", o), i.textContent = s.cssText, t.appendChild(i);
  }
}, ue = ie ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((e) => {
  let s = "";
  for (const i of e.cssRules) s += i.cssText;
  return De(s);
})(t) : t;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Ve, defineProperty: Fe, getOwnPropertyDescriptor: Ze, getOwnPropertyNames: We, getOwnPropertySymbols: Ke, getPrototypeOf: Ge } = Object, J = globalThis, fe = J.trustedTypes, Je = fe ? fe.emptyScript : "", Xe = J.reactiveElementPolyfillSupport, B = (t, e) => t, K = { toAttribute(t, e) {
  switch (e) {
    case Boolean:
      t = t ? Je : null;
      break;
    case Object:
    case Array:
      t = t == null ? t : JSON.stringify(t);
  }
  return t;
}, fromAttribute(t, e) {
  let s = t;
  switch (e) {
    case Boolean:
      s = t !== null;
      break;
    case Number:
      s = t === null ? null : Number(t);
      break;
    case Object:
    case Array:
      try {
        s = JSON.parse(t);
      } catch {
        s = null;
      }
  }
  return s;
} }, oe = (t, e) => !Ve(t, e), _e = { attribute: !0, type: String, converter: K, reflect: !1, useDefault: !1, hasChanged: oe };
Symbol.metadata ??= Symbol("metadata"), J.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let P = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, s = _e) {
    if (s.state && (s.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((s = Object.create(s)).wrapped = !0), this.elementProperties.set(e, s), !s.noAccessor) {
      const i = Symbol(), o = this.getPropertyDescriptor(e, i, s);
      o !== void 0 && Fe(this.prototype, e, o);
    }
  }
  static getPropertyDescriptor(e, s, i) {
    const { get: o, set: n } = Ze(this.prototype, e) ?? { get() {
      return this[s];
    }, set(a) {
      this[s] = a;
    } };
    return { get: o, set(a) {
      const d = o?.call(this);
      n?.call(this, a), this.requestUpdate(e, d, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? _e;
  }
  static _$Ei() {
    if (this.hasOwnProperty(B("elementProperties"))) return;
    const e = Ge(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(B("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(B("properties"))) {
      const s = this.properties, i = [...We(s), ...Ke(s)];
      for (const o of i) this.createProperty(o, s[o]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const s = litPropertyMetadata.get(e);
      if (s !== void 0) for (const [i, o] of s) this.elementProperties.set(i, o);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [s, i] of this.elementProperties) {
      const o = this._$Eu(s, i);
      o !== void 0 && this._$Eh.set(o, s);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const s = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const o of i) s.unshift(ue(o));
    } else e !== void 0 && s.push(ue(e));
    return s;
  }
  static _$Eu(e, s) {
    const i = s.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), s = this.constructor.elementProperties;
    for (const i of s.keys()) this.hasOwnProperty(i) && (e.set(i, this[i]), delete this[i]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return qe(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, s, i) {
    this._$AK(e, i);
  }
  _$ET(e, s) {
    const i = this.constructor.elementProperties.get(e), o = this.constructor._$Eu(e, i);
    if (o !== void 0 && i.reflect === !0) {
      const n = (i.converter?.toAttribute !== void 0 ? i.converter : K).toAttribute(s, i.type);
      this._$Em = e, n == null ? this.removeAttribute(o) : this.setAttribute(o, n), this._$Em = null;
    }
  }
  _$AK(e, s) {
    const i = this.constructor, o = i._$Eh.get(e);
    if (o !== void 0 && this._$Em !== o) {
      const n = i.getPropertyOptions(o), a = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : K;
      this._$Em = o;
      const d = a.fromAttribute(s, n.type);
      this[o] = d ?? this._$Ej?.get(o) ?? d, this._$Em = null;
    }
  }
  requestUpdate(e, s, i, o = !1, n) {
    if (e !== void 0) {
      const a = this.constructor;
      if (o === !1 && (n = this[e]), i ??= a.getPropertyOptions(e), !((i.hasChanged ?? oe)(n, s) || i.useDefault && i.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, i)))) return;
      this.C(e, s, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, s, { useDefault: i, reflect: o, wrapped: n }, a) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? s ?? this[e]), n !== !0 || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (s = void 0), this._$AL.set(e, s)), o === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (s) {
      Promise.reject(s);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [o, n] of this._$Ep) this[o] = n;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [o, n] of i) {
        const { wrapped: a } = n, d = this[o];
        a !== !0 || this._$AL.has(o) || d === void 0 || this.C(o, void 0, n, d);
      }
    }
    let e = !1;
    const s = this._$AL;
    try {
      e = this.shouldUpdate(s), e ? (this.willUpdate(s), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(s)) : this._$EM();
    } catch (i) {
      throw e = !1, this._$EM(), i;
    }
    e && this._$AE(s);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((s) => s.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((s) => this._$ET(s, this[s])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
P.elementStyles = [], P.shadowRootOptions = { mode: "open" }, P[B("elementProperties")] = /* @__PURE__ */ new Map(), P[B("finalized")] = /* @__PURE__ */ new Map(), Xe?.({ ReactiveElement: P }), (J.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ne = globalThis, me = (t) => t, G = ne.trustedTypes, ge = G ? G.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, Oe = "$lit$", S = `lit$${Math.random().toFixed(9).slice(2)}$`, Re = "?" + S, Qe = `<${Re}>`, C = document, H = () => C.createComment(""), j = (t) => t === null || typeof t != "object" && typeof t != "function", ae = Array.isArray, Ye = (t) => ae(t) || typeof t?.[Symbol.iterator] == "function", ee = `[ 	
\f\r]`, I = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ve = /-->/g, be = />/g, E = RegExp(`>|${ee}(?:([^\\s"'>=/]+)(${ee}*=${ee}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ye = /'/g, xe = /"/g, ze = /^(?:script|style|textarea|title)$/i, et = (t) => (e, ...s) => ({ _$litType$: t, strings: e, values: s }), f = et(1), R = Symbol.for("lit-noChange"), h = Symbol.for("lit-nothing"), $e = /* @__PURE__ */ new WeakMap(), T = C.createTreeWalker(C, 129);
function Le(t, e) {
  if (!ae(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return ge !== void 0 ? ge.createHTML(e) : e;
}
const tt = (t, e) => {
  const s = t.length - 1, i = [];
  let o, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", a = I;
  for (let d = 0; d < s; d++) {
    const l = t[d];
    let r, _, u = -1, m = 0;
    for (; m < l.length && (a.lastIndex = m, _ = a.exec(l), _ !== null); ) m = a.lastIndex, a === I ? _[1] === "!--" ? a = ve : _[1] !== void 0 ? a = be : _[2] !== void 0 ? (ze.test(_[2]) && (o = RegExp("</" + _[2], "g")), a = E) : _[3] !== void 0 && (a = E) : a === E ? _[0] === ">" ? (a = o ?? I, u = -1) : _[1] === void 0 ? u = -2 : (u = a.lastIndex - _[2].length, r = _[1], a = _[3] === void 0 ? E : _[3] === '"' ? xe : ye) : a === xe || a === ye ? a = E : a === ve || a === be ? a = I : (a = E, o = void 0);
    const c = a === E && t[d + 1].startsWith("/>") ? " " : "";
    n += a === I ? l + Qe : u >= 0 ? (i.push(r), l.slice(0, u) + Oe + l.slice(u) + S + c) : l + S + (u === -2 ? d : c);
  }
  return [Le(t, n + (t[s] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class D {
  constructor({ strings: e, _$litType$: s }, i) {
    let o;
    this.parts = [];
    let n = 0, a = 0;
    const d = e.length - 1, l = this.parts, [r, _] = tt(e, s);
    if (this.el = D.createElement(r, i), T.currentNode = this.el.content, s === 2 || s === 3) {
      const u = this.el.content.firstChild;
      u.replaceWith(...u.childNodes);
    }
    for (; (o = T.nextNode()) !== null && l.length < d; ) {
      if (o.nodeType === 1) {
        if (o.hasAttributes()) for (const u of o.getAttributeNames()) if (u.endsWith(Oe)) {
          const m = _[a++], c = o.getAttribute(u).split(S), g = /([.?@])?(.*)/.exec(m);
          l.push({ type: 1, index: n, name: g[2], strings: c, ctor: g[1] === "." ? st : g[1] === "?" ? ot : g[1] === "@" ? nt : X }), o.removeAttribute(u);
        } else u.startsWith(S) && (l.push({ type: 6, index: n }), o.removeAttribute(u));
        if (ze.test(o.tagName)) {
          const u = o.textContent.split(S), m = u.length - 1;
          if (m > 0) {
            o.textContent = G ? G.emptyScript : "";
            for (let c = 0; c < m; c++) o.append(u[c], H()), T.nextNode(), l.push({ type: 2, index: ++n });
            o.append(u[m], H());
          }
        }
      } else if (o.nodeType === 8) if (o.data === Re) l.push({ type: 2, index: n });
      else {
        let u = -1;
        for (; (u = o.data.indexOf(S, u + 1)) !== -1; ) l.push({ type: 7, index: n }), u += S.length - 1;
      }
      n++;
    }
  }
  static createElement(e, s) {
    const i = C.createElement("template");
    return i.innerHTML = e, i;
  }
}
function z(t, e, s = t, i) {
  if (e === R) return e;
  let o = i !== void 0 ? s._$Co?.[i] : s._$Cl;
  const n = j(e) ? void 0 : e._$litDirective$;
  return o?.constructor !== n && (o?._$AO?.(!1), n === void 0 ? o = void 0 : (o = new n(t), o._$AT(t, s, i)), i !== void 0 ? (s._$Co ??= [])[i] = o : s._$Cl = o), o !== void 0 && (e = z(t, o._$AS(t, e.values), o, i)), e;
}
class it {
  constructor(e, s) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = s;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: s }, parts: i } = this._$AD, o = (e?.creationScope ?? C).importNode(s, !0);
    T.currentNode = o;
    let n = T.nextNode(), a = 0, d = 0, l = i[0];
    for (; l !== void 0; ) {
      if (a === l.index) {
        let r;
        l.type === 2 ? r = new V(n, n.nextSibling, this, e) : l.type === 1 ? r = new l.ctor(n, l.name, l.strings, this, e) : l.type === 6 && (r = new at(n, this, e)), this._$AV.push(r), l = i[++d];
      }
      a !== l?.index && (n = T.nextNode(), a++);
    }
    return T.currentNode = C, o;
  }
  p(e) {
    let s = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, s), s += i.strings.length - 2) : i._$AI(e[s])), s++;
  }
}
class V {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, s, i, o) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = e, this._$AB = s, this._$AM = i, this.options = o, this._$Cv = o?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const s = this._$AM;
    return s !== void 0 && e?.nodeType === 11 && (e = s.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, s = this) {
    e = z(this, e, s), j(e) ? e === h || e == null || e === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : e !== this._$AH && e !== R && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Ye(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== h && j(this._$AH) ? this._$AA.nextSibling.data = e : this.T(C.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: s, _$litType$: i } = e, o = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = D.createElement(Le(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === o) this._$AH.p(s);
    else {
      const n = new it(o, this), a = n.u(this.options);
      n.p(s), this.T(a), this._$AH = n;
    }
  }
  _$AC(e) {
    let s = $e.get(e.strings);
    return s === void 0 && $e.set(e.strings, s = new D(e)), s;
  }
  k(e) {
    ae(this._$AH) || (this._$AH = [], this._$AR());
    const s = this._$AH;
    let i, o = 0;
    for (const n of e) o === s.length ? s.push(i = new V(this.O(H()), this.O(H()), this, this.options)) : i = s[o], i._$AI(n), o++;
    o < s.length && (this._$AR(i && i._$AB.nextSibling, o), s.length = o);
  }
  _$AR(e = this._$AA.nextSibling, s) {
    for (this._$AP?.(!1, !0, s); e !== this._$AB; ) {
      const i = me(e).nextSibling;
      me(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class X {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, s, i, o, n) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = e, this.name = s, this._$AM = o, this.options = n, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = h;
  }
  _$AI(e, s = this, i, o) {
    const n = this.strings;
    let a = !1;
    if (n === void 0) e = z(this, e, s, 0), a = !j(e) || e !== this._$AH && e !== R, a && (this._$AH = e);
    else {
      const d = e;
      let l, r;
      for (e = n[0], l = 0; l < n.length - 1; l++) r = z(this, d[i + l], s, l), r === R && (r = this._$AH[l]), a ||= !j(r) || r !== this._$AH[l], r === h ? e = h : e !== h && (e += (r ?? "") + n[l + 1]), this._$AH[l] = r;
    }
    a && !o && this.j(e);
  }
  j(e) {
    e === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class st extends X {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === h ? void 0 : e;
  }
}
class ot extends X {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== h);
  }
}
class nt extends X {
  constructor(e, s, i, o, n) {
    super(e, s, i, o, n), this.type = 5;
  }
  _$AI(e, s = this) {
    if ((e = z(this, e, s, 0) ?? h) === R) return;
    const i = this._$AH, o = e === h && i !== h || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, n = e !== h && (i === h || o);
    o && this.element.removeEventListener(this.name, this, i), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class at {
  constructor(e, s, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = s, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    z(this, e);
  }
}
const rt = ne.litHtmlPolyfillSupport;
rt?.(D, V), (ne.litHtmlVersions ??= []).push("3.3.3");
const lt = (t, e, s) => {
  const i = s?.renderBefore ?? e;
  let o = i._$litPart$;
  if (o === void 0) {
    const n = s?.renderBefore ?? null;
    i._$litPart$ = o = new V(e.insertBefore(H(), n), n, void 0, s ?? {});
  }
  return o._$AI(t), o;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const re = globalThis;
class O extends P {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const s = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = lt(s, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return R;
  }
}
O._$litElement$ = !0, O.finalized = !0, re.litElementHydrateSupport?.({ LitElement: O });
const ct = re.litElementPolyfillSupport;
ct?.({ LitElement: O });
(re.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ue = (t) => (e, s) => {
  s !== void 0 ? s.addInitializer(() => {
    customElements.define(t, e);
  }) : customElements.define(t, e);
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const dt = { attribute: !0, type: String, converter: K, reflect: !1, hasChanged: oe }, pt = (t = dt, e, s) => {
  const { kind: i, metadata: o } = s;
  let n = globalThis.litPropertyMetadata.get(o);
  if (n === void 0 && globalThis.litPropertyMetadata.set(o, n = /* @__PURE__ */ new Map()), i === "setter" && ((t = Object.create(t)).wrapped = !0), n.set(s.name, t), i === "accessor") {
    const { name: a } = s;
    return { set(d) {
      const l = e.get.call(this);
      e.set.call(this, d), this.requestUpdate(a, l, t, !0, d);
    }, init(d) {
      return d !== void 0 && this.C(a, void 0, t, d), d;
    } };
  }
  if (i === "setter") {
    const { name: a } = s;
    return function(d) {
      const l = this[a];
      e.call(this, d), this.requestUpdate(a, l, t, !0, d);
    };
  }
  throw Error("Unsupported decorator location: " + i);
};
function le(t) {
  return (e, s) => typeof s == "object" ? pt(t, e, s) : ((i, o, n) => {
    const a = o.hasOwnProperty(n);
    return o.constructor.createProperty(n, i), a ? Object.getOwnPropertyDescriptor(o, n) : void 0;
  })(t, e, s);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function w(t) {
  return le({ ...t, state: !0, attribute: !1 });
}
const we = {
  es: {
    card_name: "Tarjeta de parada TITSA",
    card_description: "Tarjeta no oficial estilo marquesina para llegadas en tiempo real de TITSA (Tenerife).",
    now: "Ahora",
    min_short: "min",
    stop_prefix: "Parada",
    refresh: "Actualizar",
    check_now: "Consultar ahora",
    paused_title: "Sondeo en pausa",
    paused_subtitle: "Fuera de ventana horaria o en modo manual.",
    empty_title: "Sin llegadas estimadas",
    empty_subtitle: "No hay guaguas aproximándose en este momento.",
    unavailable_title: "Parada no disponible",
    unavailable_subtitle: "Comprueba la conexión con la integración TITSA.",
    entity_missing_title: "Entidad no encontrada",
    entity_missing_subtitle: "Selecciona un sensor de parada de TITSA en el editor.",
    updated_at: "Actualizado",
    manual_badge: "Manual",
    show_more: "Ver {count} más",
    show_less: "Ver menos",
    no_refresh_button: "Botón de actualización no encontrado",
    refresh_cooldown: "Espera {seconds} segundos antes de volver a actualizar esta parada.",
    refresh_cooldown_one: "Espera 1 segundo antes de volver a actualizar esta parada.",
    refresh_error: "No se pudo actualizar. Espera unos segundos e inténtalo de nuevo.",
    open_line_tooltip: "Ver ficha de la línea {line} en titsa.com",
    open_line_aria: "Línea {line}, {destination}, {eta}. Abrir ficha en titsa.com",
    open_line_aria_no_dest: "Línea {line}, {eta}. Abrir ficha en titsa.com",
    multi_default_title: "Paradas TITSA",
    multi_summary_active: "Sondeo activo · {count} paradas",
    multi_summary_mixed: "{active} activa · {paused} en pausa",
    multi_summary_mixed_plural: "{active} activas · {paused} en pausa",
    multi_summary_paused: "{count} paradas en pausa · Pulsa para consultar",
    stop_tap_to_check: "Consultar",
    stop_paused_short: "En pausa",
    stop_checking: "Consultando…",
    stop_unavailable_short: "No disponible",
    stop_missing_short: "No encontrada",
    paused_compact_hint: "En pausa · Pulsa para consultar",
    refresh_stop: "Actualizar {stop}",
    stop_toggle_aria_paused: "{stop}, sondeo en pausa. Pulsar para consultar",
    stop_toggle_aria_expanded: "{stop}, desplegada. Pulsar para plegar",
    stop_toggle_aria_collapsed: "{stop}, plegada, {count} llegadas. Pulsar para desplegar",
    stop_toggle_aria_collapsed_empty: "{stop}, sin llegadas estimadas. Pulsar para desplegar",
    // Editor labels
    editor_entity: "Sensor de parada TITSA",
    editor_entities: "Paradas TITSA (una o varias)",
    editor_title: "Título personalizado (opcional)",
    editor_style: "Estilo visual",
    editor_style_marquesina: "Marquesina TITSA (cabecera verde)",
    editor_style_minimal: "Minimalista (nativo de Home Assistant)",
    editor_max_arrivals: "Máximo de llegadas visibles",
    editor_compact: "Modo compacto",
    editor_show_arrival_time: "Mostrar hora estimada (HH:MM)",
    editor_show_route_name: "Mostrar nombre completo de la línea",
    editor_show_footer: "Mostrar pie con última actualización",
    editor_tap_to_refresh: "Actualizar al pulsar sobre la tarjeta",
    editor_open_line_url: "Abrir ficha de línea en titsa.com al pulsar",
    editor_accordion: "Modo acordeón (una sola parada desplegada)",
    editor_auto_expand_active: "Desplegar automáticamente paradas con sondeo activo",
    editor_collapse_when_paused: "Compactar tarjeta cuando el sondeo está en pausa",
    editor_refresh_entity: "Botón de actualización (detección automática)",
    editor_lines: "Filtrar líneas en esta tarjeta (opcional)"
  },
  en: {
    card_name: "TITSA Bus Stop Card",
    card_description: "Unofficial bus-shelter marquee card for TITSA (Tenerife) real-time arrivals.",
    now: "Now",
    min_short: "min",
    stop_prefix: "Stop",
    refresh: "Refresh",
    check_now: "Check now",
    paused_title: "Polling paused",
    paused_subtitle: "Outside schedule window or manual-only mode.",
    empty_title: "No upcoming buses",
    empty_subtitle: "No buses are approaching this stop right now.",
    unavailable_title: "Stop unavailable",
    unavailable_subtitle: "Check the TITSA integration connection.",
    entity_missing_title: "Entity not found",
    entity_missing_subtitle: "Select a TITSA stop sensor in the card editor.",
    updated_at: "Updated",
    manual_badge: "Manual",
    show_more: "Show {count} more",
    show_less: "Show less",
    no_refresh_button: "Refresh button entity not found",
    refresh_cooldown: "Please wait {seconds} seconds before refreshing this stop again.",
    refresh_cooldown_one: "Please wait 1 second before refreshing this stop again.",
    refresh_error: "Unable to refresh right now. Wait a moment and try again.",
    open_line_tooltip: "View line {line} info on titsa.com",
    open_line_aria: "Line {line}, {destination}, {eta}. Open line info on titsa.com",
    open_line_aria_no_dest: "Line {line}, {eta}. Open line info on titsa.com",
    multi_default_title: "TITSA Stops",
    multi_summary_active: "Active polling · {count} stops",
    multi_summary_mixed: "{active} active · {paused} paused",
    multi_summary_mixed_plural: "{active} active · {paused} paused",
    multi_summary_paused: "{count} stops paused · Tap to check",
    stop_tap_to_check: "Check",
    stop_paused_short: "Paused",
    stop_checking: "Checking…",
    stop_unavailable_short: "Unavailable",
    stop_missing_short: "Not found",
    paused_compact_hint: "Paused · Tap to check",
    refresh_stop: "Refresh {stop}",
    stop_toggle_aria_paused: "{stop}, polling paused. Tap to check",
    stop_toggle_aria_expanded: "{stop}, expanded. Tap to collapse",
    stop_toggle_aria_collapsed: "{stop}, collapsed, {count} arrivals. Tap to expand",
    stop_toggle_aria_collapsed_empty: "{stop}, no upcoming buses. Tap to expand",
    // Editor labels
    editor_entity: "TITSA stop sensor",
    editor_entities: "TITSA stops (one or multiple)",
    editor_title: "Custom title (optional)",
    editor_style: "Visual style",
    editor_style_marquesina: "TITSA Bus Shelter (green header)",
    editor_style_minimal: "Minimal (native Home Assistant)",
    editor_max_arrivals: "Maximum visible arrivals",
    editor_compact: "Compact mode",
    editor_show_arrival_time: "Show estimated clock time (HH:MM)",
    editor_show_route_name: "Show full route description",
    editor_show_footer: "Show footer with last update",
    editor_tap_to_refresh: "Tap card to refresh",
    editor_open_line_url: "Open line info on titsa.com on tap",
    editor_accordion: "Accordion mode (one expanded stop at a time)",
    editor_auto_expand_active: "Auto-expand stops with active polling",
    editor_collapse_when_paused: "Compact card when polling is paused",
    editor_refresh_entity: "Refresh button override (auto-detected)",
    editor_lines: "Filter lines on this card (optional)"
  }
};
function ht() {
  if (!(typeof window > "u"))
    try {
      const t = window.localStorage?.getItem("selectedLanguage");
      if (!t) return;
      const e = JSON.parse(t);
      return typeof e == "string" && e.trim() ? e.trim() : void 0;
    } catch {
      return;
    }
}
function N(t) {
  const e = [
    t?.selectedLanguage,
    t?.language,
    t?.locale?.language,
    t?.config?.language,
    ht(),
    typeof document < "u" ? document.documentElement?.lang : void 0,
    typeof navigator < "u" ? navigator.language : void 0
  ];
  for (const s of e)
    if (typeof s == "string" && s.trim())
      return s.trim().toLowerCase().startsWith("es") ? "es" : "en";
  return "es";
}
function p(t, e, s) {
  const i = N(t);
  let o = we[i]?.[e] ?? we.en[e] ?? e;
  if (s)
    for (const [n, a] of Object.entries(s))
      o = o.replace(`{${n}}`, String(a));
  return o;
}
function Se(t, e) {
  const s = Number.parseInt(String(e ?? ""), 10);
  if (!Number.isNaN(s) && s <= 1)
    return p(t, "refresh_cooldown_one");
  const i = !Number.isNaN(s) && s > 0 ? s : 30;
  return p(t, "refresh_cooldown", { seconds: i });
}
function Ae(t, e) {
  if (e && typeof e == "object") {
    const s = e;
    if (s.translation_domain === "titsa" && s.translation_key === "refresh_cooldown")
      return Se(t, s.translation_placeholders?.seconds);
    if (s.translation_domain && s.translation_key && typeof t?.localize == "function") {
      const i = t.localize(
        `component.${s.translation_domain}.exceptions.${s.translation_key}.message`,
        s.translation_placeholders ?? {}
      );
      if (i && i.trim())
        return i;
    }
    if (typeof s.message == "string" && s.message.trim()) {
      const i = s.message.trim(), o = i.match(/(?:please\s+wait|espera)\s+(\d+)\s+second|espera\s+(\d+)\s+segundo/i);
      return o ? Se(t, o[1] ?? o[2]) : /not found/i.test(i) ? p(t, "no_refresh_button") : N(t) === "es" && /^(?:failed to|unable to|error fetching|rate limited|service .+ not found|action .+ not found)/i.test(
        i
      ) ? p(t, "refresh_error") : i;
    }
  }
  return p(t, "refresh_error");
}
function Ie(t) {
  if (typeof window > "u" || !Array.isArray(window.customCards)) return;
  const e = window.customCards.find((o) => o.type === "ha-titsa-card");
  if (!e) return;
  const s = p(t, "card_name"), i = p(t, "card_description");
  e.name !== s && (e.name = s), e.description !== i && (e.description = i);
}
const ut = /* @__PURE__ */ new Set([
  "de",
  "del",
  "la",
  "las",
  "los",
  "el",
  "y",
  "e",
  "a",
  "al",
  "en",
  "con",
  "por",
  "lo"
]), ft = /* @__PURE__ */ new Set(["TFS", "TFN", "ULL", "IES", "CEIP", "S/C", "SC", "TITSA", "(T)"]);
function y(t) {
  const e = t.trim().toUpperCase();
  if (!e) return "";
  const s = e.match(/^0*(\d+)([A-Z]*)$/);
  return s ? `${s[1].replace(/^0+/, "") || "0"}${s[2]}` : e;
}
const te = "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios";
function _t(t) {
  if (t == null) return te;
  const e = y(String(t));
  if (!/^[1-9]\d{0,3}$/.test(e))
    return te;
  const s = e.padStart(3, "0");
  return `${te}/linea-${s}`;
}
function ke(t) {
  const e = t.replace(/\s+/g, " ").trim().replace(/\.(?=[A-ZÁÉÍÓÚÜÑ]{2})/g, ". ");
  if (!e) return "";
  if (e !== e.toUpperCase()) return e;
  const s = e.split(" ");
  return s.map((i, o) => {
    if (ft.has(i) || /^(?:[A-ZÁÉÍÓÚÜÑ]\.){2,}$/.test(i))
      return i;
    const a = i.toLowerCase().match(/^([("'\-/]*)([^\W\d_])(.*)$/u);
    if (!a) return i;
    const [, d, l, r] = a, _ = l + r, u = o > 0 ? s[o - 1] : "";
    return !(o === 0 || /^[-–—/:|]$/.test(u) || /[-–—/:|]$/.test(u)) && !d && ut.has(_) ? _ : `${d}${l.toUpperCase()}${r}`;
  }).join(" ");
}
function mt(t) {
  if (!t) return [];
  const e = t.attributes;
  if (Array.isArray(e.arrivals))
    return e.arrivals;
  if (typeof e.line == "string" && e.line.trim()) {
    const s = [];
    (typeof e.minutes == "number" && !Number.isNaN(e.minutes) || t.state && t.state !== "unknown" && t.state !== "unavailable" && !Number.isNaN(Date.parse(t.state))) && s.push({
      line: e.line,
      line_name: e.line_name ?? void 0,
      destination: e.destination ?? "",
      minutes: typeof e.minutes == "number" ? e.minutes : 0,
      estimated_arrival: t.state,
      is_approximate: !1
    });
    for (const o of e.following_arrivals ?? [])
      s.push({
        line: e.line,
        line_name: e.line_name ?? void 0,
        destination: o.destination,
        minutes: o.minutes,
        estimated_arrival: o.estimated_arrival,
        is_approximate: o.is_approximate
      });
    return s;
  }
  return [];
}
function Ee(t, e = Date.now()) {
  if (t.estimated_arrival) {
    const s = Date.parse(t.estimated_arrival);
    if (!Number.isNaN(s)) {
      const i = (s - e) / 1e3;
      return i <= 30 ? 0 : Math.round(i / 60);
    }
  }
  return Math.max(0, Math.round(t.minutes ?? 0));
}
function gt(t, e = Date.now(), s = 90) {
  if (!t.estimated_arrival) return !1;
  const i = Date.parse(t.estimated_arrival);
  return Number.isNaN(i) ? !1 : (i - e) / 1e3 < -s;
}
function vt(t, e = Date.now(), s = 4 * 6e4) {
  if (!t) return !1;
  const i = Date.parse(t);
  return Number.isNaN(i) ? !1 : e - i > s;
}
function Te(t, e) {
  if (!t) return "";
  const s = new Date(t);
  if (Number.isNaN(s.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(e === "es" ? "es-ES" : "en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: !1
    }).format(s);
  } catch {
    const i = String(s.getHours()).padStart(2, "0"), o = String(s.getMinutes()).padStart(2, "0");
    return `${i}:${o}`;
  }
}
function $(t) {
  if (!t) return [];
  if (Array.isArray(t.entities) && t.entities.length > 0) {
    const e = /* @__PURE__ */ new Set(), s = [];
    for (const i of t.entities)
      if (typeof i == "string") {
        const o = i.trim();
        if (!o || e.has(o)) continue;
        e.add(o), s.push({ entity: o });
      } else if (i && typeof i == "object" && typeof i.entity == "string") {
        const o = i.entity.trim();
        if (!o || e.has(o)) continue;
        e.add(o);
        const n = { entity: o };
        if (typeof i.title == "string" && i.title.trim() && (n.title = i.title.trim()), typeof i.refresh_entity == "string" && i.refresh_entity.trim() && (n.refresh_entity = i.refresh_entity.trim()), typeof i.max_arrivals == "number" && i.max_arrivals >= 1 && (n.max_arrivals = Math.min(12, Math.floor(i.max_arrivals))), Array.isArray(i.lines)) {
          const a = [
            ...new Set(i.lines.map((d) => y(String(d))).filter(Boolean))
          ];
          a.length > 0 && (n.lines = a);
        }
        s.push(n);
      }
    return s;
  }
  if (typeof t.entity == "string" && t.entity.trim()) {
    const e = { entity: t.entity.trim() };
    return typeof t.title == "string" && t.title.trim() && (e.title = t.title.trim()), typeof t.refresh_entity == "string" && t.refresh_entity.trim() && (e.refresh_entity = t.refresh_entity.trim()), typeof t.max_arrivals == "number" && t.max_arrivals >= 1 && (e.max_arrivals = Math.min(12, Math.floor(t.max_arrivals))), Array.isArray(t.lines) && t.lines.length > 0 && (e.lines = t.lines), [e];
  }
  return [];
}
function Z(t, e, s) {
  if (s)
    return s;
  if (!t || !e)
    return;
  const i = t.entities?.[e];
  if (i?.device_id && t.entities) {
    for (const [d, l] of Object.entries(t.entities))
      if (l?.device_id === i.device_id && d.startsWith("button.") && t.states[d])
        return d;
  }
  const o = e.replace(/^sensor\./, ""), n = /* @__PURE__ */ new Set();
  for (const d of ["_proxima_guagua", "_next_bus"])
    o.endsWith(d) && n.add(o.slice(0, -d.length));
  const a = o.match(/^(.+)_(?:linea|line)_[a-z0-9]+$/i);
  a && n.add(a[1]);
  for (const d of n)
    for (const l of ["_actualizar", "_refresh"]) {
      const r = `button.${d}${l}`;
      if (t.states[r])
        return r;
    }
}
function bt(t) {
  if (!t?.states) return "";
  for (const [e, s] of Object.entries(t.states)) {
    if (!e.startsWith("sensor.") || !s) continue;
    const i = s.attributes;
    if (i && typeof i.stop_id == "string" && Array.isArray(i.arrivals))
      return e;
  }
  return "";
}
function yt(t, e) {
  if (!t || e.length === 0) return [];
  const s = /* @__PURE__ */ new Set();
  for (const i of e) {
    if (!i) continue;
    const o = t.states[i];
    if (!o) continue;
    const n = o.attributes;
    if (typeof n.line == "string") {
      const a = y(n.line);
      a && s.add(a);
    }
    for (const a of n.filtered_lines ?? []) {
      const d = y(String(a));
      d && s.add(d);
    }
    for (const a of n.arrivals ?? []) {
      const d = y(String(a.line));
      d && s.add(d);
    }
  }
  return [...s].sort((i, o) => i.localeCompare(o, void 0, { numeric: !0 }));
}
function Ce(t) {
  const e = Number.parseInt(t, 10);
  return !Number.isNaN(e) && e >= 970 && e <= 979;
}
var xt = Object.defineProperty, $t = Object.getOwnPropertyDescriptor, ce = (t, e, s, i) => {
  for (var o = i > 1 ? void 0 : i ? $t(e, s) : e, n = t.length - 1, a; n >= 0; n--)
    (a = t[n]) && (o = (i ? a(e, s, o) : a(o)) || o);
  return i && o && xt(e, s, o), o;
};
function wt(t) {
  return !!(t.title || t.refresh_entity || t.max_arrivals !== void 0 || t.lines && t.lines.length > 0);
}
let q = class extends O {
  constructor() {
    super(...arguments), this._stopOverrides = /* @__PURE__ */ new Map(), this._computeLabel = (t) => p(this.hass, `editor_${t.name}`);
  }
  setConfig(t) {
    if (this._stopOverrides.clear(), Array.isArray(t.entities)) {
      for (const e of t.entities)
        if (e && typeof e == "object" && typeof e.entity == "string") {
          const s = e.entity.trim();
          s && wt(e) && this._stopOverrides.set(s, { ...e, entity: s });
        }
    }
    this._config = {
      style: "marquesina",
      max_arrivals: 5,
      compact: !1,
      show_arrival_time: !1,
      show_route_name: !1,
      show_footer: !0,
      tap_to_refresh: !0,
      accordion: !1,
      collapse_when_paused: !1,
      ...t,
      open_line_url: t.open_line_url !== !1,
      auto_expand_active: t.auto_expand_active !== !1
    };
  }
  _getSelectedEntityIds() {
    return $(this._config).map((t) => t.entity);
  }
  _getFormData() {
    return this._config ? {
      ...this._config,
      entities: this._getSelectedEntityIds()
    } : {};
  }
  _buildSchema() {
    const t = this._getSelectedEntityIds(), e = t.length >= 2, s = new Set(
      yt(this.hass, t)
    );
    for (const n of this._config?.lines ?? []) {
      const a = y(String(n));
      a && s.add(a);
    }
    const i = [...s].sort((n, a) => n.localeCompare(a, void 0, { numeric: !0 })).map((n) => ({ value: n, label: n })), o = [
      {
        name: "entities",
        required: !0,
        selector: {
          entity: {
            multiple: !0,
            filter: { domain: "sensor", integration: "titsa" }
          }
        }
      },
      {
        name: "style",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              {
                value: "marquesina",
                label: p(this.hass, "editor_style_marquesina")
              },
              {
                value: "minimal",
                label: p(this.hass, "editor_style_minimal")
              }
            ]
          }
        }
      },
      {
        name: "title",
        selector: { text: {} }
      },
      {
        name: "max_arrivals",
        selector: {
          number: { min: 1, max: 12, step: 1, mode: "slider" }
        }
      },
      {
        name: "lines",
        selector: {
          select: {
            multiple: !0,
            custom_value: !0,
            mode: "dropdown",
            options: i
          }
        }
      },
      {
        name: "compact",
        selector: { boolean: {} }
      },
      {
        name: "show_arrival_time",
        selector: { boolean: {} }
      },
      {
        name: "show_route_name",
        selector: { boolean: {} }
      },
      {
        name: "show_footer",
        selector: { boolean: {} }
      },
      {
        name: "tap_to_refresh",
        selector: { boolean: {} }
      },
      {
        name: "open_line_url",
        selector: { boolean: {} }
      }
    ];
    return e ? o.push(
      {
        name: "accordion",
        selector: { boolean: {} }
      },
      {
        name: "auto_expand_active",
        selector: { boolean: {} }
      }
    ) : o.push(
      {
        name: "collapse_when_paused",
        selector: { boolean: {} }
      },
      {
        name: "refresh_entity",
        selector: {
          entity: {
            filter: { domain: "button", integration: "titsa" }
          }
        }
      }
    ), o;
  }
  _valueChanged(t) {
    if (!this._config) return;
    const e = t.detail.value ?? {};
    let s;
    Array.isArray(e.entities) ? s = [
      ...new Set(
        e.entities.map(
          (o) => typeof o == "string" ? o.trim() : o && typeof o == "object" && typeof o.entity == "string" ? o.entity.trim() : ""
        ).filter(Boolean)
      )
    ] : typeof e.entity == "string" ? s = e.entity.trim() ? [e.entity.trim()] : [] : s = this._getSelectedEntityIds();
    const i = {
      ...this._config,
      ...e,
      type: this._config.type || "custom:ha-titsa-card"
    };
    if (s.length >= 2)
      delete i.entity, delete i.refresh_entity, delete i.collapse_when_paused, i.entities = s.map((o) => this._stopOverrides.get(o) ?? o);
    else {
      const o = s[0] ?? "";
      delete i.accordion, delete i.auto_expand_active, o && this._stopOverrides.has(o) ? (delete i.entity, i.entities = [this._stopOverrides.get(o)]) : (delete i.entities, i.entity = o);
    }
    if ((!i.title || !i.title.trim()) && delete i.title, i.refresh_entity || delete i.refresh_entity, Array.isArray(i.lines)) {
      const o = [
        ...new Set(i.lines.map((n) => y(String(n))).filter(Boolean))
      ];
      o.length > 0 ? i.lines = o : delete i.lines;
    } else
      delete i.lines;
    this._config = {
      ...i,
      open_line_url: i.open_line_url !== !1,
      auto_expand_active: i.auto_expand_active !== !1
    }, this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: i },
        bubbles: !0,
        composed: !0
      })
    );
  }
  render() {
    return !this.hass || !this._config ? h : (Ie(this.hass), f`
      <div class="editor">
        <ha-form
          .hass=${this.hass}
          .data=${this._getFormData()}
          .schema=${this._buildSchema()}
          .computeLabel=${this._computeLabel}
          @value-changed=${this._valueChanged}
        ></ha-form>
      </div>
    `);
  }
};
q.styles = Ne`
    .editor {
      padding: 4px 0;
    }
  `;
ce([
  le({ attribute: !1 })
], q.prototype, "hass", 2);
ce([
  w()
], q.prototype, "_config", 2);
q = ce([
  Ue("ha-titsa-card-editor")
], q);
const St = Ne`
  :host {
    display: block;
    --titsa-green: #75ad1c;
    --titsa-green-dark: #578611;
    --titsa-green-tint: rgba(117, 173, 28, 0.14);
    --titsa-night: #2c4c7e;
    --titsa-urgent-bg: rgba(117, 173, 28, 0.18);
    --titsa-urgent-fg: #4b7809;
    --titsa-radius: var(--ha-card-border-radius, 12px);
  }

  ha-card.dark {
    --titsa-urgent-fg: #9bd63c;
    --titsa-urgent-bg: rgba(140, 198, 63, 0.22);
  }

  @media (prefers-color-scheme: dark) {
    ha-card:not(.light) {
      --titsa-urgent-fg: #9bd63c;
      --titsa-urgent-bg: rgba(140, 198, 63, 0.22);
    }
  }

  ha-card {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    position: relative;
    transition: box-shadow 180ms ease;
  }

  ha-card.card-interactive {
    cursor: pointer;
  }

  /* ── Header: Marquesina (TITSA shelter green banner) ── */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 13px 16px;
    transition:
      filter 140ms ease,
      background-color 140ms ease;
  }

  .header.refresh-zone {
    cursor: pointer;
  }

  .header.marquesina {
    background: linear-gradient(135deg, #7cb421 0%, var(--titsa-green-dark) 100%);
    color: #ffffff;
  }

  .header.marquesina.refresh-zone:hover {
    filter: brightness(1.03);
  }

  .header.minimal {
    background: transparent;
    color: var(--primary-text-color);
    border-bottom: 1px solid var(--divider-color, rgba(127, 127, 127, 0.18));
    padding: 12px 16px 10px;
  }

  .header.minimal.refresh-zone:hover {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.06));
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex: 1;
  }

  .bus-emblem {
    width: 34px;
    height: 34px;
    border-radius: 9px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .header.marquesina .bus-emblem {
    background: rgba(255, 255, 255, 0.2);
    color: #ffffff;
  }

  .header.minimal .bus-emblem {
    background: var(--titsa-green-tint);
    color: var(--titsa-green);
  }

  .bus-emblem ha-icon {
    --mdc-icon-size: 20px;
  }

  .title-group {
    min-width: 0;
    flex: 1;
  }

  .stop-title {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.01em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .stop-meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 2px;
    font-size: 0.76rem;
    opacity: 0.88;
  }

  .header.minimal .stop-meta {
    color: var(--secondary-text-color);
    opacity: 1;
  }

  .stop-code-chip {
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 6px;
    font-size: 0.72rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.02em;
  }

  .header.marquesina .stop-code-chip {
    background: rgba(0, 0, 0, 0.2);
    color: #ffffff;
  }

  .header.minimal .stop-code-chip {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.14));
    color: var(--primary-text-color);
  }

  .refresh-btn {
    appearance: none;
    border: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition:
      background-color 150ms ease,
      transform 150ms ease;
    padding: 0;
  }

  .header.marquesina .refresh-btn {
    background: rgba(255, 255, 255, 0.18);
    color: #ffffff;
  }

  .header.marquesina .refresh-btn:hover {
    background: rgba(255, 255, 255, 0.3);
  }

  .header.minimal .refresh-btn {
    background: transparent;
    color: var(--secondary-text-color);
  }

  .header.minimal .refresh-btn:hover {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.14));
    color: var(--primary-text-color);
  }

  .refresh-btn:active {
    transform: scale(0.94);
  }

  .refresh-btn:focus-visible {
    outline: 2px solid var(--titsa-green);
    outline-offset: 2px;
  }

  .header.marquesina .refresh-btn:focus-visible {
    outline-color: #ffffff;
  }

  .refresh-btn:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .refresh-btn ha-icon {
    --mdc-icon-size: 20px;
  }

  .refresh-btn.spinning ha-icon {
    animation: titsa-spin 0.8s linear infinite;
  }

  @keyframes titsa-spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  /* ── Feedback banner (cooldown / error toast) ── */
  .notice {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    font-size: 0.8rem;
    background: rgba(245, 158, 11, 0.14);
    color: var(--primary-text-color);
    border-bottom: 1px solid var(--divider-color, rgba(127, 127, 127, 0.15));
  }

  .notice ha-icon {
    --mdc-icon-size: 16px;
    color: #d97706;
    flex-shrink: 0;
  }

  /* ── Arrivals list ── */
  .arrivals {
    list-style: none;
    margin: 0;
    padding: 6px 0;
  }

  .arrivals.compact {
    padding: 2px 0;
  }

  .arrival-row {
    display: block;
  }

  .arrival-row + .arrival-row {
    border-top: 1px solid var(--divider-color, rgba(127, 127, 127, 0.14));
  }

  .arrival-link,
  .arrival-row.static {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 16px;
    transition: background-color 120ms ease;
  }

  .arrival-link,
  .arrival-link:visited {
    width: 100%;
    box-sizing: border-box;
    text-decoration: none;
    color: inherit;
    cursor: pointer;
    padding-right: 10px;
  }

  .arrivals.compact .arrival-link,
  .arrivals.compact .arrival-row.static {
    padding: 6px 14px;
    gap: 10px;
  }

  .arrivals.compact .arrival-link {
    padding-right: 8px;
  }

  .arrival-link:hover {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.08));
  }

  .arrival-link:active {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.14));
  }

  .arrival-link:focus-visible {
    outline: 2px solid var(--titsa-green);
    outline-offset: -2px;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.08));
  }

  .row-chevron {
    --mdc-icon-size: 18px;
    width: 18px;
    height: 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--secondary-text-color);
    opacity: 0.45;
    flex-shrink: 0;
    margin-left: -4px;
    transition:
      opacity 120ms ease,
      transform 120ms ease,
      color 120ms ease;
  }

  .arrivals.compact .row-chevron {
    --mdc-icon-size: 16px;
    width: 16px;
    height: 16px;
  }

  .arrival-link:hover .row-chevron,
  .arrival-link:focus-visible .row-chevron {
    opacity: 0.9;
    color: var(--titsa-urgent-fg);
    transform: translateX(2px);
  }

  .line-pill {
    min-width: 44px;
    height: 28px;
    padding: 0 8px;
    border-radius: 7px;
    background: var(--titsa-green);
    color: #ffffff;
    font-size: 0.88rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.01em;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
  }

  .arrivals.compact .line-pill {
    min-width: 40px;
    height: 24px;
    font-size: 0.8rem;
  }

  .line-pill.night {
    background: var(--titsa-night);
  }

  .dest-col {
    min-width: 0;
    flex: 1;
  }

  .destination {
    font-size: 0.92rem;
    font-weight: 500;
    color: var(--primary-text-color);
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .arrivals.compact .destination {
    font-size: 0.86rem;
  }

  .route-sub {
    font-size: 0.74rem;
    color: var(--secondary-text-color);
    line-height: 1.25;
    margin-top: 1px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .eta-col {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 0;
    text-align: right;
  }

  .eta-badge {
    font-size: 0.94rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
    line-height: 1.2;
  }

  .eta-badge.now {
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--titsa-green);
    color: #ffffff;
    font-size: 0.8rem;
    letter-spacing: 0.01em;
  }

  .eta-badge.imminent {
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--titsa-urgent-bg);
    color: var(--titsa-urgent-fg);
    font-size: 0.86rem;
  }

  .eta-clock {
    font-size: 0.72rem;
    font-variant-numeric: tabular-nums;
    color: var(--secondary-text-color);
    margin-top: 2px;
  }

  /* ── Empty / Paused / Unavailable state ── */
  .state-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 22px 18px;
    gap: 6px;
  }

  .state-box[role="button"]:focus-visible {
    outline: 2px solid var(--titsa-green);
    outline-offset: -2px;
  }

  .state-box > ha-icon {
    --mdc-icon-size: 28px;
    color: var(--secondary-text-color);
    opacity: 0.75;
    margin-bottom: 2px;
  }

  .state-box.paused > ha-icon {
    color: var(--titsa-green);
    opacity: 0.9;
  }

  .state-title {
    font-size: 0.94rem;
    font-weight: 600;
    color: var(--primary-text-color);
  }

  .state-subtitle {
    font-size: 0.8rem;
    color: var(--secondary-text-color);
    max-width: 300px;
    line-height: 1.35;
  }

  .cta-btn {
    margin-top: 8px;
    appearance: none;
    border: none;
    background: var(--titsa-green);
    color: #ffffff;
    font-size: 0.82rem;
    font-weight: 600;
    padding: 7px 14px;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    cursor: pointer;
    transition:
      background-color 150ms ease,
      transform 120ms ease;
  }

  .cta-btn:hover {
    background: var(--titsa-green-dark);
  }

  .cta-btn:active {
    transform: scale(0.97);
  }

  .cta-btn:focus-visible {
    outline: 2px solid var(--titsa-green-dark);
    outline-offset: 2px;
  }

  .cta-btn ha-icon {
    --mdc-icon-size: 16px;
    color: #ffffff;
    margin: 0;
    opacity: 1;
  }

  /* ── Footer ── */
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 16px 9px;
    border-top: 1px solid var(--divider-color, rgba(127, 127, 127, 0.14));
    font-size: 0.75rem;
    color: var(--secondary-text-color);
    transition: background-color 120ms ease;
  }

  .footer.refresh-zone {
    cursor: pointer;
  }

  .footer.refresh-zone:hover {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.06));
  }

  .footer-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .manual-tag {
    padding: 1px 6px;
    border-radius: 5px;
    background: var(--titsa-green-tint);
    color: var(--titsa-urgent-fg);
    font-weight: 600;
    font-size: 0.69rem;
  }

  .expand-btn {
    appearance: none;
    border: none;
    background: transparent;
    color: var(--titsa-urgent-fg);
    font-size: 0.76rem;
    font-weight: 600;
    cursor: pointer;
    padding: 2px 6px;
    border-radius: 6px;
  }

  .expand-btn:hover {
    background: var(--titsa-green-tint);
  }

  .expand-btn:focus-visible {
    outline: 2px solid var(--titsa-green);
    outline-offset: 2px;
  }

  /* ── Single-stop compact paused mode ── */
  .header.minimal.compact-paused {
    border-bottom: none;
    padding: 12px 16px;
  }

  .paused-hint {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* ── Multi-stop Smart Accordion ── */
  .multi-summary {
    margin-top: 2px;
    font-size: 0.76rem;
    opacity: 0.9;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .header.minimal .multi-summary {
    color: var(--secondary-text-color);
    opacity: 1;
  }

  .stops-list {
    display: flex;
    flex-direction: column;
  }

  .stop-section + .stop-section {
    border-top: 1px solid var(--divider-color, rgba(127, 127, 127, 0.16));
  }

  .stop-row-header {
    display: flex;
    align-items: flex-start;
    gap: 4px;
    padding-right: 10px;
    transition: background-color 120ms ease;
  }

  .stop-section.expanded .stop-row-header {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.04));
  }

  .stop-row-header:hover {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.08));
  }

  .stop-toggle {
    appearance: none;
    border: none;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 11px 4px 11px 14px;
    cursor: pointer;
  }

  .stops-list.compact .stop-toggle {
    padding: 8px 4px 8px 12px;
    gap: 4px;
  }

  .stop-toggle:disabled {
    cursor: default;
  }

  .stop-toggle:focus-visible {
    outline: 2px solid var(--titsa-green);
    outline-offset: -2px;
  }

  .stop-toggle-main {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
    width: 100%;
    min-height: 22px;
  }

  .stop-status-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--divider-color, rgba(127, 127, 127, 0.35));
    transition:
      background-color 160ms ease,
      box-shadow 160ms ease;
  }

  .stop-status-dot.live {
    background: var(--titsa-green);
    box-shadow: 0 0 0 3px var(--titsa-green-tint);
  }

  .stop-status-dot.warning {
    background: #d97706;
  }

  .stop-row-heading {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    flex: 1;
  }

  .stop-row-title {
    font-size: 0.93rem;
    font-weight: 600;
    color: var(--primary-text-color);
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  .stops-list.compact .stop-row-title {
    font-size: 0.88rem;
  }

  .stop-row-code {
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 6px;
    font-size: 0.71rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: 0.01em;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.14));
    color: var(--secondary-text-color);
    flex-shrink: 0;
  }

  .stop-status-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--secondary-text-color);
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.12));
    flex-shrink: 0;
    white-space: nowrap;
  }

  .stop-status-chip.action {
    background: var(--titsa-green-tint);
    color: var(--titsa-urgent-fg);
  }

  .stop-status-chip.warning {
    background: rgba(245, 158, 11, 0.15);
    color: #b45309;
  }

  ha-card.dark .stop-status-chip.warning {
    color: #fbbf24;
  }

  @media (prefers-color-scheme: dark) {
    ha-card:not(.light) .stop-status-chip.warning {
      color: #fbbf24;
    }
  }

  .stop-status-chip ha-icon {
    --mdc-icon-size: 13px;
  }

  .stop-chevron {
    --mdc-icon-size: 18px;
    width: 18px;
    height: 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--secondary-text-color);
    opacity: 0.65;
    flex-shrink: 0;
    transition:
      transform 160ms ease,
      opacity 120ms ease;
  }

  .stop-chevron.open {
    transform: rotate(180deg);
    opacity: 0.95;
  }

  .stop-refresh-btn {
    appearance: none;
    border: none;
    width: 32px;
    height: 32px;
    margin-top: 6px;
    border-radius: 50%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--secondary-text-color);
    cursor: pointer;
    flex-shrink: 0;
    padding: 0;
    transition:
      background-color 150ms ease,
      color 150ms ease,
      transform 150ms ease;
  }

  .stops-list.compact .stop-refresh-btn {
    margin-top: 3px;
  }

  .stop-refresh-btn:hover {
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.16));
    color: var(--primary-text-color);
  }

  .stop-refresh-btn:active {
    transform: scale(0.92);
  }

  .stop-refresh-btn:focus-visible {
    outline: 2px solid var(--titsa-green);
    outline-offset: 2px;
  }

  .stop-refresh-btn:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .stop-refresh-btn ha-icon {
    --mdc-icon-size: 18px;
  }

  .stop-refresh-btn.spinning ha-icon {
    animation: titsa-spin 0.8s linear infinite;
  }

  /* ── Compact peek pills strip (folded stop with live/valid arrivals) ── */
  .peek-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 5px;
    padding-left: 17px;
  }

  .peek-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px 2px 3px;
    border-radius: 7px;
    background: var(--secondary-background-color, rgba(127, 127, 127, 0.1));
    font-size: 0.71rem;
    line-height: 1.2;
    white-space: nowrap;
  }

  .peek-line {
    min-width: 22px;
    padding: 1px 4px;
    border-radius: 5px;
    background: var(--titsa-green);
    color: #ffffff;
    font-weight: 700;
    font-size: 0.7rem;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .peek-line.night {
    background: var(--titsa-night);
  }

  .peek-eta {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color);
  }

  .peek-eta.now,
  .peek-eta.imminent {
    color: var(--titsa-urgent-fg);
  }

  .peek-more {
    display: inline-flex;
    align-items: center;
    padding: 2px 6px;
    border-radius: 7px;
    background: var(--titsa-green-tint);
    color: var(--titsa-urgent-fg);
    font-size: 0.7rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .peek-empty {
    font-size: 0.76rem;
    color: var(--secondary-text-color);
  }

  /* ── Expanded stop panel inside multi-stop card ── */
  .stop-panel {
    border-top: 1px solid var(--divider-color, rgba(127, 127, 127, 0.12));
  }

  .state-box.stop-empty {
    flex-direction: row;
    justify-content: flex-start;
    text-align: left;
    padding: 12px 16px;
    gap: 10px;
  }

  .state-box.stop-empty > ha-icon {
    --mdc-icon-size: 20px;
    margin-bottom: 0;
  }

  .state-box.stop-empty .state-title {
    font-size: 0.84rem;
    font-weight: 500;
    color: var(--secondary-text-color);
  }
`;
var At = Object.defineProperty, kt = Object.getOwnPropertyDescriptor, x = (t, e, s, i) => {
  for (var o = i > 1 ? void 0 : i ? kt(e, s) : e, n = t.length - 1, a; n >= 0; n--)
    (a = t[n]) && (o = (i ? a(e, s, o) : a(o)) || o);
  return i && o && At(e, s, o), o;
};
const Me = {
  style: "marquesina",
  max_arrivals: 5,
  compact: !1,
  show_arrival_time: !1,
  show_route_name: !1,
  show_footer: !0,
  tap_to_refresh: !0,
  open_line_url: !0,
  accordion: !1,
  auto_expand_active: !0,
  collapse_when_paused: !1
}, Et = 4;
let v = class extends O {
  constructor() {
    super(...arguments), this._nowMs = Date.now(), this._refreshing = !1, this._expanded = !1, this._notice = null, this._stopExpanded = {}, this._stopListExpanded = {}, this._stopRefreshing = {}, this._stopNotice = {}, this._stopPrevLive = /* @__PURE__ */ new Map(), this._stopPendingOpen = /* @__PURE__ */ new Set(), this._stopNoticeTimers = /* @__PURE__ */ new Map(), this._stopRefreshTimers = /* @__PURE__ */ new Map(), this._handleVisibilityChange = () => {
      typeof document < "u" && !document.hidden && (this._nowMs = Date.now());
    };
  }
  static getConfigElement() {
    return document.createElement("ha-titsa-card-editor");
  }
  static getStubConfig(t) {
    return {
      type: "custom:ha-titsa-card",
      entity: bt(t),
      style: "marquesina",
      max_arrivals: 5,
      show_footer: !0,
      tap_to_refresh: !0,
      open_line_url: !0
    };
  }
  setConfig(t) {
    if (!t)
      throw new Error("Invalid configuration for ha-titsa-card");
    const e = typeof t.max_arrivals == "number" && t.max_arrivals >= 1 ? Math.min(12, Math.floor(t.max_arrivals)) : Me.max_arrivals, s = $(this._config).map((a) => a.entity), i = {
      ...Me,
      ...t,
      max_arrivals: e,
      style: t.style === "minimal" ? "minimal" : "marquesina",
      open_line_url: t.open_line_url !== !1,
      accordion: !!t.accordion,
      auto_expand_active: t.auto_expand_active !== !1,
      collapse_when_paused: !!t.collapse_when_paused
    }, o = $(i).map((a) => a.entity), n = new Set(o);
    for (const a of s)
      n.has(a) || (this._stopPrevLive.delete(a), this._stopPendingOpen.delete(a), delete this._stopExpanded[a], delete this._stopListExpanded[a], delete this._stopRefreshing[a], delete this._stopNotice[a]);
    this._config = i;
  }
  connectedCallback() {
    super.connectedCallback(), this._nowMs = Date.now(), this._tickTimer = window.setInterval(() => {
      this._nowMs = Date.now();
    }, 15e3), typeof document < "u" && document.addEventListener("visibilitychange", this._handleVisibilityChange);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._tickTimer !== void 0 && (window.clearInterval(this._tickTimer), this._tickTimer = void 0), this._noticeTimer !== void 0 && (window.clearTimeout(this._noticeTimer), this._noticeTimer = void 0), this._refreshTimer !== void 0 && (window.clearTimeout(this._refreshTimer), this._refreshTimer = void 0);
    for (const t of this._stopNoticeTimers.values())
      window.clearTimeout(t);
    this._stopNoticeTimers.clear();
    for (const t of this._stopRefreshTimers.values())
      window.clearTimeout(t);
    this._stopRefreshTimers.clear(), typeof document < "u" && document.removeEventListener("visibilitychange", this._handleVisibilityChange);
  }
  willUpdate(t) {
    super.willUpdate(t), (t.has("hass") || t.has("_config") || t.has("_nowMs")) && this._syncMultiStopStates();
  }
  getCardSize() {
    if (!this._config) return 3;
    const t = $(this._config);
    if (t.length > 1) {
      const s = N(this.hass);
      let o = this._shouldShowMultiHeader() ? 0.9 : 0.2;
      for (const n of t) {
        const a = this._computeStopState(n, s, !0);
        if (!!this._stopExpanded[a.key] && a.isLiveActive) {
          const r = !!this._stopListExpanded[a.key] ? a.arrivals.length : Math.min(a.arrivals.length, a.maxVisible);
          o += 1.4 + Math.max(1, r) * 0.65;
        } else a.isLiveActive ? o += 1.25 : o += 0.85;
      }
      return Math.max(2, Math.min(12, Math.ceil(o)));
    }
    const e = t[0];
    if (e) {
      const s = this._computeStopState(e, N(this.hass), !1);
      if (this._config.collapse_when_paused && s.showPausedState)
        return 1;
      const i = this._expanded ? s.arrivals.length : Math.min(s.arrivals.length, s.maxVisible), o = this._config.compact ? 2 : 3;
      return Math.max(o, Math.min(8, Math.ceil(1.6 + i * 0.7)));
    }
    return this._config.compact ? 2 : 3;
  }
  getGridOptions() {
    return {
      columns: 12,
      min_columns: 6,
      rows: "auto",
      min_rows: 2
    };
  }
  _shouldShowMultiHeader() {
    return this._config ? (this._config.style ?? "marquesina") === "marquesina" ? !0 : !!this._config.title?.trim() : !1;
  }
  _getFilteredArrivalsForStop(t) {
    const e = this.hass ? this.hass.states[t.entity] : void 0, s = mt(e).filter(
      (n) => !gt(n, this._nowMs)
    ), i = t.lines && t.lines.length > 0 ? t.lines : this._config?.lines;
    if (!i || i.length === 0)
      return s;
    const o = new Set(
      i.map((n) => y(String(n))).filter(Boolean)
    );
    return o.size === 0 ? s : s.filter((n) => o.has(y(String(n.line))));
  }
  _computeStopState(t, e, s) {
    const i = this.hass ? this.hass.states[t.entity] : void 0, o = i?.attributes ?? {}, n = o.stop_id ? String(o.stop_id) : "", a = t.title?.trim() || (s ? "" : this._config?.title?.trim()) || o.stop_name || o.friendly_name || (n ? `${p(this.hass, "stop_prefix")} ${n}` : t.entity || "TITSA"), d = Z(
      this.hass,
      t.entity,
      t.refresh_entity ?? (s ? void 0 : this._config?.refresh_entity)
    ), l = i?.state === "unavailable", r = !!o.polling_paused, _ = !!o.manual_snapshot, u = r && vt(o.last_estimation, this._nowMs), m = _ && !u, c = this._getFilteredArrivalsForStop(t), g = r && (u || !_ && c.length === 0), b = !!i && !l && !g, A = t.max_arrivals ?? this._config?.max_arrivals ?? 5, M = Te(o.last_estimation, e);
    return {
      config: t,
      key: t.entity,
      entityObj: i,
      attrs: o,
      stopId: n,
      title: a,
      refreshButton: d,
      isUnavailable: l,
      isPaused: r,
      effectiveManualSnapshot: m,
      showPausedState: g,
      isLiveActive: b,
      arrivals: c,
      maxVisible: A,
      lastUpdateClock: M
    };
  }
  /**
   * Keep multi-stop expansion state in sync with live/paused/expired transitions:
   * - Folded by default when paused/expired.
   * - Auto-expands on paused -> live transition (manual query or active polling if auto_expand_active).
   * - Auto-collapses automatically when manual snapshot expires (TTL) or polling pauses.
   * - Preserves user manual fold/unfold choices across steady-state live polls.
   */
  _syncMultiStopStates() {
    if (!this._config) return;
    const t = $(this._config);
    if (t.length <= 1) return;
    const e = N(this.hass), s = this._config.auto_expand_active !== !1, i = !!this._config.accordion, o = { ...this._stopExpanded };
    let n = !1, a = null, d = Object.values(o).some(Boolean);
    for (const l of t) {
      const r = this._computeStopState(l, e, !0), _ = this._stopPrevLive.get(r.key);
      if (_ === void 0) {
        if (r.isLiveActive) {
          const m = (r.effectiveManualSnapshot || s) && (!i || !d);
          o[r.key] = m, m && (d = !0);
        } else
          o[r.key] = !1;
        n = !0;
      } else if (!_ && r.isLiveActive) {
        const u = this._stopPendingOpen.has(r.key);
        this._stopPendingOpen.delete(r.key), (u || r.effectiveManualSnapshot || s) && (o[r.key] = !0, a = r.key, n = !0);
      } else _ && !r.isLiveActive ? (this._stopPendingOpen.delete(r.key), o[r.key] && (o[r.key] = !1, n = !0), this._stopListExpanded[r.key] && (this._stopListExpanded = { ...this._stopListExpanded, [r.key]: !1 })) : !r.isLiveActive && o[r.key] && (o[r.key] = !1, n = !0);
      this._stopPrevLive.set(r.key, r.isLiveActive);
    }
    if (i && a)
      for (const l of t)
        l.entity !== a && o[l.entity] && (o[l.entity] = !1, n = !0);
    n && (this._stopExpanded = o);
  }
  _showNotice(t) {
    this._notice = t, this._noticeTimer !== void 0 && window.clearTimeout(this._noticeTimer), this._noticeTimer = window.setTimeout(() => {
      this._notice = null, this._noticeTimer = void 0;
    }, 4e3);
  }
  _showStopNotice(t, e) {
    this._stopNotice = { ...this._stopNotice, [t]: e };
    const s = this._stopNoticeTimers.get(t);
    s !== void 0 && window.clearTimeout(s);
    const i = window.setTimeout(() => {
      this._stopNotice = { ...this._stopNotice, [t]: null }, this._stopNoticeTimers.delete(t);
    }, 4e3);
    this._stopNoticeTimers.set(t, i);
  }
  async _triggerRefresh(t) {
    if (t?.stopPropagation(), !this.hass || !this._config || this._refreshing) return;
    const e = $(this._config)[0], s = Z(
      this.hass,
      e?.entity ?? this._config.entity,
      e?.refresh_entity ?? this._config.refresh_entity
    );
    if (!s) {
      this._showNotice(p(this.hass, "no_refresh_button"));
      return;
    }
    this._refreshing = !0, this._notice = null;
    try {
      await this.hass.callService("button", "press", void 0, {
        entity_id: s
      }), this._nowMs = Date.now();
    } catch (i) {
      this._showNotice(Ae(this.hass, i));
    } finally {
      this._refreshTimer !== void 0 && window.clearTimeout(this._refreshTimer), this._refreshTimer = window.setTimeout(() => {
        this._refreshing = !1, this._refreshTimer = void 0;
      }, 450);
    }
  }
  async _triggerStopRefresh(t, e, s) {
    s?.stopPropagation();
    const i = t.key;
    if (!(!this.hass || !this._config || this._stopRefreshing[i])) {
      if (!t.refreshButton) {
        this._showStopNotice(i, p(this.hass, "no_refresh_button"));
        return;
      }
      e && this._stopPendingOpen.add(i), this._stopRefreshing = { ...this._stopRefreshing, [i]: !0 }, this._stopNotice = { ...this._stopNotice, [i]: null };
      try {
        await this.hass.callService("button", "press", void 0, {
          entity_id: t.refreshButton
        }), this._nowMs = Date.now();
      } catch (o) {
        this._stopPendingOpen.delete(i), this._showStopNotice(i, Ae(this.hass, o));
      } finally {
        const o = this._stopRefreshTimers.get(i);
        o !== void 0 && window.clearTimeout(o);
        const n = window.setTimeout(() => {
          this._stopRefreshing = { ...this._stopRefreshing, [i]: !1 }, this._stopRefreshTimers.delete(i);
        }, 450);
        this._stopRefreshTimers.set(i, n);
      }
    }
  }
  _handleStopToggleClick(t) {
    if (!this._config) return;
    const e = t.key;
    if (!t.isLiveActive) {
      this._config.tap_to_refresh && t.refreshButton && this._triggerStopRefresh(t, !0);
      return;
    }
    if (!!this._stopExpanded[e]) {
      this._stopExpanded = { ...this._stopExpanded, [e]: !1 };
      return;
    }
    if (this._config.accordion) {
      const i = {};
      for (const o of $(this._config))
        i[o.entity] = o.entity === e;
      this._stopExpanded = i;
    } else
      this._stopExpanded = { ...this._stopExpanded, [e]: !0 };
  }
  _handleStopFooterClick(t, e) {
    this._config?.tap_to_refresh && (this._isInteractiveChildTarget(e) || (e.stopPropagation(), t.refreshButton && this._triggerStopRefresh(t, !1, e)));
  }
  _toggleStopListExpanded(t, e) {
    e.stopPropagation(), this._stopListExpanded = {
      ...this._stopListExpanded,
      [t]: !this._stopListExpanded[t]
    };
  }
  _isInteractiveChildTarget(t) {
    const e = t.currentTarget, s = 'a, button, input, select, textarea, [role="button"]', i = typeof t.composedPath == "function" ? t.composedPath() : [];
    if (i.length > 0) {
      for (const a of i) {
        if (a === e) return !1;
        if (a instanceof Element && a.matches(s))
          return !0;
      }
      return !1;
    }
    const o = t.target;
    if (!(o instanceof Element) || o === e) return !1;
    const n = o.closest(s);
    return !!(n && n !== e);
  }
  _handleRefreshZoneClick(t) {
    if (!this._config?.tap_to_refresh || this._isInteractiveChildTarget(t)) return;
    t.stopPropagation();
    const e = $(this._config)[0];
    Z(
      this.hass,
      e?.entity ?? this._config.entity,
      e?.refresh_entity ?? this._config.refresh_entity
    ) && this._triggerRefresh(t);
  }
  _handleRefreshZoneKeyDown(t) {
    if (this._config?.tap_to_refresh && !this._isInteractiveChildTarget(t) && (t.key === "Enter" || t.key === " ")) {
      t.preventDefault(), t.stopPropagation();
      const e = $(this._config)[0];
      Z(
        this.hass,
        e?.entity ?? this._config.entity,
        e?.refresh_entity ?? this._config.refresh_entity
      ) && this._triggerRefresh();
    }
  }
  _toggleExpanded(t) {
    t.stopPropagation(), this._expanded = !this._expanded;
  }
  _renderArrivalRow(t, e, s) {
    const i = Ee(t, this._nowMs), o = y(String(t.line)), n = Ce(o), a = ke(t.destination || ""), d = this._config?.show_route_name && t.line_name ? ke(t.line_name) : "", l = this._config?.show_arrival_time ? Te(t.estimated_arrival, e) : "";
    let r = "eta-badge", _ = `${t.is_approximate ? ">" : ""}${i} ${p(this.hass, "min_short")}`;
    i <= 0 ? (r = "eta-badge now", _ = p(this.hass, "now")) : i <= 5 && (r = "eta-badge imminent");
    const u = f`
      <span class="line-pill ${n ? "night" : ""}">${o}</span>
      <div class="dest-col">
        <div class="destination" title=${a || h}>${a}</div>
        ${d ? f`<div class="route-sub" title=${d || h}>${d}</div>` : h}
      </div>
      <div class="eta-col">
        <span class=${r}>${_}</span>
        ${l ? f`<span class="eta-clock">${l}</span>` : h}
      </div>
    `;
    if (!s)
      return f`<li class="arrival-row static">${u}</li>`;
    const m = _t(t.line), c = a ? p(this.hass, "open_line_aria", {
      line: o,
      destination: a,
      eta: _
    }) : p(this.hass, "open_line_aria_no_dest", {
      line: o,
      eta: _
    }), g = p(this.hass, "open_line_tooltip", { line: o });
    return f`
      <li class="arrival-row">
        <a
          class="arrival-link"
          href=${m}
          target="_blank"
          rel="noopener noreferrer"
          aria-label=${c}
          title=${g}
        >
          ${u}
          <ha-icon class="row-chevron" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
        </a>
      </li>
    `;
  }
  _renderPeekStrip(t) {
    if (t.length === 0)
      return f`
        <div class="peek-strip">
          <span class="peek-empty">${p(this.hass, "empty_title")}</span>
        </div>
      `;
    const e = t.slice(0, Et), s = Math.max(0, t.length - e.length);
    return f`
      <div class="peek-strip">
        ${e.map((i) => {
      const o = Ee(i, this._nowMs), n = y(String(i.line)), a = Ce(n);
      let d = "", l = `${i.is_approximate ? ">" : ""}${o} ${p(this.hass, "min_short")}`;
      return o <= 0 ? (d = "now", l = p(this.hass, "now")) : o <= 5 && (d = "imminent"), f`
            <span class="peek-chip">
              <span class="peek-line ${a ? "night" : ""}">${n}</span>
              <span class="peek-eta ${d}">${l}</span>
            </span>
          `;
    })}
        ${s > 0 ? f`<span class="peek-more">+${s}</span>` : h}
      </div>
    `;
  }
  _renderMultiStopCard(t, e, s) {
    if (!this._config) return h;
    const i = this._config.style ?? "marquesina", o = this._config.open_line_url !== !1, n = !!this._config.tap_to_refresh, a = !!this._config.compact, d = this._shouldShowMultiHeader(), l = t.map((c) => this._computeStopState(c, e, !0)), r = l.filter((c) => c.isLiveActive).length, _ = l.length - r;
    let u;
    r === l.length ? u = p(this.hass, "multi_summary_active", { count: l.length }) : r === 0 ? u = p(this.hass, "multi_summary_paused", { count: l.length }) : u = p(
      this.hass,
      r === 1 ? "multi_summary_mixed" : "multi_summary_mixed_plural",
      { active: r, paused: _ }
    );
    const m = this._config.title?.trim() || p(this.hass, "multi_default_title");
    return f`
      <ha-card class=${s}>
        ${d ? f`
              <div class="header ${i}">
                <div class="header-left">
                  <div class="bus-emblem">
                    <ha-icon icon="mdi:bus"></ha-icon>
                  </div>
                  <div class="title-group">
                    <h2 class="stop-title" title=${m}>${m}</h2>
                    <div class="multi-summary">${u}</div>
                  </div>
                </div>
              </div>
            ` : h}

        <div class="stops-list ${a ? "compact" : ""}">
          ${l.map((c, g) => {
      const b = !!this._stopExpanded[c.key] && c.isLiveActive, A = !!this._stopRefreshing[c.key], M = this._stopNotice[c.key], de = !!this._stopListExpanded[c.key], Be = de ? c.arrivals : c.arrivals.slice(0, c.maxVisible), Q = c.isLiveActive ? Math.max(0, c.arrivals.length - c.maxVisible) : 0, F = !!(n && c.refreshButton), He = c.isLiveActive || F, pe = `titsa-stop-panel-${g}`;
      let Y = "";
      c.isLiveActive ? Y = "live" : (!c.entityObj || c.isUnavailable) && (Y = "warning");
      let L = h;
      A ? L = f`
                <span class="stop-status-chip">${p(this.hass, "stop_checking")}</span>
              ` : c.entityObj ? c.isUnavailable ? L = f`
                <span class="stop-status-chip warning">
                  ${p(this.hass, "stop_unavailable_short")}
                </span>
              ` : c.isLiveActive || (L = F ? f`
                    <span class="stop-status-chip action">
                      <ha-icon icon="mdi:pause-circle-outline" aria-hidden="true"></ha-icon>
                      <span>${p(this.hass, "stop_tap_to_check")}</span>
                    </span>
                  ` : f`
                    <span class="stop-status-chip">
                      <ha-icon icon="mdi:pause-circle-outline" aria-hidden="true"></ha-icon>
                      <span>${p(this.hass, "stop_paused_short")}</span>
                    </span>
                  `) : L = f`
                <span class="stop-status-chip warning">
                  ${p(this.hass, "stop_missing_short")}
                </span>
              `;
      let U;
      c.isLiveActive ? b ? U = p(this.hass, "stop_toggle_aria_expanded", { stop: c.title }) : c.arrivals.length > 0 ? U = p(this.hass, "stop_toggle_aria_collapsed", {
        stop: c.title,
        count: c.arrivals.length
      }) : U = p(this.hass, "stop_toggle_aria_collapsed_empty", {
        stop: c.title
      }) : U = p(this.hass, "stop_toggle_aria_paused", { stop: c.title });
      const je = this._config?.show_footer !== !1 && c.isLiveActive && (!!c.lastUpdateClock || Q > 0 || c.effectiveManualSnapshot);
      return f`
              <section class="stop-section ${b ? "expanded" : ""}">
                <div class="stop-row-header">
                  <button
                    type="button"
                    class="stop-toggle"
                    aria-expanded=${b ? "true" : "false"}
                    aria-controls=${b ? pe : h}
                    aria-label=${U}
                    ?disabled=${!He}
                    @click=${() => this._handleStopToggleClick(c)}
                  >
                    <div class="stop-toggle-main">
                      <span class="stop-status-dot ${Y}" aria-hidden="true"></span>
                      <div class="stop-row-heading">
                        <span class="stop-row-title" title=${c.title}>${c.title}</span>
                        ${c.stopId ? f`<span class="stop-row-code">#${c.stopId}</span>` : h}
                      </div>
                      ${L}
                      <ha-icon
                        class="stop-chevron ${b ? "open" : ""}"
                        icon="mdi:chevron-down"
                        aria-hidden="true"
                      ></ha-icon>
                    </div>
                    ${!b && c.isLiveActive ? this._renderPeekStrip(c.arrivals) : h}
                  </button>

                  ${c.refreshButton ? f`
                        <button
                          type="button"
                          class="stop-refresh-btn ${A ? "spinning" : ""}"
                          aria-label=${p(this.hass, "refresh_stop", { stop: c.title })}
                          title=${p(this.hass, "refresh_stop", { stop: c.title })}
                          ?disabled=${A}
                          @click=${(k) => void this._triggerStopRefresh(c, !c.isLiveActive, k)}
                        >
                          <ha-icon icon="mdi:refresh"></ha-icon>
                        </button>
                      ` : h}
                </div>

                ${M ? f`
                      <div class="notice" role="status">
                        <ha-icon icon="mdi:clock-alert-outline"></ha-icon>
                        <span>${M}</span>
                      </div>
                    ` : h}

                ${b ? f`
                      <div id=${pe} class="stop-panel">
                        ${c.arrivals.length > 0 ? f`
                              <ul class="arrivals ${a ? "compact" : ""}">
                                ${Be.map(
        (k) => this._renderArrivalRow(k, e, o)
      )}
                              </ul>
                            ` : f`
                              <div class="state-box stop-empty">
                                <ha-icon icon="mdi:bus-clock"></ha-icon>
                                <div class="state-title">${p(this.hass, "empty_title")}</div>
                              </div>
                            `}

                        ${je ? f`
                              <div
                                class="footer ${F ? "refresh-zone" : ""}"
                                @click=${F ? (k) => this._handleStopFooterClick(c, k) : h}
                              >
                                <div class="footer-left">
                                  ${c.lastUpdateClock ? f`<span
                                        >${p(this.hass, "updated_at")}
                                        ${c.lastUpdateClock}</span
                                      >` : h}
                                  ${c.effectiveManualSnapshot ? f`<span class="manual-tag"
                                        >${p(this.hass, "manual_badge")}</span
                                      >` : h}
                                </div>
                                ${Q > 0 ? f`
                                      <button
                                        type="button"
                                        class="expand-btn"
                                        @click=${(k) => this._toggleStopListExpanded(c.key, k)}
                                      >
                                        ${de ? p(this.hass, "show_less") : p(this.hass, "show_more", {
        count: Q
      })}
                                      </button>
                                    ` : h}
                              </div>
                            ` : h}
                      </div>
                    ` : h}
              </section>
            `;
    })}
        </div>
      </ha-card>
    `;
  }
  render() {
    if (!this._config) return h;
    Ie(this.hass);
    const t = N(this.hass), e = this.hass?.themes?.darkMode === !0 ? "dark" : this.hass?.themes?.darkMode === !1 ? "light" : "", s = $(this._config);
    if (s.length > 1)
      return this._renderMultiStopCard(s, t, e);
    const i = s[0] ?? { entity: "" }, o = this._computeStopState(i, t, !1), n = this._config.style ?? "marquesina", a = !!(this._config.tap_to_refresh && o.refreshButton), d = this._config.open_line_url !== !1, l = !!o.entityObj && !o.isUnavailable && !o.showPausedState && o.arrivals.length > 0, r = a && !l, _ = a && l, u = !!(this._config.collapse_when_paused && o.showPausedState), m = this._expanded ? o.arrivals : o.arrivals.slice(0, o.maxVisible), c = !o.isUnavailable && !o.showPausedState ? Math.max(0, o.arrivals.length - o.maxVisible) : 0;
    let g;
    o.entityObj ? o.isUnavailable ? g = f`
        <div class="state-box">
          <ha-icon icon="mdi:cloud-off-outline"></ha-icon>
          <div class="state-title">${p(this.hass, "unavailable_title")}</div>
          <div class="state-subtitle">${p(this.hass, "unavailable_subtitle")}</div>
          ${o.refreshButton ? f`
                <button
                  type="button"
                  class="cta-btn"
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                  <span>${p(this.hass, "check_now")}</span>
                </button>
              ` : h}
        </div>
      ` : u ? g = h : o.showPausedState ? g = f`
        <div class="state-box paused">
          <ha-icon icon="mdi:pause-circle-outline"></ha-icon>
          <div class="state-title">${p(this.hass, "paused_title")}</div>
          <div class="state-subtitle">${p(this.hass, "paused_subtitle")}</div>
          ${o.refreshButton ? f`
                <button
                  type="button"
                  class="cta-btn"
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                  <span>${p(this.hass, "check_now")}</span>
                </button>
              ` : h}
        </div>
      ` : o.arrivals.length === 0 ? g = f`
        <div
          class="state-box"
          role=${r ? "button" : h}
          tabindex=${r ? "0" : h}
          aria-label=${r ? p(this.hass, "refresh") : h}
          @click=${r ? this._handleRefreshZoneClick : h}
          @keydown=${r ? this._handleRefreshZoneKeyDown : h}
        >
          <ha-icon icon="mdi:bus-clock"></ha-icon>
          <div class="state-title">${p(this.hass, "empty_title")}</div>
          <div class="state-subtitle">${p(this.hass, "empty_subtitle")}</div>
        </div>
      ` : g = f`
        <ul class="arrivals ${this._config.compact ? "compact" : ""}">
          ${m.map((M) => this._renderArrivalRow(M, t, d))}
        </ul>
      ` : g = f`
        <div
          class="state-box"
          role=${r ? "button" : h}
          tabindex=${r ? "0" : h}
          aria-label=${r ? p(this.hass, "refresh") : h}
          @click=${r ? this._handleRefreshZoneClick : h}
          @keydown=${r ? this._handleRefreshZoneKeyDown : h}
        >
          <ha-icon icon="mdi:bus-alert"></ha-icon>
          <div class="state-title">${p(this.hass, "entity_missing_title")}</div>
          <div class="state-subtitle">${p(this.hass, "entity_missing_subtitle")}</div>
        </div>
      `;
    const b = !u && this._config.show_footer !== !1 && !!o.entityObj && !o.isUnavailable && (!!o.lastUpdateClock || c > 0 || o.effectiveManualSnapshot), A = [r ? "card-interactive" : "", e].filter(Boolean).join(" ");
    return f`
      <ha-card
        class=${A}
        @click=${r ? this._handleRefreshZoneClick : h}
      >
        <div
          class="header ${n} ${a ? "refresh-zone" : ""} ${u ? "compact-paused" : ""}"
          @click=${_ ? this._handleRefreshZoneClick : h}
        >
          <div class="header-left">
            <div class="bus-emblem">
              <ha-icon icon="mdi:bus"></ha-icon>
            </div>
            <div class="title-group">
              <h2 class="stop-title" title=${o.title}>${o.title}</h2>
              ${o.stopId || u ? f`
                    <div class="stop-meta">
                      ${o.stopId ? f`<span class="stop-code-chip">#${o.stopId}</span>` : h}
                      ${u ? f`<span class="paused-hint"
                            >${a ? p(this.hass, "paused_compact_hint") : p(this.hass, "paused_title")}</span
                          >` : f`<span>TITSA</span>`}
                    </div>
                  ` : h}
            </div>
          </div>

          ${o.refreshButton ? f`
                <button
                  type="button"
                  class="refresh-btn ${this._refreshing ? "spinning" : ""}"
                  aria-label=${p(this.hass, "refresh")}
                  title=${p(this.hass, "refresh")}
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                </button>
              ` : h}
        </div>

        ${this._notice ? f`
              <div class="notice" role="status">
                <ha-icon icon="mdi:clock-alert-outline"></ha-icon>
                <span>${this._notice}</span>
              </div>
            ` : h}

        ${g}

        ${b ? f`
              <div
                class="footer ${a ? "refresh-zone" : ""}"
                @click=${_ ? this._handleRefreshZoneClick : h}
              >
                <div class="footer-left">
                  ${o.lastUpdateClock ? f`<span
                        >${p(this.hass, "updated_at")} ${o.lastUpdateClock}</span
                      >` : h}
                  ${o.effectiveManualSnapshot ? f`<span class="manual-tag">${p(this.hass, "manual_badge")}</span>` : h}
                </div>
                ${c > 0 ? f`
                      <button type="button" class="expand-btn" @click=${this._toggleExpanded}>
                        ${this._expanded ? p(this.hass, "show_less") : p(this.hass, "show_more", { count: c })}
                      </button>
                    ` : h}
              </div>
            ` : h}
      </ha-card>
    `;
  }
};
v.styles = St;
x([
  le({ attribute: !1 })
], v.prototype, "hass", 2);
x([
  w()
], v.prototype, "_config", 2);
x([
  w()
], v.prototype, "_nowMs", 2);
x([
  w()
], v.prototype, "_refreshing", 2);
x([
  w()
], v.prototype, "_expanded", 2);
x([
  w()
], v.prototype, "_notice", 2);
x([
  w()
], v.prototype, "_stopExpanded", 2);
x([
  w()
], v.prototype, "_stopListExpanded", 2);
x([
  w()
], v.prototype, "_stopRefreshing", 2);
x([
  w()
], v.prototype, "_stopNotice", 2);
v = x([
  Ue("ha-titsa-card")
], v);
const Tt = "20261128.0";
window.customCards = window.customCards || [];
window.customCards.some((t) => t.type === "ha-titsa-card") || window.customCards.push({
  type: "ha-titsa-card",
  name: p(void 0, "card_name"),
  description: p(void 0, "card_description"),
  preview: !0,
  documentationURL: "https://github.com/alejandrojara/ha-titsa-card"
});
console.info(
  `%c HA-TITSA-CARD %c v${Tt} `,
  "color: #ffffff; background: #75ad1c; font-weight: 700; padding: 2px 6px; border-radius: 4px 0 0 4px;",
  "color: #1f2933; background: #e8f5d6; font-weight: 600; padding: 2px 6px; border-radius: 0 4px 4px 0;"
);
export {
  Tt as CARD_VERSION,
  v as HaTitsaCard,
  q as HaTitsaCardEditor
};
