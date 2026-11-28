/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const K = globalThis, oe = K.ShadowRoot && (K.ShadyCSS === void 0 || K.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, ne = Symbol(), he = /* @__PURE__ */ new WeakMap();
let Ne = class {
  constructor(e, i, s) {
    if (this._$cssResult$ = !0, s !== ne) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = i;
  }
  get styleSheet() {
    let e = this.o;
    const i = this.t;
    if (oe && e === void 0) {
      const s = i !== void 0 && i.length === 1;
      s && (e = he.get(i)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && he.set(i, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const qe = (t) => new Ne(typeof t == "string" ? t : t + "", void 0, ne), Pe = (t, ...e) => {
  const i = t.length === 1 ? t[0] : e.reduce((s, o, n) => s + ((r) => {
    if (r._$cssResult$ === !0) return r.cssText;
    if (typeof r == "number") return r;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + r + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(o) + t[n + 1], t[0]);
  return new Ne(i, t, ne);
}, Fe = (t, e) => {
  if (oe) t.adoptedStyleSheets = e.map((i) => i instanceof CSSStyleSheet ? i : i.styleSheet);
  else for (const i of e) {
    const s = document.createElement("style"), o = K.litNonce;
    o !== void 0 && s.setAttribute("nonce", o), s.textContent = i.cssText, t.appendChild(s);
  }
}, ue = oe ? (t) => t : (t) => t instanceof CSSStyleSheet ? ((e) => {
  let i = "";
  for (const s of e.cssRules) i += s.cssText;
  return qe(i);
})(t) : t;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Ve, defineProperty: Ze, getOwnPropertyDescriptor: We, getOwnPropertyNames: Ke, getOwnPropertySymbols: Ge, getPrototypeOf: Xe } = Object, J = globalThis, fe = J.trustedTypes, Je = fe ? fe.emptyScript : "", Ye = J.reactiveElementPolyfillSupport, B = (t, e) => t, G = { toAttribute(t, e) {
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
  let i = t;
  switch (e) {
    case Boolean:
      i = t !== null;
      break;
    case Number:
      i = t === null ? null : Number(t);
      break;
    case Object:
    case Array:
      try {
        i = JSON.parse(t);
      } catch {
        i = null;
      }
  }
  return i;
} }, re = (t, e) => !Ve(t, e), _e = { attribute: !0, type: String, converter: G, reflect: !1, useDefault: !1, hasChanged: re };
Symbol.metadata ??= Symbol("metadata"), J.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let O = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, i = _e) {
    if (i.state && (i.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((i = Object.create(i)).wrapped = !0), this.elementProperties.set(e, i), !i.noAccessor) {
      const s = Symbol(), o = this.getPropertyDescriptor(e, s, i);
      o !== void 0 && Ze(this.prototype, e, o);
    }
  }
  static getPropertyDescriptor(e, i, s) {
    const { get: o, set: n } = We(this.prototype, e) ?? { get() {
      return this[i];
    }, set(r) {
      this[i] = r;
    } };
    return { get: o, set(r) {
      const c = o?.call(this);
      n?.call(this, r), this.requestUpdate(e, c, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? _e;
  }
  static _$Ei() {
    if (this.hasOwnProperty(B("elementProperties"))) return;
    const e = Xe(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(B("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(B("properties"))) {
      const i = this.properties, s = [...Ke(i), ...Ge(i)];
      for (const o of s) this.createProperty(o, i[o]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const i = litPropertyMetadata.get(e);
      if (i !== void 0) for (const [s, o] of i) this.elementProperties.set(s, o);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [i, s] of this.elementProperties) {
      const o = this._$Eu(i, s);
      o !== void 0 && this._$Eh.set(o, i);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const i = [];
    if (Array.isArray(e)) {
      const s = new Set(e.flat(1 / 0).reverse());
      for (const o of s) i.unshift(ue(o));
    } else e !== void 0 && i.push(ue(e));
    return i;
  }
  static _$Eu(e, i) {
    const s = i.attribute;
    return s === !1 ? void 0 : typeof s == "string" ? s : typeof e == "string" ? e.toLowerCase() : void 0;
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
    const e = /* @__PURE__ */ new Map(), i = this.constructor.elementProperties;
    for (const s of i.keys()) this.hasOwnProperty(s) && (e.set(s, this[s]), delete this[s]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Fe(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, i, s) {
    this._$AK(e, s);
  }
  _$ET(e, i) {
    const s = this.constructor.elementProperties.get(e), o = this.constructor._$Eu(e, s);
    if (o !== void 0 && s.reflect === !0) {
      const n = (s.converter?.toAttribute !== void 0 ? s.converter : G).toAttribute(i, s.type);
      this._$Em = e, n == null ? this.removeAttribute(o) : this.setAttribute(o, n), this._$Em = null;
    }
  }
  _$AK(e, i) {
    const s = this.constructor, o = s._$Eh.get(e);
    if (o !== void 0 && this._$Em !== o) {
      const n = s.getPropertyOptions(o), r = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : G;
      this._$Em = o;
      const c = r.fromAttribute(i, n.type);
      this[o] = c ?? this._$Ej?.get(o) ?? c, this._$Em = null;
    }
  }
  requestUpdate(e, i, s, o = !1, n) {
    if (e !== void 0) {
      const r = this.constructor;
      if (o === !1 && (n = this[e]), s ??= r.getPropertyOptions(e), !((s.hasChanged ?? re)(n, i) || s.useDefault && s.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(r._$Eu(e, s)))) return;
      this.C(e, i, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, i, { useDefault: s, reflect: o, wrapped: n }, r) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, r ?? i ?? this[e]), n !== !0 || r !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (i = void 0), this._$AL.set(e, i)), o === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (i) {
      Promise.reject(i);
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
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [o, n] of s) {
        const { wrapped: r } = n, c = this[o];
        r !== !0 || this._$AL.has(o) || c === void 0 || this.C(o, void 0, n, c);
      }
    }
    let e = !1;
    const i = this._$AL;
    try {
      e = this.shouldUpdate(i), e ? (this.willUpdate(i), this._$EO?.forEach((s) => s.hostUpdate?.()), this.update(i)) : this._$EM();
    } catch (s) {
      throw e = !1, this._$EM(), s;
    }
    e && this._$AE(i);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((i) => i.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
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
    this._$Eq &&= this._$Eq.forEach((i) => this._$ET(i, this[i])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
O.elementStyles = [], O.shadowRootOptions = { mode: "open" }, O[B("elementProperties")] = /* @__PURE__ */ new Map(), O[B("finalized")] = /* @__PURE__ */ new Map(), Ye?.({ ReactiveElement: O }), (J.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ae = globalThis, me = (t) => t, X = ae.trustedTypes, ge = X ? X.createPolicy("lit-html", { createHTML: (t) => t }) : void 0, Ie = "$lit$", A = `lit$${Math.random().toFixed(9).slice(2)}$`, Oe = "?" + A, Qe = `<${Oe}>`, C = document, H = () => C.createComment(""), j = (t) => t === null || typeof t != "object" && typeof t != "function", le = Array.isArray, et = (t) => le(t) || typeof t?.[Symbol.iterator] == "function", te = `[ 	
\f\r]`, U = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ve = /-->/g, be = />/g, T = RegExp(`>|${te}(?:([^\\s"'>=/]+)(${te}*=${te}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ye = /'/g, xe = /"/g, Re = /^(?:script|style|textarea|title)$/i, tt = (t) => (e, ...i) => ({ _$litType$: t, strings: e, values: i }), f = tt(1), L = Symbol.for("lit-noChange"), u = Symbol.for("lit-nothing"), we = /* @__PURE__ */ new WeakMap(), E = C.createTreeWalker(C, 129);
function Le(t, e) {
  if (!le(t) || !t.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return ge !== void 0 ? ge.createHTML(e) : e;
}
const it = (t, e) => {
  const i = t.length - 1, s = [];
  let o, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", r = U;
  for (let c = 0; c < i; c++) {
    const a = t[c];
    let p, _, l = -1, m = 0;
    for (; m < a.length && (r.lastIndex = m, _ = r.exec(a), _ !== null); ) m = r.lastIndex, r === U ? _[1] === "!--" ? r = ve : _[1] !== void 0 ? r = be : _[2] !== void 0 ? (Re.test(_[2]) && (o = RegExp("</" + _[2], "g")), r = T) : _[3] !== void 0 && (r = T) : r === T ? _[0] === ">" ? (r = o ?? U, l = -1) : _[1] === void 0 ? l = -2 : (l = r.lastIndex - _[2].length, p = _[1], r = _[3] === void 0 ? T : _[3] === '"' ? xe : ye) : r === xe || r === ye ? r = T : r === ve || r === be ? r = U : (r = T, o = void 0);
    const d = r === T && t[c + 1].startsWith("/>") ? " " : "";
    n += r === U ? a + Qe : l >= 0 ? (s.push(p), a.slice(0, l) + Ie + a.slice(l) + A + d) : a + A + (l === -2 ? c : d);
  }
  return [Le(t, n + (t[i] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class q {
  constructor({ strings: e, _$litType$: i }, s) {
    let o;
    this.parts = [];
    let n = 0, r = 0;
    const c = e.length - 1, a = this.parts, [p, _] = it(e, i);
    if (this.el = q.createElement(p, s), E.currentNode = this.el.content, i === 2 || i === 3) {
      const l = this.el.content.firstChild;
      l.replaceWith(...l.childNodes);
    }
    for (; (o = E.nextNode()) !== null && a.length < c; ) {
      if (o.nodeType === 1) {
        if (o.hasAttributes()) for (const l of o.getAttributeNames()) if (l.endsWith(Ie)) {
          const m = _[r++], d = o.getAttribute(l).split(A), g = /([.?@])?(.*)/.exec(m);
          a.push({ type: 1, index: n, name: g[2], strings: d, ctor: g[1] === "." ? ot : g[1] === "?" ? nt : g[1] === "@" ? rt : Y }), o.removeAttribute(l);
        } else l.startsWith(A) && (a.push({ type: 6, index: n }), o.removeAttribute(l));
        if (Re.test(o.tagName)) {
          const l = o.textContent.split(A), m = l.length - 1;
          if (m > 0) {
            o.textContent = X ? X.emptyScript : "";
            for (let d = 0; d < m; d++) o.append(l[d], H()), E.nextNode(), a.push({ type: 2, index: ++n });
            o.append(l[m], H());
          }
        }
      } else if (o.nodeType === 8) if (o.data === Oe) a.push({ type: 2, index: n });
      else {
        let l = -1;
        for (; (l = o.data.indexOf(A, l + 1)) !== -1; ) a.push({ type: 7, index: n }), l += A.length - 1;
      }
      n++;
    }
  }
  static createElement(e, i) {
    const s = C.createElement("template");
    return s.innerHTML = e, s;
  }
}
function z(t, e, i = t, s) {
  if (e === L) return e;
  let o = s !== void 0 ? i._$Co?.[s] : i._$Cl;
  const n = j(e) ? void 0 : e._$litDirective$;
  return o?.constructor !== n && (o?._$AO?.(!1), n === void 0 ? o = void 0 : (o = new n(t), o._$AT(t, i, s)), s !== void 0 ? (i._$Co ??= [])[s] = o : i._$Cl = o), o !== void 0 && (e = z(t, o._$AS(t, e.values), o, s)), e;
}
class st {
  constructor(e, i) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = i;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: i }, parts: s } = this._$AD, o = (e?.creationScope ?? C).importNode(i, !0);
    E.currentNode = o;
    let n = E.nextNode(), r = 0, c = 0, a = s[0];
    for (; a !== void 0; ) {
      if (r === a.index) {
        let p;
        a.type === 2 ? p = new F(n, n.nextSibling, this, e) : a.type === 1 ? p = new a.ctor(n, a.name, a.strings, this, e) : a.type === 6 && (p = new at(n, this, e)), this._$AV.push(p), a = s[++c];
      }
      r !== a?.index && (n = E.nextNode(), r++);
    }
    return E.currentNode = C, o;
  }
  p(e) {
    let i = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, i), i += s.strings.length - 2) : s._$AI(e[i])), i++;
  }
}
class F {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, i, s, o) {
    this.type = 2, this._$AH = u, this._$AN = void 0, this._$AA = e, this._$AB = i, this._$AM = s, this.options = o, this._$Cv = o?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const i = this._$AM;
    return i !== void 0 && e?.nodeType === 11 && (e = i.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, i = this) {
    e = z(this, e, i), j(e) ? e === u || e == null || e === "" ? (this._$AH !== u && this._$AR(), this._$AH = u) : e !== this._$AH && e !== L && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : et(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== u && j(this._$AH) ? this._$AA.nextSibling.data = e : this.T(C.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: i, _$litType$: s } = e, o = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = q.createElement(Le(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === o) this._$AH.p(i);
    else {
      const n = new st(o, this), r = n.u(this.options);
      n.p(i), this.T(r), this._$AH = n;
    }
  }
  _$AC(e) {
    let i = we.get(e.strings);
    return i === void 0 && we.set(e.strings, i = new q(e)), i;
  }
  k(e) {
    le(this._$AH) || (this._$AH = [], this._$AR());
    const i = this._$AH;
    let s, o = 0;
    for (const n of e) o === i.length ? i.push(s = new F(this.O(H()), this.O(H()), this, this.options)) : s = i[o], s._$AI(n), o++;
    o < i.length && (this._$AR(s && s._$AB.nextSibling, o), i.length = o);
  }
  _$AR(e = this._$AA.nextSibling, i) {
    for (this._$AP?.(!1, !0, i); e !== this._$AB; ) {
      const s = me(e).nextSibling;
      me(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class Y {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, i, s, o, n) {
    this.type = 1, this._$AH = u, this._$AN = void 0, this.element = e, this.name = i, this._$AM = o, this.options = n, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = u;
  }
  _$AI(e, i = this, s, o) {
    const n = this.strings;
    let r = !1;
    if (n === void 0) e = z(this, e, i, 0), r = !j(e) || e !== this._$AH && e !== L, r && (this._$AH = e);
    else {
      const c = e;
      let a, p;
      for (e = n[0], a = 0; a < n.length - 1; a++) p = z(this, c[s + a], i, a), p === L && (p = this._$AH[a]), r ||= !j(p) || p !== this._$AH[a], p === u ? e = u : e !== u && (e += (p ?? "") + n[a + 1]), this._$AH[a] = p;
    }
    r && !o && this.j(e);
  }
  j(e) {
    e === u ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
class ot extends Y {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === u ? void 0 : e;
  }
}
class nt extends Y {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== u);
  }
}
class rt extends Y {
  constructor(e, i, s, o, n) {
    super(e, i, s, o, n), this.type = 5;
  }
  _$AI(e, i = this) {
    if ((e = z(this, e, i, 0) ?? u) === L) return;
    const s = this._$AH, o = e === u && s !== u || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, n = e !== u && (s === u || o);
    o && this.element.removeEventListener(this.name, this, s), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class at {
  constructor(e, i, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = i, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    z(this, e);
  }
}
const lt = ae.litHtmlPolyfillSupport;
lt?.(q, F), (ae.litHtmlVersions ??= []).push("3.3.3");
const ct = (t, e, i) => {
  const s = i?.renderBefore ?? e;
  let o = s._$litPart$;
  if (o === void 0) {
    const n = i?.renderBefore ?? null;
    s._$litPart$ = o = new F(e.insertBefore(H(), n), n, void 0, i ?? {});
  }
  return o._$AI(t), o;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ce = globalThis;
class R extends O {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const i = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ct(i, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return L;
  }
}
R._$litElement$ = !0, R.finalized = !0, ce.litElementHydrateSupport?.({ LitElement: R });
const dt = ce.litElementPolyfillSupport;
dt?.({ LitElement: R });
(ce.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ze = (t) => (e, i) => {
  i !== void 0 ? i.addInitializer(() => {
    customElements.define(t, e);
  }) : customElements.define(t, e);
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const pt = { attribute: !0, type: String, converter: G, reflect: !1, hasChanged: re }, ht = (t = pt, e, i) => {
  const { kind: s, metadata: o } = i;
  let n = globalThis.litPropertyMetadata.get(o);
  if (n === void 0 && globalThis.litPropertyMetadata.set(o, n = /* @__PURE__ */ new Map()), s === "setter" && ((t = Object.create(t)).wrapped = !0), n.set(i.name, t), s === "accessor") {
    const { name: r } = i;
    return { set(c) {
      const a = e.get.call(this);
      e.set.call(this, c), this.requestUpdate(r, a, t, !0, c);
    }, init(c) {
      return c !== void 0 && this.C(r, void 0, t, c), c;
    } };
  }
  if (s === "setter") {
    const { name: r } = i;
    return function(c) {
      const a = this[r];
      e.call(this, c), this.requestUpdate(r, a, t, !0, c);
    };
  }
  throw Error("Unsupported decorator location: " + s);
};
function de(t) {
  return (e, i) => typeof i == "object" ? ht(t, e, i) : ((s, o, n) => {
    const r = o.hasOwnProperty(n);
    return o.constructor.createProperty(n, s), r ? Object.getOwnPropertyDescriptor(o, n) : void 0;
  })(t, e, i);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function y(t) {
  return de({ ...t, state: !0, attribute: !1 });
}
const $e = {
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
    manual_countdown_tooltip: "Consulta manual · Se replegará automáticamente al finalizar",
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
    editor_lines: "Filtrar líneas en esta tarjeta (opcional)",
    editor_stop_order: "Orden de paradas",
    editor_stop_order_hint: "Arrastra para reordenar",
    editor_move_up: "Subir {stop}",
    editor_move_down: "Bajar {stop}"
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
    manual_countdown_tooltip: "Manual check · Auto-collapses when expired",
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
    editor_lines: "Filter lines on this card (optional)",
    editor_stop_order: "Stop order",
    editor_stop_order_hint: "Drag to reorder",
    editor_move_up: "Move {stop} up",
    editor_move_down: "Move {stop} down"
  }
};
function ut() {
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
function k(t) {
  const e = [
    t?.selectedLanguage,
    t?.language,
    t?.locale?.language,
    t?.config?.language,
    ut(),
    typeof document < "u" ? document.documentElement?.lang : void 0,
    typeof navigator < "u" ? navigator.language : void 0
  ];
  for (const i of e)
    if (typeof i == "string" && i.trim())
      return i.trim().toLowerCase().startsWith("es") ? "es" : "en";
  return "es";
}
function h(t, e, i) {
  const s = k(t);
  let o = $e[s]?.[e] ?? $e.en[e] ?? e;
  if (i)
    for (const [n, r] of Object.entries(i))
      o = o.replace(`{${n}}`, String(r));
  return o;
}
function Se(t, e) {
  const i = Number.parseInt(String(e ?? ""), 10);
  if (!Number.isNaN(i) && i <= 1)
    return h(t, "refresh_cooldown_one");
  const s = !Number.isNaN(i) && i > 0 ? i : 30;
  return h(t, "refresh_cooldown", { seconds: s });
}
function ke(t, e) {
  if (e && typeof e == "object") {
    const i = e;
    if (i.translation_domain === "titsa" && i.translation_key === "refresh_cooldown")
      return Se(t, i.translation_placeholders?.seconds);
    if (i.translation_domain && i.translation_key && typeof t?.localize == "function") {
      const s = t.localize(
        `component.${i.translation_domain}.exceptions.${i.translation_key}.message`,
        i.translation_placeholders ?? {}
      );
      if (s && s.trim())
        return s;
    }
    if (typeof i.message == "string" && i.message.trim()) {
      const s = i.message.trim(), o = s.match(/(?:please\s+wait|espera)\s+(\d+)\s+second|espera\s+(\d+)\s+segundo/i);
      return o ? Se(t, o[1] ?? o[2]) : /not found/i.test(s) ? h(t, "no_refresh_button") : k(t) === "es" && /^(?:failed to|unable to|error fetching|rate limited|service .+ not found|action .+ not found)/i.test(
        s
      ) ? h(t, "refresh_error") : s;
    }
  }
  return h(t, "refresh_error");
}
function De(t) {
  if (typeof window > "u" || !Array.isArray(window.customCards)) return;
  const e = window.customCards.find((o) => o.type === "ha-titsa-card");
  if (!e) return;
  const i = h(t, "card_name"), s = h(t, "card_description");
  e.name !== i && (e.name = i), e.description !== s && (e.description = s);
}
const ft = /* @__PURE__ */ new Set([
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
]), _t = /* @__PURE__ */ new Set(["TFS", "TFN", "ULL", "IES", "CEIP", "S/C", "SC", "TITSA", "(T)"]);
function x(t) {
  const e = t.trim().toUpperCase();
  if (!e) return "";
  const i = e.match(/^0*(\d+)([A-Z]*)$/);
  return i ? `${i[1].replace(/^0+/, "") || "0"}${i[2]}` : e;
}
const ie = "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios";
function mt(t) {
  if (t == null) return ie;
  const e = x(String(t));
  if (!/^[1-9]\d{0,3}$/.test(e))
    return ie;
  const i = e.padStart(3, "0");
  return `${ie}/linea-${i}`;
}
function Ae(t) {
  const e = t.replace(/\s+/g, " ").trim().replace(/\.(?=[A-ZÁÉÍÓÚÜÑ]{2})/g, ". ");
  if (!e) return "";
  if (e !== e.toUpperCase()) return e;
  const i = e.split(" ");
  return i.map((s, o) => {
    if (_t.has(s) || /^(?:[A-ZÁÉÍÓÚÜÑ]\.){2,}$/.test(s))
      return s;
    const r = s.toLowerCase().match(/^([("'\-/]*)([^\W\d_])(.*)$/u);
    if (!r) return s;
    const [, c, a, p] = r, _ = a + p, l = o > 0 ? i[o - 1] : "";
    return !(o === 0 || /^[-–—/:|]$/.test(l) || /[-–—/:|]$/.test(l)) && !c && ft.has(_) ? _ : `${c}${a.toUpperCase()}${p}`;
  }).join(" ");
}
function gt(t) {
  if (!t) return [];
  const e = t.attributes;
  if (Array.isArray(e.arrivals))
    return e.arrivals;
  if (typeof e.line == "string" && e.line.trim()) {
    const i = [];
    (typeof e.minutes == "number" && !Number.isNaN(e.minutes) || t.state && t.state !== "unknown" && t.state !== "unavailable" && !Number.isNaN(Date.parse(t.state))) && i.push({
      line: e.line,
      line_name: e.line_name ?? void 0,
      destination: e.destination ?? "",
      minutes: typeof e.minutes == "number" ? e.minutes : 0,
      estimated_arrival: t.state,
      is_approximate: !1
    });
    for (const o of e.following_arrivals ?? [])
      i.push({
        line: e.line,
        line_name: e.line_name ?? void 0,
        destination: o.destination,
        minutes: o.minutes,
        estimated_arrival: o.estimated_arrival,
        is_approximate: o.is_approximate
      });
    return i;
  }
  return [];
}
function Te(t, e = Date.now()) {
  if (t.estimated_arrival) {
    const i = Date.parse(t.estimated_arrival);
    if (!Number.isNaN(i)) {
      const s = (i - e) / 1e3;
      return s <= 30 ? 0 : Math.round(s / 60);
    }
  }
  return Math.max(0, Math.round(t.minutes ?? 0));
}
function vt(t, e = Date.now(), i = 90) {
  if (!t.estimated_arrival) return !1;
  const s = Date.parse(t.estimated_arrival);
  return Number.isNaN(s) ? !1 : (s - e) / 1e3 < -i;
}
const bt = 18e4;
function yt(t) {
  const e = Math.max(0, Math.ceil(t / 1e3)), i = Math.floor(e / 60), s = e % 60;
  return `${i}:${String(s).padStart(2, "0")}`;
}
function xt(t, e, i = Date.now(), s, o = bt) {
  if (!e.polling_paused || !e.manual_snapshot)
    return null;
  let n = null;
  if (typeof e.manual_snapshot_expires_at == "string" && e.manual_snapshot_expires_at) {
    const p = Date.parse(e.manual_snapshot_expires_at);
    Number.isNaN(p) || (n = p);
  }
  if (n === null) {
    const p = t?.last_updated ? Date.parse(t.last_updated) : Number.NaN, _ = Number.isNaN(p) ? null : p, l = typeof s == "number" && !Number.isNaN(s) && i - s <= o + 6e4 ? s : null;
    (_ !== null || l !== null) && (n = Math.max(_ ?? 0, l ?? 0) + o);
  }
  if (n === null && e.last_estimation) {
    const p = Date.parse(e.last_estimation);
    Number.isNaN(p) || (n = p + o);
  }
  if (n === null)
    return null;
  const r = Math.max(0, Math.min(o, n - i)), c = Math.ceil(r / 1e3), a = o > 0 ? Math.max(0, Math.min(1, r / o)) : 0;
  return {
    remainingMs: r,
    remainingSeconds: c,
    totalMs: o,
    ratio: a,
    formatted: yt(r)
  };
}
function wt(t, e = Date.now(), i = 4 * 6e4, s) {
  const o = t ? Date.parse(t) : Number.NaN, n = s ? Date.parse(s) : Number.NaN, r = !Number.isNaN(o), c = !Number.isNaN(n);
  if (!r && !c) return !1;
  const a = r && c ? Math.max(o, n) : c ? n : o;
  return e - a > i;
}
function Ee(t, e) {
  if (!t) return "";
  const i = new Date(t);
  if (Number.isNaN(i.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(e === "es" ? "es-ES" : "en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: !1
    }).format(i);
  } catch {
    const s = String(i.getHours()).padStart(2, "0"), o = String(i.getMinutes()).padStart(2, "0");
    return `${s}:${o}`;
  }
}
function Ue(t) {
  if (!t) return [];
  if (Array.isArray(t.entities) && t.entities.length > 0) {
    const e = /* @__PURE__ */ new Set(), i = [];
    for (const s of t.entities)
      if (typeof s == "string") {
        const o = s.trim();
        if (!o || e.has(o)) continue;
        e.add(o), i.push({ entity: o });
      } else if (s && typeof s == "object" && typeof s.entity == "string") {
        const o = s.entity.trim();
        if (!o || e.has(o)) continue;
        e.add(o);
        const n = { entity: o };
        if (typeof s.title == "string" && s.title.trim() && (n.title = s.title.trim()), typeof s.refresh_entity == "string" && s.refresh_entity.trim() && (n.refresh_entity = s.refresh_entity.trim()), typeof s.max_arrivals == "number" && s.max_arrivals >= 1 && (n.max_arrivals = Math.min(12, Math.floor(s.max_arrivals))), Array.isArray(s.lines)) {
          const r = [
            ...new Set(s.lines.map((c) => x(String(c))).filter(Boolean))
          ];
          r.length > 0 && (n.lines = r);
        }
        i.push(n);
      }
    return i;
  }
  if (typeof t.entity == "string" && t.entity.trim()) {
    const e = { entity: t.entity.trim() };
    return typeof t.title == "string" && t.title.trim() && (e.title = t.title.trim()), typeof t.refresh_entity == "string" && t.refresh_entity.trim() && (e.refresh_entity = t.refresh_entity.trim()), typeof t.max_arrivals == "number" && t.max_arrivals >= 1 && (e.max_arrivals = Math.min(12, Math.floor(t.max_arrivals))), Array.isArray(t.lines) && t.lines.length > 0 && (e.lines = t.lines), [e];
  }
  return [];
}
function I(t, e, i) {
  if (i)
    return i;
  if (!t || !e)
    return;
  const s = t.entities?.[e];
  if (s?.device_id && t.entities) {
    for (const [c, a] of Object.entries(t.entities))
      if (a?.device_id === s.device_id && c.startsWith("button.") && t.states[c])
        return c;
  }
  const o = e.replace(/^sensor\./, ""), n = /* @__PURE__ */ new Set();
  for (const c of ["_proxima_guagua", "_next_bus"])
    o.endsWith(c) && n.add(o.slice(0, -c.length));
  const r = o.match(/^(.+)_(?:linea|line)_[a-z0-9]+$/i);
  r && n.add(r[1]);
  for (const c of n)
    for (const a of ["_actualizar", "_refresh"]) {
      const p = `button.${c}${a}`;
      if (t.states[p])
        return p;
    }
}
function $t(t) {
  if (!t?.states) return "";
  for (const [e, i] of Object.entries(t.states)) {
    if (!e.startsWith("sensor.") || !i) continue;
    const s = i.attributes;
    if (s && typeof s.stop_id == "string" && Array.isArray(s.arrivals))
      return e;
  }
  return "";
}
function St(t, e) {
  if (!t || e.length === 0) return [];
  const i = /* @__PURE__ */ new Set();
  for (const s of e) {
    if (!s) continue;
    const o = t.states[s];
    if (!o) continue;
    const n = o.attributes;
    if (typeof n.line == "string") {
      const r = x(n.line);
      r && i.add(r);
    }
    for (const r of n.filtered_lines ?? []) {
      const c = x(String(r));
      c && i.add(c);
    }
    for (const r of n.arrivals ?? []) {
      const c = x(String(r.line));
      c && i.add(c);
    }
  }
  return [...i].sort((s, o) => s.localeCompare(o, void 0, { numeric: !0 }));
}
function Ce(t) {
  const e = Number.parseInt(t, 10);
  return !Number.isNaN(e) && e >= 970 && e <= 979;
}
var kt = Object.defineProperty, At = Object.getOwnPropertyDescriptor, V = (t, e, i, s) => {
  for (var o = s > 1 ? void 0 : s ? At(e, i) : e, n = t.length - 1, r; n >= 0; n--)
    (r = t[n]) && (o = (s ? r(e, i, o) : r(o)) || o);
  return s && o && kt(e, i, o), o;
};
function Tt(t) {
  return !!(t.title || t.refresh_entity || t.max_arrivals !== void 0 || t.lines && t.lines.length > 0);
}
let M = class extends R {
  constructor() {
    super(...arguments), this._dragIndex = null, this._dropIndex = null, this._stopOverrides = /* @__PURE__ */ new Map(), this._cachedSchemaKey = "", this._cachedSchema = [], this._touchDragActive = !1, this._computeLabel = (t) => h(this.hass, `editor_${t.name}`);
  }
  setConfig(t) {
    if (this._stopOverrides.clear(), Array.isArray(t.entities)) {
      for (const e of t.entities)
        if (e && typeof e == "object" && typeof e.entity == "string") {
          const i = e.entity.trim();
          i && Tt(e) && this._stopOverrides.set(i, { ...e, entity: i });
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
    return Ue(this._config).map((t) => t.entity);
  }
  _getFormData() {
    return this._config ? {
      ...this._config,
      entities: this._getSelectedEntityIds()
    } : {};
  }
  _buildSchema() {
    const t = this._getSelectedEntityIds(), e = t.length >= 2, i = new Set(
      St(this.hass, t)
    );
    for (const p of this._config?.lines ?? []) {
      const _ = x(String(p));
      _ && i.add(_);
    }
    const s = [...i].sort(
      (p, _) => p.localeCompare(_, void 0, { numeric: !0 })
    ), o = h(this.hass, "editor_style_marquesina"), n = h(this.hass, "editor_style_minimal"), r = [
      e ? "multi" : "single",
      o,
      n,
      s.join(",")
    ].join("|");
    if (r === this._cachedSchemaKey && this._cachedSchema.length > 0)
      return this._cachedSchema;
    const c = s.map((p) => ({ value: p, label: p })), a = [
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
                label: o
              },
              {
                value: "minimal",
                label: n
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
            options: c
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
    return e ? a.push(
      {
        name: "accordion",
        selector: { boolean: {} }
      },
      {
        name: "auto_expand_active",
        selector: { boolean: {} }
      }
    ) : a.push(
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
    ), this._cachedSchemaKey = r, this._cachedSchema = a, a;
  }
  _emitUpdatedConfig(t, e) {
    if (!this._config) return;
    const i = {
      ...this._config,
      ...t,
      type: this._config.type || "custom:ha-titsa-card"
    };
    if (e.length >= 2)
      delete i.entity, delete i.refresh_entity, delete i.collapse_when_paused, i.entities = e.map((s) => this._stopOverrides.get(s) ?? s);
    else {
      const s = e[0] ?? "";
      delete i.accordion, delete i.auto_expand_active, s && this._stopOverrides.has(s) ? (delete i.entity, i.entities = [this._stopOverrides.get(s)]) : (delete i.entities, i.entity = s);
    }
    if ((!i.title || !i.title.trim()) && delete i.title, i.refresh_entity || delete i.refresh_entity, Array.isArray(i.lines)) {
      const s = [
        ...new Set(i.lines.map((o) => x(String(o))).filter(Boolean))
      ];
      s.length > 0 ? i.lines = s : delete i.lines;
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
  _valueChanged(t) {
    if (!this._config) return;
    const e = t.detail.value ?? {};
    let i;
    Array.isArray(e.entities) ? i = [
      ...new Set(
        e.entities.map(
          (s) => typeof s == "string" ? s.trim() : s && typeof s == "object" && typeof s.entity == "string" ? s.entity.trim() : ""
        ).filter(Boolean)
      )
    ] : typeof e.entity == "string" ? i = e.entity.trim() ? [e.entity.trim()] : [] : i = this._getSelectedEntityIds(), this._emitUpdatedConfig(e, i);
  }
  _moveStop(t, e) {
    const i = this._getSelectedEntityIds();
    if (t === e || t < 0 || e < 0 || t >= i.length || e >= i.length)
      return;
    const s = [...i], [o] = s.splice(t, 1);
    s.splice(e, 0, o), this._emitUpdatedConfig({}, s);
  }
  _getStopDisplayInfo(t) {
    const e = this._stopOverrides.get(t), s = this.hass?.states[t]?.attributes ?? {}, o = s.stop_id ? String(s.stop_id) : "";
    return { label: e?.title?.trim() || s.stop_name || s.friendly_name || t, stopId: o };
  }
  _handleDragStart(t, e) {
    this._dragIndex = t, this._dropIndex = t, e.dataTransfer && (e.dataTransfer.effectAllowed = "move", e.dataTransfer.setData("text/plain", String(t)));
  }
  _handleDragOver(t, e) {
    e.preventDefault(), e.dataTransfer && (e.dataTransfer.dropEffect = "move"), this._dropIndex !== t && (this._dropIndex = t);
  }
  _handleDrop(t, e) {
    e.preventDefault();
    let i = this._dragIndex;
    if (i === null && e.dataTransfer) {
      const s = Number.parseInt(e.dataTransfer.getData("text/plain"), 10);
      Number.isNaN(s) || (i = s);
    }
    this._dragIndex = null, this._dropIndex = null, i !== null && i !== t && this._moveStop(i, t);
  }
  _handleDragEnd() {
    this._dragIndex = null, this._dropIndex = null;
  }
  _handleTouchDragStart(t, e) {
    if (e.pointerType === "mouse") return;
    e.preventDefault(), this._touchDragActive = !0, this._dragIndex = t, this._dropIndex = t;
    const i = e.currentTarget;
    if (i && typeof i.setPointerCapture == "function")
      try {
        i.setPointerCapture(e.pointerId);
      } catch {
      }
  }
  _handleTouchDragMove(t) {
    if (!this._touchDragActive || this._dragIndex === null) return;
    t.preventDefault();
    const e = this.renderRoot.querySelectorAll(".stop-order-item");
    for (let i = 0; i < e.length; i++) {
      const s = e[i].getBoundingClientRect();
      if (t.clientY >= s.top && t.clientY <= s.bottom) {
        this._dropIndex !== i && (this._dropIndex = i);
        break;
      }
    }
  }
  _handleTouchDragEnd(t) {
    if (!this._touchDragActive) return;
    const e = t.currentTarget;
    if (e && typeof e.releasePointerCapture == "function")
      try {
        e.releasePointerCapture(t.pointerId);
      } catch {
      }
    const i = this._dragIndex, s = this._dropIndex;
    this._touchDragActive = !1, this._dragIndex = null, this._dropIndex = null, i !== null && s !== null && i !== s && this._moveStop(i, s);
  }
  _renderStopOrderList(t) {
    return t.length < 2 ? u : f`
      <div class="stop-order-box">
        <div class="stop-order-header">
          <span class="stop-order-title">${h(this.hass, "editor_stop_order")}</span>
          <span class="stop-order-hint">${h(this.hass, "editor_stop_order_hint")}</span>
        </div>
        <ul class="stop-order-list">
          ${t.map((e, i) => {
      const { label: s, stopId: o } = this._getStopDisplayInfo(e), n = this._dragIndex === i, c = this._dropIndex === i && this._dragIndex !== null && this._dragIndex !== i && this._dragIndex !== null ? this._dragIndex < i ? "drop-after" : "drop-before" : "";
      return f`
              <li
                class="stop-order-item ${n ? "dragging" : ""} ${c}"
                draggable="true"
                data-index=${i}
                @dragstart=${(a) => this._handleDragStart(i, a)}
                @dragover=${(a) => this._handleDragOver(i, a)}
                @drop=${(a) => this._handleDrop(i, a)}
                @dragend=${() => this._handleDragEnd()}
              >
                <span
                  class="drag-handle"
                  aria-hidden="true"
                  @pointerdown=${(a) => this._handleTouchDragStart(i, a)}
                  @pointermove=${(a) => this._handleTouchDragMove(a)}
                  @pointerup=${(a) => this._handleTouchDragEnd(a)}
                  @pointercancel=${(a) => this._handleTouchDragEnd(a)}
                >
                  <ha-icon icon="mdi:drag"></ha-icon>
                </span>
                <div class="stop-order-info">
                  <span class="stop-order-label" title=${s}>${s}</span>
                  ${o ? f`<span class="stop-order-code">#${o}</span>` : u}
                </div>
                <div class="stop-order-actions">
                  <button
                    type="button"
                    class="order-btn"
                    ?disabled=${i === 0}
                    aria-label=${h(this.hass, "editor_move_up", { stop: s })}
                    title=${h(this.hass, "editor_move_up", { stop: s })}
                    @click=${() => this._moveStop(i, i - 1)}
                  >
                    <ha-icon icon="mdi:arrow-up"></ha-icon>
                  </button>
                  <button
                    type="button"
                    class="order-btn"
                    ?disabled=${i === t.length - 1}
                    aria-label=${h(this.hass, "editor_move_down", { stop: s })}
                    title=${h(this.hass, "editor_move_down", { stop: s })}
                    @click=${() => this._moveStop(i, i + 1)}
                  >
                    <ha-icon icon="mdi:arrow-down"></ha-icon>
                  </button>
                </div>
              </li>
            `;
    })}
        </ul>
      </div>
    `;
  }
  render() {
    if (!this.hass || !this._config)
      return u;
    De(this.hass);
    const t = this._getSelectedEntityIds();
    return f`
      <div class="editor">
        ${this._renderStopOrderList(t)}
        <ha-form
          .hass=${this.hass}
          .data=${this._getFormData()}
          .schema=${this._buildSchema()}
          .computeLabel=${this._computeLabel}
          @value-changed=${this._valueChanged}
        ></ha-form>
      </div>
    `;
  }
};
M.styles = Pe`
    .editor {
      padding: 4px 0;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .stop-order-box {
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.2));
      border-radius: 10px;
      padding: 10px 12px;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.05));
    }

    .stop-order-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 8px;
    }

    .stop-order-title {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--primary-text-color);
    }

    .stop-order-hint {
      font-size: 0.75rem;
      color: var(--secondary-text-color);
    }

    .stop-order-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .stop-order-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: 8px;
      background: var(--card-background-color, var(--ha-card-background, #ffffff));
      border: 1px solid var(--divider-color, rgba(127, 127, 127, 0.18));
      cursor: grab;
      user-select: none;
      transition:
        opacity 120ms ease,
        border-color 120ms ease,
        box-shadow 120ms ease;
    }

    .stop-order-item:active {
      cursor: grabbing;
    }

    .stop-order-item.dragging {
      opacity: 0.45;
    }

    .stop-order-item.drop-before {
      border-top: 2px solid #75ad1c;
      box-shadow: 0 -2px 0 0 rgba(117, 173, 28, 0.25);
    }

    .stop-order-item.drop-after {
      border-bottom: 2px solid #75ad1c;
      box-shadow: 0 2px 0 0 rgba(117, 173, 28, 0.25);
    }

    .drag-handle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--secondary-text-color);
      cursor: grab;
      touch-action: none;
      padding: 2px;
      flex-shrink: 0;
    }

    .drag-handle ha-icon {
      --mdc-icon-size: 18px;
    }

    .stop-order-info {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      flex: 1;
    }

    .stop-order-label {
      font-size: 0.86rem;
      font-weight: 500;
      color: var(--primary-text-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .stop-order-code {
      font-size: 0.72rem;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      padding: 1px 6px;
      border-radius: 6px;
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.14));
      color: var(--secondary-text-color);
      flex-shrink: 0;
    }

    .stop-order-actions {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      flex-shrink: 0;
    }

    .order-btn {
      appearance: none;
      border: none;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      color: var(--secondary-text-color);
      cursor: pointer;
      padding: 0;
      transition:
        background-color 120ms ease,
        color 120ms ease;
    }

    .order-btn:hover:not(:disabled) {
      background: var(--secondary-background-color, rgba(127, 127, 127, 0.15));
      color: var(--primary-text-color);
    }

    .order-btn:focus-visible {
      outline: 2px solid #75ad1c;
      outline-offset: 1px;
    }

    .order-btn:disabled {
      opacity: 0.3;
      cursor: default;
    }

    .order-btn ha-icon {
      --mdc-icon-size: 16px;
    }
  `;
V([
  de({ attribute: !1 })
], M.prototype, "hass", 2);
V([
  y()
], M.prototype, "_config", 2);
V([
  y()
], M.prototype, "_dragIndex", 2);
V([
  y()
], M.prototype, "_dropIndex", 2);
M = V([
  ze("ha-titsa-card-editor")
], M);
const Et = Pe`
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

  /* ── Manual snapshot validity countdown & micro progress bar ── */
  .manual-tag {
    font-variant-numeric: tabular-nums;
  }

  .manual-tag.expiring,
  .stop-status-chip.manual.expiring {
    background: rgba(245, 158, 11, 0.16);
    color: #b45309;
  }

  .stop-status-chip.manual {
    background: var(--titsa-green-tint);
    color: var(--titsa-urgent-fg);
    font-variant-numeric: tabular-nums;
  }

  ha-card.dark .manual-tag.expiring,
  ha-card.dark .stop-status-chip.manual.expiring {
    color: #fbbf24;
  }

  @media (prefers-color-scheme: dark) {
    ha-card:not(.light) .manual-tag.expiring,
    ha-card:not(.light) .stop-status-chip.manual.expiring {
      color: #fbbf24;
    }
  }

  .ttl-track {
    width: 100%;
    height: 2px;
    background: var(--divider-color, rgba(127, 127, 127, 0.14));
    overflow: hidden;
  }

  .ttl-bar {
    height: 100%;
    background: var(--titsa-green);
    transform-origin: left center;
    transition:
      width 950ms linear,
      background-color 250ms ease;
  }

  .ttl-bar.expiring {
    background: #d97706;
  }

  ha-card.dark .ttl-bar.expiring {
    background: #fbbf24;
  }

  @media (prefers-color-scheme: dark) {
    ha-card:not(.light) .ttl-bar.expiring {
      background: #fbbf24;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ttl-bar,
    .stop-chevron,
    .row-chevron {
      transition: none;
    }
  }
`;
var Ct = Object.defineProperty, Mt = Object.getOwnPropertyDescriptor, w = (t, e, i, s) => {
  for (var o = s > 1 ? void 0 : s ? Mt(e, i) : e, n = t.length - 1, r; n >= 0; n--)
    (r = t[n]) && (o = (s ? r(e, i, o) : r(o)) || o);
  return s && o && Ct(e, i, o), o;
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
}, Nt = 4, Pt = 15e3, se = 30;
let b = class extends R {
  constructor() {
    super(...arguments), this._nowMs = Date.now(), this._refreshing = !1, this._expanded = !1, this._notice = null, this._stopExpanded = {}, this._stopListExpanded = {}, this._stopRefreshing = {}, this._stopNotice = {}, this._resolvedStops = [], this._stopPrevLive = /* @__PURE__ */ new Map(), this._stopPendingOpen = /* @__PURE__ */ new Map(), this._stopManualRefreshedAt = /* @__PURE__ */ new Map(), this._stopNoticeTimers = /* @__PURE__ */ new Map(), this._stopRefreshTimers = /* @__PURE__ */ new Map(), this._hasActiveManualSnapshot = !1, this._handleVisibilityChange = () => {
      typeof document > "u" || (document.hidden ? this._stopTickTimers() : (this._nowMs = Date.now(), this._startBaseTickTimer(), this._syncCountdownTimer()));
    };
  }
  static getConfigElement() {
    return document.createElement("ha-titsa-card-editor");
  }
  static getStubConfig(t) {
    return {
      type: "custom:ha-titsa-card",
      entity: $t(t),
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
    const e = typeof t.max_arrivals == "number" && t.max_arrivals >= 1 ? Math.min(12, Math.floor(t.max_arrivals)) : Me.max_arrivals, i = this._resolvedStops.map((l) => l.entity), s = {
      ...Me,
      ...t,
      max_arrivals: e,
      style: t.style === "minimal" ? "minimal" : "marquesina",
      open_line_url: t.open_line_url !== !1,
      accordion: !!t.accordion,
      auto_expand_active: t.auto_expand_active !== !1,
      collapse_when_paused: !!t.collapse_when_paused
    }, o = Ue(s), n = new Set(o.map((l) => l.entity));
    let r = !1;
    const c = { ...this._stopExpanded }, a = { ...this._stopListExpanded }, p = { ...this._stopRefreshing }, _ = { ...this._stopNotice };
    for (const l of i)
      if (!n.has(l)) {
        r = !0, this._stopPrevLive.delete(l), this._stopPendingOpen.delete(l), this._stopManualRefreshedAt.delete(l);
        const m = this._stopNoticeTimers.get(l);
        m !== void 0 && (window.clearTimeout(m), this._stopNoticeTimers.delete(l));
        const d = this._stopRefreshTimers.get(l);
        d !== void 0 && (window.clearTimeout(d), this._stopRefreshTimers.delete(l)), delete c[l], delete a[l], delete p[l], delete _[l];
      }
    r && (this._stopExpanded = c, this._stopListExpanded = a, this._stopRefreshing = p, this._stopNotice = _), this._resolvedStops = o, this._config = s;
  }
  _startBaseTickTimer() {
    this._tickTimer === void 0 && (typeof document < "u" && document.hidden || (this._tickTimer = window.setInterval(() => {
      this._nowMs = Date.now();
    }, 15e3)));
  }
  _stopTickTimers() {
    this._tickTimer !== void 0 && (window.clearInterval(this._tickTimer), this._tickTimer = void 0), this._countdownTimer !== void 0 && (window.clearInterval(this._countdownTimer), this._countdownTimer = void 0);
  }
  /**
   * Run a 1-second tick ONLY while at least one stop has an active manual snapshot
   * and the tab is visible; stop immediately once all manual snapshots expire.
   */
  _syncCountdownTimer() {
    const t = typeof document < "u" && document.hidden, e = this.isConnected && !t && this._hasActiveManualSnapshot;
    e && this._countdownTimer === void 0 ? this._countdownTimer = window.setInterval(() => {
      this._nowMs = Date.now();
    }, 1e3) : !e && this._countdownTimer !== void 0 && (window.clearInterval(this._countdownTimer), this._countdownTimer = void 0);
  }
  connectedCallback() {
    super.connectedCallback(), this._nowMs = Date.now(), this._startBaseTickTimer(), this._syncCountdownTimer(), typeof document < "u" && document.addEventListener("visibilitychange", this._handleVisibilityChange);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._stopTickTimers(), this._noticeTimer !== void 0 && (window.clearTimeout(this._noticeTimer), this._noticeTimer = void 0), this._refreshTimer !== void 0 && (window.clearTimeout(this._refreshTimer), this._refreshTimer = void 0);
    for (const t of this._stopNoticeTimers.values())
      window.clearTimeout(t);
    this._stopNoticeTimers.clear();
    for (const t of this._stopRefreshTimers.values())
      window.clearTimeout(t);
    this._stopRefreshTimers.clear(), typeof document < "u" && document.removeEventListener("visibilitychange", this._handleVisibilityChange);
  }
  /**
   * Skip unrelated Home Assistant state updates so the card only re-renders when
   * one of its configured TITSA entities, refresh buttons, locale, theme, or own state changes.
   */
  shouldUpdate(t) {
    if (t.size === 1 && t.has("hass")) {
      const e = t.get("hass"), i = this.hass;
      if (!e || !i || e.themes?.darkMode !== i.themes?.darkMode || k(e) !== k(i) || this._resolvedStops.length === 0)
        return !0;
      const s = this._resolvedStops.length > 1;
      for (const o of this._resolvedStops) {
        const n = o.entity;
        if (e.states[n] !== i.states[n] || e.entities?.[n] !== i.entities?.[n]) return !0;
        const r = o.refresh_entity ?? (s ? void 0 : this._config?.refresh_entity), c = I(e, n, r), a = I(i, n, r);
        if (c !== a || a && e.states[a] !== i.states[a]) return !0;
      }
      return !1;
    }
    return !0;
  }
  willUpdate(t) {
    super.willUpdate(t), (t.has("hass") || t.has("_config") || t.has("_nowMs")) && this._syncDynamicStates();
  }
  getCardSize() {
    if (!this._config) return 3;
    const t = this._resolvedStops;
    if (t.length > 1) {
      const i = k(this.hass);
      let o = this._shouldShowMultiHeader() ? 0.9 : 0.2;
      for (const n of t) {
        const r = this._computeStopState(n, i, !0);
        if (!!this._stopExpanded[r.key] && r.isLiveActive) {
          const p = !!this._stopListExpanded[r.key] ? r.arrivals.length : Math.min(r.arrivals.length, r.maxVisible);
          o += 1.4 + Math.max(1, p) * 0.65;
        } else r.isLiveActive ? o += 1.25 : o += 0.85;
      }
      return Math.max(2, Math.min(12, Math.ceil(o)));
    }
    const e = t[0];
    if (e) {
      const i = this._computeStopState(e, k(this.hass), !1);
      if (this._config.collapse_when_paused && i.showPausedState)
        return 1;
      const s = this._expanded ? i.arrivals.length : Math.min(i.arrivals.length, i.maxVisible), o = this._config.compact ? 2 : 3;
      return Math.max(o, Math.min(8, Math.ceil(1.6 + s * 0.7)));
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
    const e = this.hass ? this.hass.states[t.entity] : void 0, i = gt(e).filter(
      (n) => !vt(n, this._nowMs)
    ), s = t.lines && t.lines.length > 0 ? t.lines : this._config?.lines;
    if (!s || s.length === 0)
      return i;
    const o = new Set(
      s.map((n) => x(String(n))).filter(Boolean)
    );
    return o.size === 0 ? i : i.filter((n) => o.has(x(String(n.line))));
  }
  _computeStopState(t, e, i) {
    const s = this.hass ? this.hass.states[t.entity] : void 0, o = s?.attributes ?? {}, n = o.stop_id ? String(o.stop_id) : "", r = t.title?.trim() || (i ? "" : this._config?.title?.trim()) || o.stop_name || o.friendly_name || (n ? `${h(this.hass, "stop_prefix")} ${n}` : t.entity || "TITSA"), c = I(
      this.hass,
      t.entity,
      t.refresh_entity ?? (i ? void 0 : this._config?.refresh_entity)
    ), a = s?.state === "unavailable", p = !!o.polling_paused, _ = !!o.manual_snapshot, l = p && wt(o.last_estimation, this._nowMs, 4 * 6e4, s?.last_updated), m = _ && !l, d = m ? xt(
      s,
      o,
      this._nowMs,
      this._stopManualRefreshedAt.get(t.entity)
    ) : null, g = this._getFilteredArrivalsForStop(t), v = p && (l || !_ && g.length === 0), $ = !!s && !a && !v, N = t.max_arrivals ?? this._config?.max_arrivals ?? 5, Z = Ee(o.last_estimation, e);
    return {
      config: t,
      key: t.entity,
      entityObj: s,
      attrs: o,
      stopId: n,
      title: r,
      refreshButton: c,
      isUnavailable: a,
      isPaused: p,
      effectiveManualSnapshot: m,
      manualCountdown: d,
      showPausedState: v,
      isLiveActive: $,
      arrivals: g,
      maxVisible: N,
      lastUpdateClock: Z
    };
  }
  /**
   * Synchronize active manual countdown timers and multi-stop expansion states:
   * - Runs the 1-second timer only when at least one stop has an active manual snapshot.
   * - Auto-expands on paused -> live transitions (manual query or active polling if auto_expand_active).
   * - Auto-collapses automatically when manual snapshot expires (TTL) or polling pauses.
   * - Enforces exclusive accordion invariant immediately if `accordion: true` is toggled on.
   * - Preserves user manual fold/unfold choices across steady-state live polls.
   */
  _syncDynamicStates() {
    if (!this._config) {
      this._hasActiveManualSnapshot = !1, this._syncCountdownTimer();
      return;
    }
    const t = this._resolvedStops, e = k(this.hass), i = t.length > 1, s = t.map((l) => this._computeStopState(l, e, i));
    let o = !1;
    for (const l of s)
      l.effectiveManualSnapshot && l.manualCountdown ? o = !0 : l.effectiveManualSnapshot || this._stopManualRefreshedAt.delete(l.key);
    if (this._hasActiveManualSnapshot = o, this._syncCountdownTimer(), !i) return;
    const n = this._config.auto_expand_active !== !1, r = !!this._config.accordion, c = { ...this._stopExpanded };
    let a = !1, p = null, _ = Object.values(c).some(Boolean);
    for (const l of s) {
      const m = this._stopPrevLive.get(l.key), d = this._stopPendingOpen.get(l.key), g = d !== void 0 && this._nowMs - d <= Pt;
      if (d !== void 0 && !g && this._stopPendingOpen.delete(l.key), m === void 0) {
        if (l.isLiveActive) {
          const $ = (l.effectiveManualSnapshot || n) && (!r || !_);
          c[l.key] = $, $ && (_ = !0);
        } else
          c[l.key] = !1;
        a = !0;
      } else !m && l.isLiveActive ? (this._stopPendingOpen.delete(l.key), (g || l.effectiveManualSnapshot || n) && (c[l.key] = !0, p = l.key, a = !0)) : m && !l.isLiveActive ? (this._stopPendingOpen.delete(l.key), c[l.key] && (c[l.key] = !1, a = !0), this._stopListExpanded[l.key] && (this._stopListExpanded = { ...this._stopListExpanded, [l.key]: !1 })) : !l.isLiveActive && c[l.key] && (c[l.key] = !1, a = !0);
      this._stopPrevLive.set(l.key, l.isLiveActive);
    }
    if (r) {
      let l = p;
      for (const m of s)
        c[m.key] && (l ? m.key !== l && (c[m.key] = !1, a = !0) : l = m.key);
    }
    a && (this._stopExpanded = c);
  }
  _showNotice(t) {
    this._notice = t, this._noticeTimer !== void 0 && window.clearTimeout(this._noticeTimer), this._noticeTimer = window.setTimeout(() => {
      this._notice = null, this._noticeTimer = void 0;
    }, 4e3);
  }
  _showStopNotice(t, e) {
    this._stopNotice = { ...this._stopNotice, [t]: e };
    const i = this._stopNoticeTimers.get(t);
    i !== void 0 && window.clearTimeout(i);
    const s = window.setTimeout(() => {
      this._stopNotice = { ...this._stopNotice, [t]: null }, this._stopNoticeTimers.delete(t);
    }, 4e3);
    this._stopNoticeTimers.set(t, s);
  }
  async _triggerRefresh(t) {
    if (t?.stopPropagation(), !this.hass || !this._config || this._refreshing) return;
    const e = this._resolvedStops[0], i = e?.entity ?? this._config.entity, s = I(
      this.hass,
      i,
      e?.refresh_entity ?? this._config.refresh_entity
    );
    if (!s) {
      this._showNotice(h(this.hass, "no_refresh_button"));
      return;
    }
    this._refreshing = !0, this._notice = null;
    try {
      await this.hass.callService("button", "press", void 0, {
        entity_id: s
      });
      const o = Date.now();
      i && this._stopManualRefreshedAt.set(i, o), this._nowMs = o;
    } catch (o) {
      this._showNotice(ke(this.hass, o));
    } finally {
      this._refreshTimer !== void 0 && window.clearTimeout(this._refreshTimer), this._refreshTimer = window.setTimeout(() => {
        this._refreshing = !1, this._refreshTimer = void 0;
      }, 450);
    }
  }
  async _triggerStopRefresh(t, e, i) {
    i?.stopPropagation();
    const s = t.key;
    if (!(!this.hass || !this._config || this._stopRefreshing[s])) {
      if (!t.refreshButton) {
        this._showStopNotice(s, h(this.hass, "no_refresh_button"));
        return;
      }
      e && this._stopPendingOpen.set(s, Date.now()), this._stopRefreshing = { ...this._stopRefreshing, [s]: !0 }, this._stopNotice = { ...this._stopNotice, [s]: null };
      try {
        await this.hass.callService("button", "press", void 0, {
          entity_id: t.refreshButton
        });
        const o = Date.now();
        this._stopManualRefreshedAt.set(s, o), this._nowMs = o;
      } catch (o) {
        this._stopPendingOpen.delete(s), this._showStopNotice(s, ke(this.hass, o));
      } finally {
        const o = this._stopRefreshTimers.get(s);
        o !== void 0 && window.clearTimeout(o);
        const n = window.setTimeout(() => {
          this._stopRefreshing = { ...this._stopRefreshing, [s]: !1 }, this._stopRefreshTimers.delete(s);
        }, 450);
        this._stopRefreshTimers.set(s, n);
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
      const s = {};
      for (const o of this._resolvedStops)
        s[o.entity] = o.entity === e;
      this._stopExpanded = s;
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
    const e = t.currentTarget, i = 'a, button, input, select, textarea, [role="button"]', s = typeof t.composedPath == "function" ? t.composedPath() : [];
    if (s.length > 0) {
      for (const r of s) {
        if (r === e) return !1;
        if (r instanceof Element && r.matches(i))
          return !0;
      }
      return !1;
    }
    const o = t.target;
    if (!(o instanceof Element) || o === e) return !1;
    const n = o.closest(i);
    return !!(n && n !== e);
  }
  _handleRefreshZoneClick(t) {
    if (!this._config?.tap_to_refresh || this._isInteractiveChildTarget(t)) return;
    t.stopPropagation();
    const e = this._resolvedStops[0];
    I(
      this.hass,
      e?.entity ?? this._config.entity,
      e?.refresh_entity ?? this._config.refresh_entity
    ) && this._triggerRefresh(t);
  }
  _handleRefreshZoneKeyDown(t) {
    if (this._config?.tap_to_refresh && !this._isInteractiveChildTarget(t) && (t.key === "Enter" || t.key === " ")) {
      t.preventDefault(), t.stopPropagation();
      const e = this._resolvedStops[0];
      I(
        this.hass,
        e?.entity ?? this._config.entity,
        e?.refresh_entity ?? this._config.refresh_entity
      ) && this._triggerRefresh();
    }
  }
  _toggleExpanded(t) {
    t.stopPropagation(), this._expanded = !this._expanded;
  }
  _renderManualTag(t) {
    const e = t !== null && t.remainingSeconds <= se, i = t ? `${h(this.hass, "manual_badge")} · ${t.formatted}` : h(this.hass, "manual_badge"), s = h(this.hass, "manual_countdown_tooltip");
    return f`<span
      class="manual-tag ${e ? "expiring" : ""}"
      title=${s}
      >${i}</span
    >`;
  }
  _renderTtlBar(t) {
    if (!t) return u;
    const e = (t.ratio * 100).toFixed(2), i = t.remainingSeconds <= se;
    return f`
      <div class="ttl-track" aria-hidden="true">
        <div
          class="ttl-bar ${i ? "expiring" : ""}"
          style="width: ${e}%"
        ></div>
      </div>
    `;
  }
  _renderArrivalRow(t, e, i) {
    const s = Te(t, this._nowMs), o = x(String(t.line)), n = Ce(o), r = Ae(t.destination || ""), c = this._config?.show_route_name && t.line_name ? Ae(t.line_name) : "", a = this._config?.show_arrival_time ? Ee(t.estimated_arrival, e) : "";
    let p = "eta-badge", _ = `${t.is_approximate ? ">" : ""}${s} ${h(this.hass, "min_short")}`;
    s <= 0 ? (p = "eta-badge now", _ = h(this.hass, "now")) : s <= 5 && (p = "eta-badge imminent");
    const l = f`
      <span class="line-pill ${n ? "night" : ""}">${o}</span>
      <div class="dest-col">
        <div class="destination" title=${r || u}>${r}</div>
        ${c ? f`<div class="route-sub" title=${c || u}>${c}</div>` : u}
      </div>
      <div class="eta-col">
        <span class=${p}>${_}</span>
        ${a ? f`<span class="eta-clock">${a}</span>` : u}
      </div>
    `;
    if (!i)
      return f`<li class="arrival-row static">${l}</li>`;
    const m = mt(t.line), d = r ? h(this.hass, "open_line_aria", {
      line: o,
      destination: r,
      eta: _
    }) : h(this.hass, "open_line_aria_no_dest", {
      line: o,
      eta: _
    }), g = h(this.hass, "open_line_tooltip", { line: o });
    return f`
      <li class="arrival-row">
        <a
          class="arrival-link"
          href=${m}
          target="_blank"
          rel="noopener noreferrer"
          aria-label=${d}
          title=${g}
        >
          ${l}
          <ha-icon class="row-chevron" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
        </a>
      </li>
    `;
  }
  _renderPeekStrip(t) {
    if (t.length === 0)
      return f`
        <div class="peek-strip">
          <span class="peek-empty">${h(this.hass, "empty_title")}</span>
        </div>
      `;
    const e = t.slice(0, Nt), i = Math.max(0, t.length - e.length);
    return f`
      <div class="peek-strip">
        ${e.map((s) => {
      const o = Te(s, this._nowMs), n = x(String(s.line)), r = Ce(n);
      let c = "", a = `${s.is_approximate ? ">" : ""}${o} ${h(this.hass, "min_short")}`;
      return o <= 0 ? (c = "now", a = h(this.hass, "now")) : o <= 5 && (c = "imminent"), f`
            <span class="peek-chip">
              <span class="peek-line ${r ? "night" : ""}">${n}</span>
              <span class="peek-eta ${c}">${a}</span>
            </span>
          `;
    })}
        ${i > 0 ? f`<span class="peek-more">+${i}</span>` : u}
      </div>
    `;
  }
  _renderMultiStopCard(t, e, i) {
    if (!this._config) return u;
    const s = this._config.style ?? "marquesina", o = this._config.open_line_url !== !1, n = !!this._config.tap_to_refresh, r = !!this._config.compact, c = this._shouldShowMultiHeader(), a = t.map((d) => this._computeStopState(d, e, !0)), p = a.filter((d) => d.isLiveActive).length, _ = a.length - p;
    let l;
    p === a.length ? l = h(this.hass, "multi_summary_active", { count: a.length }) : p === 0 ? l = h(this.hass, "multi_summary_paused", { count: a.length }) : l = h(
      this.hass,
      p === 1 ? "multi_summary_mixed" : "multi_summary_mixed_plural",
      { active: p, paused: _ }
    );
    const m = this._config.title?.trim() || h(this.hass, "multi_default_title");
    return f`
      <ha-card class=${i}>
        ${c ? f`
              <div class="header ${s}">
                <div class="header-left">
                  <div class="bus-emblem">
                    <ha-icon icon="mdi:bus"></ha-icon>
                  </div>
                  <div class="title-group">
                    <h2 class="stop-title" title=${m}>${m}</h2>
                    <div class="multi-summary">${l}</div>
                  </div>
                </div>
              </div>
            ` : u}

        <div class="stops-list ${r ? "compact" : ""}">
          ${a.map((d, g) => {
      const v = !!this._stopExpanded[d.key] && d.isLiveActive, $ = !!this._stopRefreshing[d.key], N = this._stopNotice[d.key], Z = !!this._stopListExpanded[d.key], Be = Z ? d.arrivals : d.arrivals.slice(0, d.maxVisible), Q = d.isLiveActive ? Math.max(0, d.arrivals.length - d.maxVisible) : 0, W = !!(n && d.refreshButton), He = d.isLiveActive || W, pe = `titsa-stop-panel-${g}`;
      let ee = "";
      d.isLiveActive ? ee = "live" : (!d.entityObj || d.isUnavailable) && (ee = "warning");
      let P = u;
      if ($)
        P = f`
                <span class="stop-status-chip">${h(this.hass, "stop_checking")}</span>
              `;
      else if (!d.entityObj)
        P = f`
                <span class="stop-status-chip warning">
                  ${h(this.hass, "stop_missing_short")}
                </span>
              `;
      else if (d.isUnavailable)
        P = f`
                <span class="stop-status-chip warning">
                  ${h(this.hass, "stop_unavailable_short")}
                </span>
              `;
      else if (!d.isLiveActive)
        P = W ? f`
                    <span class="stop-status-chip action">
                      <ha-icon icon="mdi:pause-circle-outline" aria-hidden="true"></ha-icon>
                      <span>${h(this.hass, "stop_tap_to_check")}</span>
                    </span>
                  ` : f`
                    <span class="stop-status-chip">
                      <ha-icon icon="mdi:pause-circle-outline" aria-hidden="true"></ha-icon>
                      <span>${h(this.hass, "stop_paused_short")}</span>
                    </span>
                  `;
      else if (!v && d.effectiveManualSnapshot && d.manualCountdown) {
        const S = d.manualCountdown.remainingSeconds <= se;
        P = f`
                <span
                  class="stop-status-chip manual ${S ? "expiring" : ""}"
                  title=${h(this.hass, "manual_countdown_tooltip")}
                >
                  ${d.manualCountdown.formatted}
                </span>
              `;
      }
      let D;
      d.isLiveActive ? v ? D = h(this.hass, "stop_toggle_aria_expanded", { stop: d.title }) : d.arrivals.length > 0 ? D = h(this.hass, "stop_toggle_aria_collapsed", {
        stop: d.title,
        count: d.arrivals.length
      }) : D = h(this.hass, "stop_toggle_aria_collapsed_empty", {
        stop: d.title
      }) : D = h(this.hass, "stop_toggle_aria_paused", { stop: d.title });
      const je = this._config?.show_footer !== !1 && d.isLiveActive && (!!d.lastUpdateClock || Q > 0 || d.effectiveManualSnapshot);
      return f`
              <section class="stop-section ${v ? "expanded" : ""}">
                <div class="stop-row-header">
                  <button
                    type="button"
                    class="stop-toggle"
                    aria-expanded=${v ? "true" : "false"}
                    aria-controls=${v ? pe : u}
                    aria-label=${D}
                    ?disabled=${!He}
                    @click=${() => this._handleStopToggleClick(d)}
                  >
                    <div class="stop-toggle-main">
                      <span class="stop-status-dot ${ee}" aria-hidden="true"></span>
                      <div class="stop-row-heading">
                        <span class="stop-row-title" title=${d.title}>${d.title}</span>
                        ${d.stopId ? f`<span class="stop-row-code">#${d.stopId}</span>` : u}
                      </div>
                      ${P}
                      <ha-icon
                        class="stop-chevron ${v ? "open" : ""}"
                        icon="mdi:chevron-down"
                        aria-hidden="true"
                      ></ha-icon>
                    </div>
                    ${!v && d.isLiveActive ? this._renderPeekStrip(d.arrivals) : u}
                  </button>

                  ${d.refreshButton ? f`
                        <button
                          type="button"
                          class="stop-refresh-btn ${$ ? "spinning" : ""}"
                          aria-label=${h(this.hass, "refresh_stop", { stop: d.title })}
                          title=${h(this.hass, "refresh_stop", { stop: d.title })}
                          ?disabled=${$}
                          @click=${(S) => void this._triggerStopRefresh(d, !d.isLiveActive, S)}
                        >
                          <ha-icon icon="mdi:refresh"></ha-icon>
                        </button>
                      ` : u}
                </div>

                ${N ? f`
                      <div class="notice" role="status">
                        <ha-icon icon="mdi:clock-alert-outline"></ha-icon>
                        <span>${N}</span>
                      </div>
                    ` : u}

                ${v ? f`
                      <div id=${pe} class="stop-panel">
                        ${d.arrivals.length > 0 ? f`
                              <ul class="arrivals ${r ? "compact" : ""}">
                                ${Be.map(
        (S) => this._renderArrivalRow(S, e, o)
      )}
                              </ul>
                            ` : f`
                              <div class="state-box stop-empty">
                                <ha-icon icon="mdi:bus-clock"></ha-icon>
                                <div class="state-title">${h(this.hass, "empty_title")}</div>
                              </div>
                            `}

                        ${je ? f`
                              <div
                                class="footer ${W ? "refresh-zone" : ""}"
                                @click=${W ? (S) => this._handleStopFooterClick(d, S) : u}
                              >
                                <div class="footer-left">
                                  ${d.lastUpdateClock ? f`<span
                                        >${h(this.hass, "updated_at")}
                                        ${d.lastUpdateClock}</span
                                      >` : u}
                                  ${d.effectiveManualSnapshot ? this._renderManualTag(d.manualCountdown) : u}
                                </div>
                                ${Q > 0 ? f`
                                      <button
                                        type="button"
                                        class="expand-btn"
                                        @click=${(S) => this._toggleStopListExpanded(d.key, S)}
                                      >
                                        ${Z ? h(this.hass, "show_less") : h(this.hass, "show_more", {
        count: Q
      })}
                                      </button>
                                    ` : u}
                              </div>
                            ` : u}
                      </div>
                    ` : u}

                ${d.effectiveManualSnapshot ? this._renderTtlBar(d.manualCountdown) : u}
              </section>
            `;
    })}
        </div>
      </ha-card>
    `;
  }
  render() {
    if (!this._config) return u;
    const t = k(this.hass);
    t !== this._lastSyncedLocale && (De(this.hass), this._lastSyncedLocale = t);
    const e = this.hass?.themes?.darkMode === !0 ? "dark" : this.hass?.themes?.darkMode === !1 ? "light" : "", i = this._resolvedStops;
    if (i.length > 1)
      return this._renderMultiStopCard(i, t, e);
    const s = i[0] ?? { entity: "" }, o = this._computeStopState(s, t, !1), n = this._config.style ?? "marquesina", r = !!(this._config.tap_to_refresh && o.refreshButton), c = this._config.open_line_url !== !1, a = !!o.entityObj && !o.isUnavailable && !o.showPausedState && o.arrivals.length > 0, p = r && !a, _ = r && a, l = !!(this._config.collapse_when_paused && o.showPausedState), m = this._expanded ? o.arrivals : o.arrivals.slice(0, o.maxVisible), d = !o.isUnavailable && !o.showPausedState ? Math.max(0, o.arrivals.length - o.maxVisible) : 0;
    let g;
    o.entityObj ? o.isUnavailable ? g = f`
        <div class="state-box">
          <ha-icon icon="mdi:cloud-off-outline"></ha-icon>
          <div class="state-title">${h(this.hass, "unavailable_title")}</div>
          <div class="state-subtitle">${h(this.hass, "unavailable_subtitle")}</div>
          ${o.refreshButton ? f`
                <button
                  type="button"
                  class="cta-btn"
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                  <span>${h(this.hass, "check_now")}</span>
                </button>
              ` : u}
        </div>
      ` : l ? g = u : o.showPausedState ? g = f`
        <div class="state-box paused">
          <ha-icon icon="mdi:pause-circle-outline"></ha-icon>
          <div class="state-title">${h(this.hass, "paused_title")}</div>
          <div class="state-subtitle">${h(this.hass, "paused_subtitle")}</div>
          ${o.refreshButton ? f`
                <button
                  type="button"
                  class="cta-btn"
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                  <span>${h(this.hass, "check_now")}</span>
                </button>
              ` : u}
        </div>
      ` : o.arrivals.length === 0 ? g = f`
        <div
          class="state-box"
          role=${p ? "button" : u}
          tabindex=${p ? "0" : u}
          aria-label=${p ? h(this.hass, "refresh") : u}
          @click=${p ? this._handleRefreshZoneClick : u}
          @keydown=${p ? this._handleRefreshZoneKeyDown : u}
        >
          <ha-icon icon="mdi:bus-clock"></ha-icon>
          <div class="state-title">${h(this.hass, "empty_title")}</div>
          <div class="state-subtitle">${h(this.hass, "empty_subtitle")}</div>
        </div>
      ` : g = f`
        <ul class="arrivals ${this._config.compact ? "compact" : ""}">
          ${m.map((N) => this._renderArrivalRow(N, t, c))}
        </ul>
      ` : g = f`
        <div
          class="state-box"
          role=${p ? "button" : u}
          tabindex=${p ? "0" : u}
          aria-label=${p ? h(this.hass, "refresh") : u}
          @click=${p ? this._handleRefreshZoneClick : u}
          @keydown=${p ? this._handleRefreshZoneKeyDown : u}
        >
          <ha-icon icon="mdi:bus-alert"></ha-icon>
          <div class="state-title">${h(this.hass, "entity_missing_title")}</div>
          <div class="state-subtitle">${h(this.hass, "entity_missing_subtitle")}</div>
        </div>
      `;
    const v = !l && this._config.show_footer !== !1 && !!o.entityObj && !o.isUnavailable && (!!o.lastUpdateClock || d > 0 || o.effectiveManualSnapshot), $ = [p ? "card-interactive" : "", e].filter(Boolean).join(" ");
    return f`
      <ha-card
        class=${$}
        @click=${p ? this._handleRefreshZoneClick : u}
      >
        <div
          class="header ${n} ${r ? "refresh-zone" : ""} ${l ? "compact-paused" : ""}"
          @click=${_ ? this._handleRefreshZoneClick : u}
        >
          <div class="header-left">
            <div class="bus-emblem">
              <ha-icon icon="mdi:bus"></ha-icon>
            </div>
            <div class="title-group">
              <h2 class="stop-title" title=${o.title}>${o.title}</h2>
              ${o.stopId || l ? f`
                    <div class="stop-meta">
                      ${o.stopId ? f`<span class="stop-code-chip">#${o.stopId}</span>` : u}
                      ${l ? f`<span class="paused-hint"
                            >${r ? h(this.hass, "paused_compact_hint") : h(this.hass, "paused_title")}</span
                          >` : f`<span>TITSA</span>`}
                    </div>
                  ` : u}
            </div>
          </div>

          ${o.refreshButton ? f`
                <button
                  type="button"
                  class="refresh-btn ${this._refreshing ? "spinning" : ""}"
                  aria-label=${h(this.hass, "refresh")}
                  title=${h(this.hass, "refresh")}
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                </button>
              ` : u}
        </div>

        ${this._notice ? f`
              <div class="notice" role="status">
                <ha-icon icon="mdi:clock-alert-outline"></ha-icon>
                <span>${this._notice}</span>
              </div>
            ` : u}

        ${g}

        ${v ? f`
              <div
                class="footer ${r ? "refresh-zone" : ""}"
                @click=${_ ? this._handleRefreshZoneClick : u}
              >
                <div class="footer-left">
                  ${o.lastUpdateClock ? f`<span
                        >${h(this.hass, "updated_at")} ${o.lastUpdateClock}</span
                      >` : u}
                  ${o.effectiveManualSnapshot ? this._renderManualTag(o.manualCountdown) : u}
                </div>
                ${d > 0 ? f`
                      <button type="button" class="expand-btn" @click=${this._toggleExpanded}>
                        ${this._expanded ? h(this.hass, "show_less") : h(this.hass, "show_more", { count: d })}
                      </button>
                    ` : u}
              </div>
            ` : u}

        ${!l && o.effectiveManualSnapshot ? this._renderTtlBar(o.manualCountdown) : u}
      </ha-card>
    `;
  }
};
b.styles = Et;
w([
  de({ attribute: !1 })
], b.prototype, "hass", 2);
w([
  y()
], b.prototype, "_config", 2);
w([
  y()
], b.prototype, "_nowMs", 2);
w([
  y()
], b.prototype, "_refreshing", 2);
w([
  y()
], b.prototype, "_expanded", 2);
w([
  y()
], b.prototype, "_notice", 2);
w([
  y()
], b.prototype, "_stopExpanded", 2);
w([
  y()
], b.prototype, "_stopListExpanded", 2);
w([
  y()
], b.prototype, "_stopRefreshing", 2);
w([
  y()
], b.prototype, "_stopNotice", 2);
b = w([
  ze("ha-titsa-card")
], b);
const It = "20261128.1";
window.customCards = window.customCards || [];
window.customCards.some((t) => t.type === "ha-titsa-card") || window.customCards.push({
  type: "ha-titsa-card",
  name: h(void 0, "card_name"),
  description: h(void 0, "card_description"),
  preview: !0,
  documentationURL: "https://github.com/alejandrojara/ha-titsa-card"
});
console.info(
  `%c HA-TITSA-CARD %c v${It} `,
  "color: #ffffff; background: #75ad1c; font-weight: 700; padding: 2px 6px; border-radius: 4px 0 0 4px;",
  "color: #1f2933; background: #e8f5d6; font-weight: 600; padding: 2px 6px; border-radius: 0 4px 4px 0;"
);
export {
  It as CARD_VERSION,
  b as HaTitsaCard,
  M as HaTitsaCardEditor
};
