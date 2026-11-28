import { LitElement, html, nothing } from "lit";
import type { PropertyValues, TemplateResult } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import {
  formatServiceError,
  localize,
  resolveLocale,
  syncCustomCardMetadata,
} from "./localize";
import { cardStyles } from "./styles";
import type {
  HassEntity,
  HomeAssistant,
  LovelaceGridOptions,
  TitsaArrival,
  TitsaCardConfig,
  TitsaSensorAttributes,
  TitsaStopEntryConfig,
} from "./types";
import {
  buildTitsaLineUrl,
  computeLiveMinutes,
  extractArrivalsFromEntity,
  findDefaultTitsaSensor,
  findRefreshButtonForEntity,
  formatClockTime,
  formatDestination,
  isArrivalExpired,
  isNightLine,
  isPausedSnapshotStale,
  normalizeLineCode,
  resolveConfiguredStops,
} from "./utils";

const DEFAULT_CONFIG: Omit<TitsaCardConfig, "type" | "entity"> = {
  style: "marquesina",
  max_arrivals: 5,
  compact: false,
  show_arrival_time: false,
  show_route_name: false,
  show_footer: true,
  tap_to_refresh: true,
  open_line_url: true,
  accordion: false,
  auto_expand_active: true,
  collapse_when_paused: false,
};

const MAX_PEEK_CHIPS = 4;

interface ComputedStopState {
  config: TitsaStopEntryConfig;
  key: string;
  entityObj: HassEntity | undefined;
  attrs: TitsaSensorAttributes;
  stopId: string;
  title: string;
  refreshButton: string | undefined;
  isUnavailable: boolean;
  isPaused: boolean;
  effectiveManualSnapshot: boolean;
  showPausedState: boolean;
  isLiveActive: boolean;
  arrivals: TitsaArrival[];
  maxVisible: number;
  lastUpdateClock: string;
}

@customElement("ha-titsa-card")
export class HaTitsaCard extends LitElement {
  static styles = cardStyles;

  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: TitsaCardConfig;
  @state() private _nowMs = Date.now();
  @state() private _refreshing = false;
  @state() private _expanded = false;
  @state() private _notice: string | null = null;

  // Multi-stop per-stop state (keyed by entity_id)
  @state() private _stopExpanded: Record<string, boolean> = {};
  @state() private _stopListExpanded: Record<string, boolean> = {};
  @state() private _stopRefreshing: Record<string, boolean> = {};
  @state() private _stopNotice: Record<string, string | null> = {};

  private _stopPrevLive = new Map<string, boolean>();
  private _stopPendingOpen = new Set<string>();
  private _tickTimer?: number;
  private _noticeTimer?: number;
  private _refreshTimer?: number;
  private _stopNoticeTimers = new Map<string, number>();
  private _stopRefreshTimers = new Map<string, number>();

  private _handleVisibilityChange = (): void => {
    if (typeof document !== "undefined" && !document.hidden) {
      this._nowMs = Date.now();
    }
  };

  public static getConfigElement(): HTMLElement {
    return document.createElement("ha-titsa-card-editor");
  }

  public static getStubConfig(hass?: HomeAssistant): TitsaCardConfig {
    return {
      type: "custom:ha-titsa-card",
      entity: findDefaultTitsaSensor(hass),
      style: "marquesina",
      max_arrivals: 5,
      show_footer: true,
      tap_to_refresh: true,
      open_line_url: true,
    };
  }

  public setConfig(config: TitsaCardConfig): void {
    if (!config) {
      throw new Error("Invalid configuration for ha-titsa-card");
    }
    const maxArrivals =
      typeof config.max_arrivals === "number" && config.max_arrivals >= 1
        ? Math.min(12, Math.floor(config.max_arrivals))
        : DEFAULT_CONFIG.max_arrivals;

    const prevKeys = resolveConfiguredStops(this._config).map((s) => s.entity);
    const nextConfig: TitsaCardConfig = {
      ...DEFAULT_CONFIG,
      ...config,
      max_arrivals: maxArrivals,
      style: config.style === "minimal" ? "minimal" : "marquesina",
      open_line_url: config.open_line_url !== false,
      accordion: Boolean(config.accordion),
      auto_expand_active: config.auto_expand_active !== false,
      collapse_when_paused: Boolean(config.collapse_when_paused),
    };
    const nextKeys = resolveConfiguredStops(nextConfig).map((s) => s.entity);

    // Prune per-stop state for removed stops while preserving active state for unchanged stops
    const nextKeySet = new Set(nextKeys);
    for (const oldKey of prevKeys) {
      if (!nextKeySet.has(oldKey)) {
        this._stopPrevLive.delete(oldKey);
        this._stopPendingOpen.delete(oldKey);
        delete this._stopExpanded[oldKey];
        delete this._stopListExpanded[oldKey];
        delete this._stopRefreshing[oldKey];
        delete this._stopNotice[oldKey];
      }
    }

    this._config = nextConfig;
  }

  public connectedCallback(): void {
    super.connectedCallback();
    this._nowMs = Date.now();
    this._tickTimer = window.setInterval(() => {
      this._nowMs = Date.now();
    }, 15_000);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._handleVisibilityChange);
    }
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this._tickTimer !== undefined) {
      window.clearInterval(this._tickTimer);
      this._tickTimer = undefined;
    }
    if (this._noticeTimer !== undefined) {
      window.clearTimeout(this._noticeTimer);
      this._noticeTimer = undefined;
    }
    if (this._refreshTimer !== undefined) {
      window.clearTimeout(this._refreshTimer);
      this._refreshTimer = undefined;
    }
    for (const timer of this._stopNoticeTimers.values()) {
      window.clearTimeout(timer);
    }
    this._stopNoticeTimers.clear();
    for (const timer of this._stopRefreshTimers.values()) {
      window.clearTimeout(timer);
    }
    this._stopRefreshTimers.clear();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this._handleVisibilityChange);
    }
  }

  protected willUpdate(changedProperties: PropertyValues): void {
    super.willUpdate(changedProperties);
    if (
      changedProperties.has("hass") ||
      changedProperties.has("_config") ||
      changedProperties.has("_nowMs")
    ) {
      this._syncMultiStopStates();
    }
  }

  public getCardSize(): number {
    if (!this._config) return 3;
    const stops = resolveConfiguredStops(this._config);
    if (stops.length > 1) {
      const locale = resolveLocale(this.hass);
      const showHeader = this._shouldShowMultiHeader();
      let total = showHeader ? 0.9 : 0.2;
      for (const stopCfg of stops) {
        const st = this._computeStopState(stopCfg, locale, true);
        const isOpen = Boolean(this._stopExpanded[st.key]) && st.isLiveActive;
        if (isOpen) {
          const listExpanded = Boolean(this._stopListExpanded[st.key]);
          const visible = listExpanded
            ? st.arrivals.length
            : Math.min(st.arrivals.length, st.maxVisible);
          total += 1.4 + Math.max(1, visible) * 0.65;
        } else if (st.isLiveActive) {
          total += 1.25;
        } else {
          total += 0.85;
        }
      }
      return Math.max(2, Math.min(12, Math.ceil(total)));
    }

    const singleStop = stops[0];
    if (singleStop) {
      const st = this._computeStopState(singleStop, resolveLocale(this.hass), false);
      if (this._config.collapse_when_paused && st.showPausedState) {
        return 1;
      }
      const visible = this._expanded
        ? st.arrivals.length
        : Math.min(st.arrivals.length, st.maxVisible);
      const base = this._config.compact ? 2 : 3;
      return Math.max(base, Math.min(8, Math.ceil(1.6 + visible * 0.7)));
    }

    return this._config.compact ? 2 : 3;
  }

  public getGridOptions(): LovelaceGridOptions {
    return {
      columns: 12,
      min_columns: 6,
      rows: "auto",
      min_rows: 2,
    };
  }

  private _shouldShowMultiHeader(): boolean {
    if (!this._config) return false;
    const style = this._config.style ?? "marquesina";
    if (style === "marquesina") return true;
    return Boolean(this._config.title?.trim());
  }

  private _getFilteredArrivalsForStop(stopCfg: TitsaStopEntryConfig): TitsaArrival[] {
    const entityObj = this.hass ? this.hass.states[stopCfg.entity] : undefined;
    const rawArrivals = extractArrivalsFromEntity(entityObj).filter(
      (a) => !isArrivalExpired(a, this._nowMs),
    );
    const effectiveLines =
      stopCfg.lines && stopCfg.lines.length > 0 ? stopCfg.lines : this._config?.lines;
    if (!effectiveLines || effectiveLines.length === 0) {
      return rawArrivals;
    }
    const allowed = new Set(
      effectiveLines.map((l) => normalizeLineCode(String(l))).filter(Boolean),
    );
    if (allowed.size === 0) return rawArrivals;
    return rawArrivals.filter((a) => allowed.has(normalizeLineCode(String(a.line))));
  }

  private _computeStopState(
    stopCfg: TitsaStopEntryConfig,
    locale: string,
    isMultiStop: boolean,
  ): ComputedStopState {
    const entityObj = this.hass ? this.hass.states[stopCfg.entity] : undefined;
    const attrs = (entityObj?.attributes ?? {}) as TitsaSensorAttributes;
    const stopId = attrs.stop_id ? String(attrs.stop_id) : "";
    const title =
      stopCfg.title?.trim() ||
      (!isMultiStop ? this._config?.title?.trim() : "") ||
      attrs.stop_name ||
      attrs.friendly_name ||
      (stopId ? `${localize(this.hass, "stop_prefix")} ${stopId}` : stopCfg.entity || "TITSA");
    const refreshButton = findRefreshButtonForEntity(
      this.hass,
      stopCfg.entity,
      stopCfg.refresh_entity ?? (!isMultiStop ? this._config?.refresh_entity : undefined),
    );
    const isUnavailable = entityObj?.state === "unavailable";
    const isPaused = Boolean(attrs.polling_paused);
    const isManualSnapshot = Boolean(attrs.manual_snapshot);
    const isStalePausedSnapshot =
      isPaused && isPausedSnapshotStale(attrs.last_estimation, this._nowMs);
    const effectiveManualSnapshot = isManualSnapshot && !isStalePausedSnapshot;
    const arrivals = this._getFilteredArrivalsForStop(stopCfg);
    const showPausedState =
      isPaused && (isStalePausedSnapshot || (!isManualSnapshot && arrivals.length === 0));
    const isLiveActive = Boolean(entityObj) && !isUnavailable && !showPausedState;
    const maxVisible = stopCfg.max_arrivals ?? this._config?.max_arrivals ?? 5;
    const lastUpdateClock = formatClockTime(attrs.last_estimation, locale);

    return {
      config: stopCfg,
      key: stopCfg.entity,
      entityObj,
      attrs,
      stopId,
      title,
      refreshButton,
      isUnavailable,
      isPaused,
      effectiveManualSnapshot,
      showPausedState,
      isLiveActive,
      arrivals,
      maxVisible,
      lastUpdateClock,
    };
  }

  /**
   * Keep multi-stop expansion state in sync with live/paused/expired transitions:
   * - Folded by default when paused/expired.
   * - Auto-expands on paused -> live transition (manual query or active polling if auto_expand_active).
   * - Auto-collapses automatically when manual snapshot expires (TTL) or polling pauses.
   * - Preserves user manual fold/unfold choices across steady-state live polls.
   */
  private _syncMultiStopStates(): void {
    if (!this._config) return;
    const stops = resolveConfiguredStops(this._config);
    if (stops.length <= 1) return;

    const locale = resolveLocale(this.hass);
    const autoExpandActive = this._config.auto_expand_active !== false;
    const exclusive = Boolean(this._config.accordion);
    const nextExpanded: Record<string, boolean> = { ...this._stopExpanded };
    let expandedChanged = false;
    let newlyOpenedKey: string | null = null;
    let anyOpenOnInit = Object.values(nextExpanded).some(Boolean);

    for (const stopCfg of stops) {
      const st = this._computeStopState(stopCfg, locale, true);
      const prevLive = this._stopPrevLive.get(st.key);

      if (prevLive === undefined) {
        // Initial observation of this stop
        if (st.isLiveActive) {
          const shouldOpen = st.effectiveManualSnapshot || autoExpandActive;
          const allowOpen = shouldOpen && (!exclusive || !anyOpenOnInit);
          nextExpanded[st.key] = allowOpen;
          if (allowOpen) anyOpenOnInit = true;
        } else {
          nextExpanded[st.key] = false;
        }
        expandedChanged = true;
      } else if (!prevLive && st.isLiveActive) {
        // Transition: paused/unavailable -> live (manual refresh or schedule window ON)
        const pending = this._stopPendingOpen.has(st.key);
        this._stopPendingOpen.delete(st.key);
        if (pending || st.effectiveManualSnapshot || autoExpandActive) {
          nextExpanded[st.key] = true;
          newlyOpenedKey = st.key;
          expandedChanged = true;
        }
      } else if (prevLive && !st.isLiveActive) {
        // Transition: live -> paused/expired/unavailable -> auto-collapse!
        this._stopPendingOpen.delete(st.key);
        if (nextExpanded[st.key]) {
          nextExpanded[st.key] = false;
          expandedChanged = true;
        }
        if (this._stopListExpanded[st.key]) {
          this._stopListExpanded = { ...this._stopListExpanded, [st.key]: false };
        }
      } else if (!st.isLiveActive && nextExpanded[st.key]) {
        nextExpanded[st.key] = false;
        expandedChanged = true;
      }

      this._stopPrevLive.set(st.key, st.isLiveActive);
    }

    if (exclusive && newlyOpenedKey) {
      for (const stopCfg of stops) {
        if (stopCfg.entity !== newlyOpenedKey && nextExpanded[stopCfg.entity]) {
          nextExpanded[stopCfg.entity] = false;
          expandedChanged = true;
        }
      }
    }

    if (expandedChanged) {
      this._stopExpanded = nextExpanded;
    }
  }

  private _showNotice(message: string): void {
    this._notice = message;
    if (this._noticeTimer !== undefined) {
      window.clearTimeout(this._noticeTimer);
    }
    this._noticeTimer = window.setTimeout(() => {
      this._notice = null;
      this._noticeTimer = undefined;
    }, 4000);
  }

  private _showStopNotice(stopKey: string, message: string): void {
    this._stopNotice = { ...this._stopNotice, [stopKey]: message };
    const prevTimer = this._stopNoticeTimers.get(stopKey);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
    }
    const timer = window.setTimeout(() => {
      this._stopNotice = { ...this._stopNotice, [stopKey]: null };
      this._stopNoticeTimers.delete(stopKey);
    }, 4000);
    this._stopNoticeTimers.set(stopKey, timer);
  }

  private async _triggerRefresh(ev?: Event): Promise<void> {
    ev?.stopPropagation();
    if (!this.hass || !this._config || this._refreshing) return;

    const singleStop = resolveConfiguredStops(this._config)[0];
    const buttonEntity = findRefreshButtonForEntity(
      this.hass,
      singleStop?.entity ?? this._config.entity,
      singleStop?.refresh_entity ?? this._config.refresh_entity,
    );
    if (!buttonEntity) {
      this._showNotice(localize(this.hass, "no_refresh_button"));
      return;
    }

    this._refreshing = true;
    this._notice = null;
    try {
      await this.hass.callService("button", "press", undefined, {
        entity_id: buttonEntity,
      });
      this._nowMs = Date.now();
    } catch (err: unknown) {
      this._showNotice(formatServiceError(this.hass, err));
    } finally {
      if (this._refreshTimer !== undefined) {
        window.clearTimeout(this._refreshTimer);
      }
      this._refreshTimer = window.setTimeout(() => {
        this._refreshing = false;
        this._refreshTimer = undefined;
      }, 450);
    }
  }

  private async _triggerStopRefresh(
    stopState: ComputedStopState,
    openOnData: boolean,
    ev?: Event,
  ): Promise<void> {
    ev?.stopPropagation();
    const stopKey = stopState.key;
    if (!this.hass || !this._config || this._stopRefreshing[stopKey]) return;

    if (!stopState.refreshButton) {
      this._showStopNotice(stopKey, localize(this.hass, "no_refresh_button"));
      return;
    }

    if (openOnData) {
      this._stopPendingOpen.add(stopKey);
    }
    this._stopRefreshing = { ...this._stopRefreshing, [stopKey]: true };
    this._stopNotice = { ...this._stopNotice, [stopKey]: null };
    try {
      await this.hass.callService("button", "press", undefined, {
        entity_id: stopState.refreshButton,
      });
      this._nowMs = Date.now();
    } catch (err: unknown) {
      this._stopPendingOpen.delete(stopKey);
      this._showStopNotice(stopKey, formatServiceError(this.hass, err));
    } finally {
      const prevTimer = this._stopRefreshTimers.get(stopKey);
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }
      const timer = window.setTimeout(() => {
        this._stopRefreshing = { ...this._stopRefreshing, [stopKey]: false };
        this._stopRefreshTimers.delete(stopKey);
      }, 450);
      this._stopRefreshTimers.set(stopKey, timer);
    }
  }

  private _handleStopToggleClick(stopState: ComputedStopState): void {
    if (!this._config) return;
    const stopKey = stopState.key;

    if (!stopState.isLiveActive) {
      // Paused / expired / unavailable: tap queries on-demand (if tap_to_refresh is enabled)
      if (this._config.tap_to_refresh && stopState.refreshButton) {
        void this._triggerStopRefresh(stopState, true);
      }
      return;
    }

    // Live/valid stop: toggle expand/collapse locally WITHOUT triggering refresh or burning cooldown
    const currentlyOpen = Boolean(this._stopExpanded[stopKey]);
    if (currentlyOpen) {
      this._stopExpanded = { ...this._stopExpanded, [stopKey]: false };
      return;
    }

    if (this._config.accordion) {
      const next: Record<string, boolean> = {};
      for (const s of resolveConfiguredStops(this._config)) {
        next[s.entity] = s.entity === stopKey;
      }
      this._stopExpanded = next;
    } else {
      this._stopExpanded = { ...this._stopExpanded, [stopKey]: true };
    }
  }

  private _handleStopFooterClick(stopState: ComputedStopState, ev: Event): void {
    if (!this._config?.tap_to_refresh) return;
    if (this._isInteractiveChildTarget(ev)) return;
    ev.stopPropagation();
    if (stopState.refreshButton) {
      void this._triggerStopRefresh(stopState, false, ev);
    }
  }

  private _toggleStopListExpanded(stopKey: string, ev: Event): void {
    ev.stopPropagation();
    this._stopListExpanded = {
      ...this._stopListExpanded,
      [stopKey]: !this._stopListExpanded[stopKey],
    };
  }

  private _isInteractiveChildTarget(ev: Event): boolean {
    const current = ev.currentTarget;
    const selector = 'a, button, input, select, textarea, [role="button"]';
    const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
    if (path.length > 0) {
      for (const node of path) {
        if (node === current) return false;
        if (node instanceof Element && node.matches(selector)) {
          return true;
        }
      }
      return false;
    }
    const target = ev.target;
    if (!(target instanceof Element) || target === current) return false;
    const interactive = target.closest(selector);
    return Boolean(interactive && interactive !== current);
  }

  private _handleRefreshZoneClick(ev: Event): void {
    if (!this._config?.tap_to_refresh) return;
    if (this._isInteractiveChildTarget(ev)) return;
    ev.stopPropagation();
    const singleStop = resolveConfiguredStops(this._config)[0];
    const buttonEntity = findRefreshButtonForEntity(
      this.hass,
      singleStop?.entity ?? this._config.entity,
      singleStop?.refresh_entity ?? this._config.refresh_entity,
    );
    if (buttonEntity) {
      void this._triggerRefresh(ev);
    }
  }

  private _handleRefreshZoneKeyDown(ev: KeyboardEvent): void {
    if (!this._config?.tap_to_refresh) return;
    if (this._isInteractiveChildTarget(ev)) return;
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      ev.stopPropagation();
      const singleStop = resolveConfiguredStops(this._config)[0];
      const buttonEntity = findRefreshButtonForEntity(
        this.hass,
        singleStop?.entity ?? this._config.entity,
        singleStop?.refresh_entity ?? this._config.refresh_entity,
      );
      if (buttonEntity) {
        void this._triggerRefresh();
      }
    }
  }

  private _toggleExpanded(ev: Event): void {
    ev.stopPropagation();
    this._expanded = !this._expanded;
  }

  private _renderArrivalRow(arrival: TitsaArrival, locale: string, openLineUrl: boolean) {
    const minutes = computeLiveMinutes(arrival, this._nowMs);
    const lineCode = normalizeLineCode(String(arrival.line));
    const isNight = isNightLine(lineCode);
    const dest = formatDestination(arrival.destination || "");
    const routeName =
      this._config?.show_route_name && arrival.line_name
        ? formatDestination(arrival.line_name)
        : "";
    const clock = this._config?.show_arrival_time
      ? formatClockTime(arrival.estimated_arrival, locale)
      : "";

    let etaClass = "eta-badge";
    let etaText = `${arrival.is_approximate ? ">" : ""}${minutes} ${localize(this.hass, "min_short")}`;
    if (minutes <= 0) {
      etaClass = "eta-badge now";
      etaText = localize(this.hass, "now");
    } else if (minutes <= 5) {
      etaClass = "eta-badge imminent";
    }

    const rowContent = html`
      <span class="line-pill ${isNight ? "night" : ""}">${lineCode}</span>
      <div class="dest-col">
        <div class="destination" title=${dest || nothing}>${dest}</div>
        ${routeName
          ? html`<div class="route-sub" title=${routeName || nothing}>${routeName}</div>`
          : nothing}
      </div>
      <div class="eta-col">
        <span class=${etaClass}>${etaText}</span>
        ${clock ? html`<span class="eta-clock">${clock}</span>` : nothing}
      </div>
    `;

    if (!openLineUrl) {
      return html`<li class="arrival-row static">${rowContent}</li>`;
    }

    const lineUrl = buildTitsaLineUrl(arrival.line);
    const ariaLabel = dest
      ? localize(this.hass, "open_line_aria", {
          line: lineCode,
          destination: dest,
          eta: etaText,
        })
      : localize(this.hass, "open_line_aria_no_dest", {
          line: lineCode,
          eta: etaText,
        });
    const tooltip = localize(this.hass, "open_line_tooltip", { line: lineCode });

    return html`
      <li class="arrival-row">
        <a
          class="arrival-link"
          href=${lineUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label=${ariaLabel}
          title=${tooltip}
        >
          ${rowContent}
          <ha-icon class="row-chevron" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
        </a>
      </li>
    `;
  }

  private _renderPeekStrip(arrivals: TitsaArrival[]) {
    if (arrivals.length === 0) {
      return html`
        <div class="peek-strip">
          <span class="peek-empty">${localize(this.hass, "empty_title")}</span>
        </div>
      `;
    }

    const shown = arrivals.slice(0, MAX_PEEK_CHIPS);
    const overflow = Math.max(0, arrivals.length - shown.length);

    return html`
      <div class="peek-strip">
        ${shown.map((arrival) => {
          const minutes = computeLiveMinutes(arrival, this._nowMs);
          const lineCode = normalizeLineCode(String(arrival.line));
          const isNight = isNightLine(lineCode);
          let etaKind = "";
          let etaText = `${arrival.is_approximate ? ">" : ""}${minutes} ${localize(this.hass, "min_short")}`;
          if (minutes <= 0) {
            etaKind = "now";
            etaText = localize(this.hass, "now");
          } else if (minutes <= 5) {
            etaKind = "imminent";
          }
          return html`
            <span class="peek-chip">
              <span class="peek-line ${isNight ? "night" : ""}">${lineCode}</span>
              <span class="peek-eta ${etaKind}">${etaText}</span>
            </span>
          `;
        })}
        ${overflow > 0 ? html`<span class="peek-more">+${overflow}</span>` : nothing}
      </div>
    `;
  }

  private _renderMultiStopCard(
    stops: TitsaStopEntryConfig[],
    locale: string,
    themeClass: string,
  ) {
    if (!this._config) return nothing;
    const style = this._config.style ?? "marquesina";
    const openLineUrl = this._config.open_line_url !== false;
    const tapToRefresh = Boolean(this._config.tap_to_refresh);
    const compact = Boolean(this._config.compact);
    const showHeader = this._shouldShowMultiHeader();

    const computedStops = stops.map((s) => this._computeStopState(s, locale, true));
    const activeCount = computedStops.filter((s) => s.isLiveActive).length;
    const pausedCount = computedStops.length - activeCount;

    let summaryText: string;
    if (activeCount === computedStops.length) {
      summaryText = localize(this.hass, "multi_summary_active", { count: computedStops.length });
    } else if (activeCount === 0) {
      summaryText = localize(this.hass, "multi_summary_paused", { count: computedStops.length });
    } else {
      summaryText = localize(
        this.hass,
        activeCount === 1 ? "multi_summary_mixed" : "multi_summary_mixed_plural",
        { active: activeCount, paused: pausedCount },
      );
    }

    const globalTitle =
      this._config.title?.trim() || localize(this.hass, "multi_default_title");

    return html`
      <ha-card class=${themeClass}>
        ${showHeader
          ? html`
              <div class="header ${style}">
                <div class="header-left">
                  <div class="bus-emblem">
                    <ha-icon icon="mdi:bus"></ha-icon>
                  </div>
                  <div class="title-group">
                    <h2 class="stop-title" title=${globalTitle}>${globalTitle}</h2>
                    <div class="multi-summary">${summaryText}</div>
                  </div>
                </div>
              </div>
            `
          : nothing}

        <div class="stops-list ${compact ? "compact" : ""}">
          ${computedStops.map((st, idx) => {
            const isOpen = Boolean(this._stopExpanded[st.key]) && st.isLiveActive;
            const isRefreshing = Boolean(this._stopRefreshing[st.key]);
            const notice = this._stopNotice[st.key];
            const listExpanded = Boolean(this._stopListExpanded[st.key]);
            const visibleArrivals = listExpanded
              ? st.arrivals
              : st.arrivals.slice(0, st.maxVisible);
            const hiddenCount = st.isLiveActive
              ? Math.max(0, st.arrivals.length - st.maxVisible)
              : 0;
            const canTapStopRefresh = Boolean(tapToRefresh && st.refreshButton);
            const canToggleOrQuery = st.isLiveActive || canTapStopRefresh;
            const panelId = `titsa-stop-panel-${idx}`;

            let dotClass = "";
            if (st.isLiveActive) dotClass = "live";
            else if (!st.entityObj || st.isUnavailable) dotClass = "warning";

            let statusChip: TemplateResult | typeof nothing = nothing;
            if (isRefreshing) {
              statusChip = html`
                <span class="stop-status-chip">${localize(this.hass, "stop_checking")}</span>
              `;
            } else if (!st.entityObj) {
              statusChip = html`
                <span class="stop-status-chip warning">
                  ${localize(this.hass, "stop_missing_short")}
                </span>
              `;
            } else if (st.isUnavailable) {
              statusChip = html`
                <span class="stop-status-chip warning">
                  ${localize(this.hass, "stop_unavailable_short")}
                </span>
              `;
            } else if (!st.isLiveActive) {
              statusChip = canTapStopRefresh
                ? html`
                    <span class="stop-status-chip action">
                      <ha-icon icon="mdi:pause-circle-outline" aria-hidden="true"></ha-icon>
                      <span>${localize(this.hass, "stop_tap_to_check")}</span>
                    </span>
                  `
                : html`
                    <span class="stop-status-chip">
                      <ha-icon icon="mdi:pause-circle-outline" aria-hidden="true"></ha-icon>
                      <span>${localize(this.hass, "stop_paused_short")}</span>
                    </span>
                  `;
            }

            let toggleAria: string;
            if (!st.isLiveActive) {
              toggleAria = localize(this.hass, "stop_toggle_aria_paused", { stop: st.title });
            } else if (isOpen) {
              toggleAria = localize(this.hass, "stop_toggle_aria_expanded", { stop: st.title });
            } else if (st.arrivals.length > 0) {
              toggleAria = localize(this.hass, "stop_toggle_aria_collapsed", {
                stop: st.title,
                count: st.arrivals.length,
              });
            } else {
              toggleAria = localize(this.hass, "stop_toggle_aria_collapsed_empty", {
                stop: st.title,
              });
            }

            const showStopFooter =
              this._config?.show_footer !== false &&
              st.isLiveActive &&
              (Boolean(st.lastUpdateClock) || hiddenCount > 0 || st.effectiveManualSnapshot);

            return html`
              <section class="stop-section ${isOpen ? "expanded" : ""}">
                <div class="stop-row-header">
                  <button
                    type="button"
                    class="stop-toggle"
                    aria-expanded=${isOpen ? "true" : "false"}
                    aria-controls=${isOpen ? panelId : nothing}
                    aria-label=${toggleAria}
                    ?disabled=${!canToggleOrQuery}
                    @click=${() => this._handleStopToggleClick(st)}
                  >
                    <div class="stop-toggle-main">
                      <span class="stop-status-dot ${dotClass}" aria-hidden="true"></span>
                      <div class="stop-row-heading">
                        <span class="stop-row-title" title=${st.title}>${st.title}</span>
                        ${st.stopId
                          ? html`<span class="stop-row-code">#${st.stopId}</span>`
                          : nothing}
                      </div>
                      ${statusChip}
                      <ha-icon
                        class="stop-chevron ${isOpen ? "open" : ""}"
                        icon="mdi:chevron-down"
                        aria-hidden="true"
                      ></ha-icon>
                    </div>
                    ${!isOpen && st.isLiveActive ? this._renderPeekStrip(st.arrivals) : nothing}
                  </button>

                  ${st.refreshButton
                    ? html`
                        <button
                          type="button"
                          class="stop-refresh-btn ${isRefreshing ? "spinning" : ""}"
                          aria-label=${localize(this.hass, "refresh_stop", { stop: st.title })}
                          title=${localize(this.hass, "refresh_stop", { stop: st.title })}
                          ?disabled=${isRefreshing}
                          @click=${(ev: Event) =>
                            void this._triggerStopRefresh(st, !st.isLiveActive, ev)}
                        >
                          <ha-icon icon="mdi:refresh"></ha-icon>
                        </button>
                      `
                    : nothing}
                </div>

                ${notice
                  ? html`
                      <div class="notice" role="status">
                        <ha-icon icon="mdi:clock-alert-outline"></ha-icon>
                        <span>${notice}</span>
                      </div>
                    `
                  : nothing}

                ${isOpen
                  ? html`
                      <div id=${panelId} class="stop-panel">
                        ${st.arrivals.length > 0
                          ? html`
                              <ul class="arrivals ${compact ? "compact" : ""}">
                                ${visibleArrivals.map((arrival) =>
                                  this._renderArrivalRow(arrival, locale, openLineUrl),
                                )}
                              </ul>
                            `
                          : html`
                              <div class="state-box stop-empty">
                                <ha-icon icon="mdi:bus-clock"></ha-icon>
                                <div class="state-title">${localize(this.hass, "empty_title")}</div>
                              </div>
                            `}

                        ${showStopFooter
                          ? html`
                              <div
                                class="footer ${canTapStopRefresh ? "refresh-zone" : ""}"
                                @click=${canTapStopRefresh
                                  ? (ev: Event) => this._handleStopFooterClick(st, ev)
                                  : nothing}
                              >
                                <div class="footer-left">
                                  ${st.lastUpdateClock
                                    ? html`<span
                                        >${localize(this.hass, "updated_at")}
                                        ${st.lastUpdateClock}</span
                                      >`
                                    : nothing}
                                  ${st.effectiveManualSnapshot
                                    ? html`<span class="manual-tag"
                                        >${localize(this.hass, "manual_badge")}</span
                                      >`
                                    : nothing}
                                </div>
                                ${hiddenCount > 0
                                  ? html`
                                      <button
                                        type="button"
                                        class="expand-btn"
                                        @click=${(ev: Event) =>
                                          this._toggleStopListExpanded(st.key, ev)}
                                      >
                                        ${listExpanded
                                          ? localize(this.hass, "show_less")
                                          : localize(this.hass, "show_more", {
                                              count: hiddenCount,
                                            })}
                                      </button>
                                    `
                                  : nothing}
                              </div>
                            `
                          : nothing}
                      </div>
                    `
                  : nothing}
              </section>
            `;
          })}
        </div>
      </ha-card>
    `;
  }

  protected render() {
    if (!this._config) return nothing;

    syncCustomCardMetadata(this.hass);
    const locale = resolveLocale(this.hass);
    const themeClass =
      this.hass?.themes?.darkMode === true
        ? "dark"
        : this.hass?.themes?.darkMode === false
          ? "light"
          : "";

    const stops = resolveConfiguredStops(this._config);
    if (stops.length > 1) {
      return this._renderMultiStopCard(stops, locale, themeClass);
    }

    const singleStop: TitsaStopEntryConfig = stops[0] ?? { entity: "" };
    const st = this._computeStopState(singleStop, locale, false);
    const style = this._config.style ?? "marquesina";
    const canTapRefresh = Boolean(this._config.tap_to_refresh && st.refreshButton);
    const openLineUrl = this._config.open_line_url !== false;
    const hasArrivals =
      Boolean(st.entityObj) && !st.isUnavailable && !st.showPausedState && st.arrivals.length > 0;
    const cardTapRefresh = canTapRefresh && !hasArrivals;
    const zoneTapRefresh = canTapRefresh && hasArrivals;
    const compactPaused = Boolean(this._config.collapse_when_paused && st.showPausedState);

    const visibleArrivals = this._expanded ? st.arrivals : st.arrivals.slice(0, st.maxVisible);
    const hiddenCount =
      !st.isUnavailable && !st.showPausedState
        ? Math.max(0, st.arrivals.length - st.maxVisible)
        : 0;

    let bodyContent;
    if (!st.entityObj) {
      bodyContent = html`
        <div
          class="state-box"
          role=${cardTapRefresh ? "button" : nothing}
          tabindex=${cardTapRefresh ? "0" : nothing}
          aria-label=${cardTapRefresh ? localize(this.hass, "refresh") : nothing}
          @click=${cardTapRefresh ? this._handleRefreshZoneClick : nothing}
          @keydown=${cardTapRefresh ? this._handleRefreshZoneKeyDown : nothing}
        >
          <ha-icon icon="mdi:bus-alert"></ha-icon>
          <div class="state-title">${localize(this.hass, "entity_missing_title")}</div>
          <div class="state-subtitle">${localize(this.hass, "entity_missing_subtitle")}</div>
        </div>
      `;
    } else if (st.isUnavailable) {
      bodyContent = html`
        <div class="state-box">
          <ha-icon icon="mdi:cloud-off-outline"></ha-icon>
          <div class="state-title">${localize(this.hass, "unavailable_title")}</div>
          <div class="state-subtitle">${localize(this.hass, "unavailable_subtitle")}</div>
          ${st.refreshButton
            ? html`
                <button
                  type="button"
                  class="cta-btn"
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                  <span>${localize(this.hass, "check_now")}</span>
                </button>
              `
            : nothing}
        </div>
      `;
    } else if (compactPaused) {
      bodyContent = nothing;
    } else if (st.showPausedState) {
      bodyContent = html`
        <div class="state-box paused">
          <ha-icon icon="mdi:pause-circle-outline"></ha-icon>
          <div class="state-title">${localize(this.hass, "paused_title")}</div>
          <div class="state-subtitle">${localize(this.hass, "paused_subtitle")}</div>
          ${st.refreshButton
            ? html`
                <button
                  type="button"
                  class="cta-btn"
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                  <span>${localize(this.hass, "check_now")}</span>
                </button>
              `
            : nothing}
        </div>
      `;
    } else if (st.arrivals.length === 0) {
      bodyContent = html`
        <div
          class="state-box"
          role=${cardTapRefresh ? "button" : nothing}
          tabindex=${cardTapRefresh ? "0" : nothing}
          aria-label=${cardTapRefresh ? localize(this.hass, "refresh") : nothing}
          @click=${cardTapRefresh ? this._handleRefreshZoneClick : nothing}
          @keydown=${cardTapRefresh ? this._handleRefreshZoneKeyDown : nothing}
        >
          <ha-icon icon="mdi:bus-clock"></ha-icon>
          <div class="state-title">${localize(this.hass, "empty_title")}</div>
          <div class="state-subtitle">${localize(this.hass, "empty_subtitle")}</div>
        </div>
      `;
    } else {
      bodyContent = html`
        <ul class="arrivals ${this._config.compact ? "compact" : ""}">
          ${visibleArrivals.map((arrival) => this._renderArrivalRow(arrival, locale, openLineUrl))}
        </ul>
      `;
    }

    const showFooter =
      !compactPaused &&
      this._config.show_footer !== false &&
      Boolean(st.entityObj) &&
      !st.isUnavailable &&
      (Boolean(st.lastUpdateClock) || hiddenCount > 0 || st.effectiveManualSnapshot);

    const cardClasses = [cardTapRefresh ? "card-interactive" : "", themeClass]
      .filter(Boolean)
      .join(" ");

    return html`
      <ha-card
        class=${cardClasses}
        @click=${cardTapRefresh ? this._handleRefreshZoneClick : nothing}
      >
        <div
          class="header ${style} ${canTapRefresh ? "refresh-zone" : ""} ${compactPaused
            ? "compact-paused"
            : ""}"
          @click=${zoneTapRefresh ? this._handleRefreshZoneClick : nothing}
        >
          <div class="header-left">
            <div class="bus-emblem">
              <ha-icon icon="mdi:bus"></ha-icon>
            </div>
            <div class="title-group">
              <h2 class="stop-title" title=${st.title}>${st.title}</h2>
              ${st.stopId || compactPaused
                ? html`
                    <div class="stop-meta">
                      ${st.stopId
                        ? html`<span class="stop-code-chip">#${st.stopId}</span>`
                        : nothing}
                      ${compactPaused
                        ? html`<span class="paused-hint"
                            >${canTapRefresh
                              ? localize(this.hass, "paused_compact_hint")
                              : localize(this.hass, "paused_title")}</span
                          >`
                        : html`<span>TITSA</span>`}
                    </div>
                  `
                : nothing}
            </div>
          </div>

          ${st.refreshButton
            ? html`
                <button
                  type="button"
                  class="refresh-btn ${this._refreshing ? "spinning" : ""}"
                  aria-label=${localize(this.hass, "refresh")}
                  title=${localize(this.hass, "refresh")}
                  ?disabled=${this._refreshing}
                  @click=${this._triggerRefresh}
                >
                  <ha-icon icon="mdi:refresh"></ha-icon>
                </button>
              `
            : nothing}
        </div>

        ${this._notice
          ? html`
              <div class="notice" role="status">
                <ha-icon icon="mdi:clock-alert-outline"></ha-icon>
                <span>${this._notice}</span>
              </div>
            `
          : nothing}

        ${bodyContent}

        ${showFooter
          ? html`
              <div
                class="footer ${canTapRefresh ? "refresh-zone" : ""}"
                @click=${zoneTapRefresh ? this._handleRefreshZoneClick : nothing}
              >
                <div class="footer-left">
                  ${st.lastUpdateClock
                    ? html`<span
                        >${localize(this.hass, "updated_at")} ${st.lastUpdateClock}</span
                      >`
                    : nothing}
                  ${st.effectiveManualSnapshot
                    ? html`<span class="manual-tag">${localize(this.hass, "manual_badge")}</span>`
                    : nothing}
                </div>
                ${hiddenCount > 0
                  ? html`
                      <button type="button" class="expand-btn" @click=${this._toggleExpanded}>
                        ${this._expanded
                          ? localize(this.hass, "show_less")
                          : localize(this.hass, "show_more", { count: hiddenCount })}
                      </button>
                    `
                  : nothing}
              </div>
            `
          : nothing}
      </ha-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "ha-titsa-card": HaTitsaCard;
  }
}
