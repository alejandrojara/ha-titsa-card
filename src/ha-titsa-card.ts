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
  computeManualSnapshotCountdown,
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
import type { ManualSnapshotCountdown } from "./utils";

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
const PENDING_OPEN_TTL_MS = 15_000;
const EXPIRING_SOON_SECONDS = 30;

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
  manualCountdown: ManualSnapshotCountdown | null;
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

  private _resolvedStops: TitsaStopEntryConfig[] = [];
  private _stopPrevLive = new Map<string, boolean>();
  private _stopPendingOpen = new Map<string, number>();
  private _stopManualRefreshedAt = new Map<string, number>();
  private _lastSyncedLocale?: string;
  private _tickTimer?: number;
  private _countdownTimer?: number;
  private _noticeTimer?: number;
  private _refreshTimer?: number;
  private _stopNoticeTimers = new Map<string, number>();
  private _stopRefreshTimers = new Map<string, number>();
  private _hasActiveManualSnapshot = false;

  private _handleVisibilityChange = (): void => {
    if (typeof document === "undefined") return;
    if (document.hidden) {
      this._stopTickTimers();
    } else {
      this._nowMs = Date.now();
      this._startBaseTickTimer();
      this._syncCountdownTimer();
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

    const prevKeys = this._resolvedStops.map((s) => s.entity);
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
    const nextStops = resolveConfiguredStops(nextConfig);
    const nextKeySet = new Set(nextStops.map((s) => s.entity));

    // Prune state and timers for removed stops cleanly without mutating reactive maps in place
    let removedAny = false;
    const nextExpanded = { ...this._stopExpanded };
    const nextListExpanded = { ...this._stopListExpanded };
    const nextRefreshing = { ...this._stopRefreshing };
    const nextNotice = { ...this._stopNotice };
    for (const oldKey of prevKeys) {
      if (!nextKeySet.has(oldKey)) {
        removedAny = true;
        this._stopPrevLive.delete(oldKey);
        this._stopPendingOpen.delete(oldKey);
        this._stopManualRefreshedAt.delete(oldKey);
        const nTimer = this._stopNoticeTimers.get(oldKey);
        if (nTimer !== undefined) {
          window.clearTimeout(nTimer);
          this._stopNoticeTimers.delete(oldKey);
        }
        const rTimer = this._stopRefreshTimers.get(oldKey);
        if (rTimer !== undefined) {
          window.clearTimeout(rTimer);
          this._stopRefreshTimers.delete(oldKey);
        }
        delete nextExpanded[oldKey];
        delete nextListExpanded[oldKey];
        delete nextRefreshing[oldKey];
        delete nextNotice[oldKey];
      }
    }
    if (removedAny) {
      this._stopExpanded = nextExpanded;
      this._stopListExpanded = nextListExpanded;
      this._stopRefreshing = nextRefreshing;
      this._stopNotice = nextNotice;
    }

    this._resolvedStops = nextStops;
    this._config = nextConfig;
  }

  private _startBaseTickTimer(): void {
    if (this._tickTimer !== undefined) return;
    if (typeof document !== "undefined" && document.hidden) return;
    this._tickTimer = window.setInterval(() => {
      this._nowMs = Date.now();
    }, 15_000);
  }

  private _stopTickTimers(): void {
    if (this._tickTimer !== undefined) {
      window.clearInterval(this._tickTimer);
      this._tickTimer = undefined;
    }
    if (this._countdownTimer !== undefined) {
      window.clearInterval(this._countdownTimer);
      this._countdownTimer = undefined;
    }
  }

  /**
   * Run a 1-second tick ONLY while at least one stop has an active manual snapshot
   * and the tab is visible; stop immediately once all manual snapshots expire.
   */
  private _syncCountdownTimer(): void {
    const isHidden = typeof document !== "undefined" && document.hidden;
    const needsSecondTick = this.isConnected && !isHidden && this._hasActiveManualSnapshot;
    if (needsSecondTick && this._countdownTimer === undefined) {
      this._countdownTimer = window.setInterval(() => {
        this._nowMs = Date.now();
      }, 1_000);
    } else if (!needsSecondTick && this._countdownTimer !== undefined) {
      window.clearInterval(this._countdownTimer);
      this._countdownTimer = undefined;
    }
  }

  public connectedCallback(): void {
    super.connectedCallback();
    this._nowMs = Date.now();
    this._startBaseTickTimer();
    this._syncCountdownTimer();
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this._handleVisibilityChange);
    }
  }

  public disconnectedCallback(): void {
    super.disconnectedCallback();
    this._stopTickTimers();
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

  /**
   * Skip unrelated Home Assistant state updates so the card only re-renders when
   * one of its configured TITSA entities, refresh buttons, locale, theme, or own state changes.
   */
  protected shouldUpdate(changedProperties: PropertyValues): boolean {
    if (changedProperties.size === 1 && changedProperties.has("hass")) {
      const oldHass = changedProperties.get("hass") as HomeAssistant | undefined;
      const newHass = this.hass;
      if (!oldHass || !newHass) return true;
      if (oldHass.themes?.darkMode !== newHass.themes?.darkMode) return true;
      if (resolveLocale(oldHass) !== resolveLocale(newHass)) return true;

      if (this._resolvedStops.length === 0) {
        return true;
      }

      const isMulti = this._resolvedStops.length > 1;
      for (const stopCfg of this._resolvedStops) {
        const id = stopCfg.entity;
        if (oldHass.states[id] !== newHass.states[id]) return true;
        if (oldHass.entities?.[id] !== newHass.entities?.[id]) return true;
        const overrideBtn =
          stopCfg.refresh_entity ?? (!isMulti ? this._config?.refresh_entity : undefined);
        const oldBtn = findRefreshButtonForEntity(oldHass, id, overrideBtn);
        const newBtn = findRefreshButtonForEntity(newHass, id, overrideBtn);
        if (oldBtn !== newBtn) return true;
        if (newBtn && oldHass.states[newBtn] !== newHass.states[newBtn]) return true;
      }
      return false;
    }
    return true;
  }

  protected willUpdate(changedProperties: PropertyValues): void {
    super.willUpdate(changedProperties);
    if (
      changedProperties.has("hass") ||
      changedProperties.has("_config") ||
      changedProperties.has("_nowMs")
    ) {
      this._syncDynamicStates();
    }
  }

  public getCardSize(): number {
    if (!this._config) return 3;
    const stops = this._resolvedStops;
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
      isPaused &&
      isPausedSnapshotStale(attrs.last_estimation, this._nowMs, 4 * 60_000, entityObj?.last_updated);
    const effectiveManualSnapshot = isManualSnapshot && !isStalePausedSnapshot;
    const manualCountdown = effectiveManualSnapshot
      ? computeManualSnapshotCountdown(
          entityObj,
          attrs,
          this._nowMs,
          this._stopManualRefreshedAt.get(stopCfg.entity),
        )
      : null;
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
      manualCountdown,
      showPausedState,
      isLiveActive,
      arrivals,
      maxVisible,
      lastUpdateClock,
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
  private _syncDynamicStates(): void {
    if (!this._config) {
      this._hasActiveManualSnapshot = false;
      this._syncCountdownTimer();
      return;
    }

    const stops = this._resolvedStops;
    const locale = resolveLocale(this.hass);
    const isMulti = stops.length > 1;
    const computed = stops.map((s) => this._computeStopState(s, locale, isMulti));

    let anyManualActive = false;
    for (const st of computed) {
      if (st.effectiveManualSnapshot && st.manualCountdown) {
        anyManualActive = true;
      } else if (!st.effectiveManualSnapshot) {
        this._stopManualRefreshedAt.delete(st.key);
      }
    }
    this._hasActiveManualSnapshot = anyManualActive;
    this._syncCountdownTimer();

    if (!isMulti) return;

    const autoExpandActive = this._config.auto_expand_active !== false;
    const exclusive = Boolean(this._config.accordion);
    const nextExpanded: Record<string, boolean> = { ...this._stopExpanded };
    let expandedChanged = false;
    let newlyOpenedKey: string | null = null;
    let anyOpenOnInit = Object.values(nextExpanded).some(Boolean);

    for (const st of computed) {
      const prevLive = this._stopPrevLive.get(st.key);

      // Expire stale pending-open markers (e.g. if a manual refresh never brought live data)
      const pendingTs = this._stopPendingOpen.get(st.key);
      const hasFreshPending =
        pendingTs !== undefined && this._nowMs - pendingTs <= PENDING_OPEN_TTL_MS;
      if (pendingTs !== undefined && !hasFreshPending) {
        this._stopPendingOpen.delete(st.key);
      }

      if (prevLive === undefined) {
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
        this._stopPendingOpen.delete(st.key);
        if (hasFreshPending || st.effectiveManualSnapshot || autoExpandActive) {
          nextExpanded[st.key] = true;
          newlyOpenedKey = st.key;
          expandedChanged = true;
        }
      } else if (prevLive && !st.isLiveActive) {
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

    // Enforce exclusive accordion both on new open and when toggled dynamically in editor
    if (exclusive) {
      let keptKey = newlyOpenedKey;
      for (const st of computed) {
        if (!nextExpanded[st.key]) continue;
        if (!keptKey) {
          keptKey = st.key;
        } else if (st.key !== keptKey) {
          nextExpanded[st.key] = false;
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

    const singleStop = this._resolvedStops[0];
    const entityId = singleStop?.entity ?? this._config.entity;
    const buttonEntity = findRefreshButtonForEntity(
      this.hass,
      entityId,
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
      const now = Date.now();
      if (entityId) {
        this._stopManualRefreshedAt.set(entityId, now);
      }
      this._nowMs = now;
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
      this._stopPendingOpen.set(stopKey, Date.now());
    }
    this._stopRefreshing = { ...this._stopRefreshing, [stopKey]: true };
    this._stopNotice = { ...this._stopNotice, [stopKey]: null };
    try {
      await this.hass.callService("button", "press", undefined, {
        entity_id: stopState.refreshButton,
      });
      const now = Date.now();
      this._stopManualRefreshedAt.set(stopKey, now);
      this._nowMs = now;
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
      if (this._config.tap_to_refresh && stopState.refreshButton) {
        void this._triggerStopRefresh(stopState, true);
      }
      return;
    }

    const currentlyOpen = Boolean(this._stopExpanded[stopKey]);
    if (currentlyOpen) {
      this._stopExpanded = { ...this._stopExpanded, [stopKey]: false };
      return;
    }

    if (this._config.accordion) {
      const next: Record<string, boolean> = {};
      for (const s of this._resolvedStops) {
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
    const singleStop = this._resolvedStops[0];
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
      const singleStop = this._resolvedStops[0];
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

  private _renderManualTag(countdown: ManualSnapshotCountdown | null) {
    const isExpiring =
      countdown !== null && countdown.remainingSeconds <= EXPIRING_SOON_SECONDS;
    const label = countdown
      ? `${localize(this.hass, "manual_badge")} · ${countdown.formatted}`
      : localize(this.hass, "manual_badge");
    const tooltip = localize(this.hass, "manual_countdown_tooltip");
    return html`<span
      class="manual-tag ${isExpiring ? "expiring" : ""}"
      title=${tooltip}
      >${label}</span
    >`;
  }

  private _renderTtlBar(countdown: ManualSnapshotCountdown | null) {
    if (!countdown) return nothing;
    const pct = (countdown.ratio * 100).toFixed(2);
    const isExpiring = countdown.remainingSeconds <= EXPIRING_SOON_SECONDS;
    return html`
      <div class="ttl-track" aria-hidden="true">
        <div
          class="ttl-bar ${isExpiring ? "expiring" : ""}"
          style="width: ${pct}%"
        ></div>
      </div>
    `;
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
            } else if (!isOpen && st.effectiveManualSnapshot && st.manualCountdown) {
              const expiring = st.manualCountdown.remainingSeconds <= EXPIRING_SOON_SECONDS;
              statusChip = html`
                <span
                  class="stop-status-chip manual ${expiring ? "expiring" : ""}"
                  title=${localize(this.hass, "manual_countdown_tooltip")}
                >
                  ${st.manualCountdown.formatted}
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
                                    ? this._renderManualTag(st.manualCountdown)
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

                ${st.effectiveManualSnapshot ? this._renderTtlBar(st.manualCountdown) : nothing}
              </section>
            `;
          })}
        </div>
      </ha-card>
    `;
  }

  protected render() {
    if (!this._config) return nothing;

    const locale = resolveLocale(this.hass);
    if (locale !== this._lastSyncedLocale) {
      syncCustomCardMetadata(this.hass);
      this._lastSyncedLocale = locale;
    }

    const themeClass =
      this.hass?.themes?.darkMode === true
        ? "dark"
        : this.hass?.themes?.darkMode === false
          ? "light"
          : "";

    const stops = this._resolvedStops;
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
                    ? this._renderManualTag(st.manualCountdown)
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

        ${!compactPaused && st.effectiveManualSnapshot
          ? this._renderTtlBar(st.manualCountdown)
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
