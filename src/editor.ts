import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { localize, syncCustomCardMetadata } from "./localize";
import type {
  HomeAssistant,
  TitsaCardConfig,
  TitsaSensorAttributes,
  TitsaStopEntryConfig,
} from "./types";
import {
  getAvailableLinesForEntities,
  normalizeLineCode,
  resolveConfiguredStops,
} from "./utils";

interface HaFormSchemaItem {
  name: string;
  required?: boolean;
  selector: Record<string, unknown>;
}

function hasPerStopOverride(entry: TitsaStopEntryConfig): boolean {
  return Boolean(
    entry.title ||
      entry.refresh_entity ||
      entry.max_arrivals !== undefined ||
      (entry.lines && entry.lines.length > 0),
  );
}

@customElement("ha-titsa-card-editor")
export class HaTitsaCardEditor extends LitElement {
  @property({ attribute: false }) public hass?: HomeAssistant;
  @state() private _config?: TitsaCardConfig;
  @state() private _dragIndex: number | null = null;
  @state() private _dropIndex: number | null = null;

  private _stopOverrides = new Map<string, TitsaStopEntryConfig>();
  private _cachedSchemaKey = "";
  private _cachedSchema: HaFormSchemaItem[] = [];
  private _touchDragActive = false;

  public setConfig(config: TitsaCardConfig): void {
    this._stopOverrides.clear();
    if (Array.isArray(config.entities)) {
      for (const item of config.entities) {
        if (item && typeof item === "object" && typeof item.entity === "string") {
          const id = item.entity.trim();
          if (id && hasPerStopOverride(item)) {
            this._stopOverrides.set(id, { ...item, entity: id });
          }
        }
      }
    }

    this._config = {
      style: "marquesina",
      max_arrivals: 5,
      compact: false,
      show_arrival_time: false,
      show_route_name: false,
      show_footer: true,
      tap_to_refresh: true,
      accordion: false,
      collapse_when_paused: false,
      ...config,
      open_line_url: config.open_line_url !== false,
      auto_expand_active: config.auto_expand_active !== false,
    };
  }

  private _getSelectedEntityIds(): string[] {
    return resolveConfiguredStops(this._config).map((stop) => stop.entity);
  }

  private _getFormData(): Record<string, unknown> {
    if (!this._config) return {};
    return {
      ...this._config,
      entities: this._getSelectedEntityIds(),
    };
  }

  private _buildSchema(): HaFormSchemaItem[] {
    const selectedEntityIds = this._getSelectedEntityIds();
    const isMultiStop = selectedEntityIds.length >= 2;
    const knownLines = new Set<string>(
      getAvailableLinesForEntities(this.hass, selectedEntityIds),
    );
    for (const line of this._config?.lines ?? []) {
      const norm = normalizeLineCode(String(line));
      if (norm) knownLines.add(norm);
    }
    const sortedLines = [...knownLines].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true }),
    );
    const styleMarquesinaLabel = localize(this.hass, "editor_style_marquesina");
    const styleMinimalLabel = localize(this.hass, "editor_style_minimal");
    const cacheKey = [
      isMultiStop ? "multi" : "single",
      styleMarquesinaLabel,
      styleMinimalLabel,
      sortedLines.join(","),
    ].join("|");
    if (cacheKey === this._cachedSchemaKey && this._cachedSchema.length > 0) {
      return this._cachedSchema;
    }

    const lineOptions = sortedLines.map((line) => ({ value: line, label: line }));

    const schema: HaFormSchemaItem[] = [
      {
        name: "entities",
        required: true,
        selector: {
          entity: {
            multiple: true,
            filter: { domain: "sensor", integration: "titsa" },
          },
        },
      },
      {
        name: "style",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              {
                value: "marquesina",
                label: styleMarquesinaLabel,
              },
              {
                value: "minimal",
                label: styleMinimalLabel,
              },
            ],
          },
        },
      },
      {
        name: "title",
        selector: { text: {} },
      },
      {
        name: "max_arrivals",
        selector: {
          number: { min: 1, max: 12, step: 1, mode: "slider" },
        },
      },
      {
        name: "lines",
        selector: {
          select: {
            multiple: true,
            custom_value: true,
            mode: "dropdown",
            options: lineOptions,
          },
        },
      },
      {
        name: "compact",
        selector: { boolean: {} },
      },
      {
        name: "show_arrival_time",
        selector: { boolean: {} },
      },
      {
        name: "show_route_name",
        selector: { boolean: {} },
      },
      {
        name: "show_footer",
        selector: { boolean: {} },
      },
      {
        name: "tap_to_refresh",
        selector: { boolean: {} },
      },
      {
        name: "open_line_url",
        selector: { boolean: {} },
      },
    ];

    if (isMultiStop) {
      schema.push(
        {
          name: "accordion",
          selector: { boolean: {} },
        },
        {
          name: "auto_expand_active",
          selector: { boolean: {} },
        },
      );
    } else {
      schema.push(
        {
          name: "collapse_when_paused",
          selector: { boolean: {} },
        },
        {
          name: "refresh_entity",
          selector: {
            entity: {
              filter: { domain: "button", integration: "titsa" },
            },
          },
        },
      );
    }

    this._cachedSchemaKey = cacheKey;
    this._cachedSchema = schema;
    return schema;
  }

  private _computeLabel = (schema: HaFormSchemaItem): string =>
    localize(this.hass, `editor_${schema.name}`);

  private _emitUpdatedConfig(raw: Record<string, unknown>, selectedIds: string[]): void {
    if (!this._config) return;

    const next: TitsaCardConfig = {
      ...this._config,
      ...raw,
      type: this._config.type || "custom:ha-titsa-card",
    };

    if (selectedIds.length >= 2) {
      delete next.entity;
      delete next.refresh_entity;
      delete next.collapse_when_paused;
      next.entities = selectedIds.map((id) => this._stopOverrides.get(id) ?? id);
    } else {
      const singleId = selectedIds[0] ?? "";
      delete next.accordion;
      delete next.auto_expand_active;
      if (singleId && this._stopOverrides.has(singleId)) {
        delete next.entity;
        next.entities = [this._stopOverrides.get(singleId)!];
      } else {
        delete next.entities;
        next.entity = singleId;
      }
    }

    if (!next.title || !next.title.trim()) {
      delete next.title;
    }
    if (!next.refresh_entity) {
      delete next.refresh_entity;
    }
    if (Array.isArray(next.lines)) {
      const cleaned = [
        ...new Set(next.lines.map((item) => normalizeLineCode(String(item))).filter(Boolean)),
      ];
      if (cleaned.length > 0) {
        next.lines = cleaned;
      } else {
        delete next.lines;
      }
    } else {
      delete next.lines;
    }

    this._config = {
      ...next,
      open_line_url: next.open_line_url !== false,
      auto_expand_active: next.auto_expand_active !== false,
    };
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: next },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _valueChanged(ev: CustomEvent<{ value: Record<string, unknown> }>): void {
    if (!this._config) return;
    const raw = ev.detail.value ?? {};

    let selectedIds: string[];
    if (Array.isArray(raw.entities)) {
      selectedIds = [
        ...new Set(
          raw.entities
            .map((item) =>
              typeof item === "string"
                ? item.trim()
                : item &&
                    typeof item === "object" &&
                    typeof (item as { entity?: unknown }).entity === "string"
                  ? (item as { entity: string }).entity.trim()
                  : "",
            )
            .filter(Boolean),
        ),
      ];
    } else if (typeof raw.entity === "string") {
      selectedIds = raw.entity.trim() ? [raw.entity.trim()] : [];
    } else {
      selectedIds = this._getSelectedEntityIds();
    }

    this._emitUpdatedConfig(raw, selectedIds);
  }

  private _moveStop(fromIndex: number, toIndex: number): void {
    const ids = this._getSelectedEntityIds();
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= ids.length ||
      toIndex >= ids.length
    ) {
      return;
    }
    const reordered = [...ids];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    this._emitUpdatedConfig({}, reordered);
  }

  private _getStopDisplayInfo(entityId: string): { label: string; stopId: string } {
    const override = this._stopOverrides.get(entityId);
    const stateObj = this.hass?.states[entityId];
    const attrs = (stateObj?.attributes ?? {}) as TitsaSensorAttributes;
    const stopId = attrs.stop_id ? String(attrs.stop_id) : "";
    const label =
      override?.title?.trim() ||
      attrs.stop_name ||
      attrs.friendly_name ||
      entityId;
    return { label, stopId };
  }

  private _handleDragStart(index: number, ev: DragEvent): void {
    this._dragIndex = index;
    this._dropIndex = index;
    if (ev.dataTransfer) {
      ev.dataTransfer.effectAllowed = "move";
      ev.dataTransfer.setData("text/plain", String(index));
    }
  }

  private _handleDragOver(index: number, ev: DragEvent): void {
    ev.preventDefault();
    if (ev.dataTransfer) {
      ev.dataTransfer.dropEffect = "move";
    }
    if (this._dropIndex !== index) {
      this._dropIndex = index;
    }
  }

  private _handleDrop(index: number, ev: DragEvent): void {
    ev.preventDefault();
    let from = this._dragIndex;
    if (from === null && ev.dataTransfer) {
      const parsed = Number.parseInt(ev.dataTransfer.getData("text/plain"), 10);
      if (!Number.isNaN(parsed)) {
        from = parsed;
      }
    }
    this._dragIndex = null;
    this._dropIndex = null;
    if (from !== null && from !== index) {
      this._moveStop(from, index);
    }
  }

  private _handleDragEnd(): void {
    this._dragIndex = null;
    this._dropIndex = null;
  }

  private _handleTouchDragStart(index: number, ev: PointerEvent): void {
    if (ev.pointerType === "mouse") return;
    ev.preventDefault();
    this._touchDragActive = true;
    this._dragIndex = index;
    this._dropIndex = index;
    const target = ev.currentTarget as HTMLElement | null;
    if (target && typeof target.setPointerCapture === "function") {
      try {
        target.setPointerCapture(ev.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in synthetic environments
      }
    }
  }

  private _handleTouchDragMove(ev: PointerEvent): void {
    if (!this._touchDragActive || this._dragIndex === null) return;
    ev.preventDefault();
    const items = this.renderRoot.querySelectorAll<HTMLElement>(".stop-order-item");
    for (let idx = 0; idx < items.length; idx++) {
      const rect = items[idx].getBoundingClientRect();
      if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
        if (this._dropIndex !== idx) {
          this._dropIndex = idx;
        }
        break;
      }
    }
  }

  private _handleTouchDragEnd(ev: PointerEvent): void {
    if (!this._touchDragActive) return;
    const target = ev.currentTarget as HTMLElement | null;
    if (target && typeof target.releasePointerCapture === "function") {
      try {
        target.releasePointerCapture(ev.pointerId);
      } catch {
        // Ignore if pointer capture wasn't held
      }
    }
    const from = this._dragIndex;
    const to = this._dropIndex;
    this._touchDragActive = false;
    this._dragIndex = null;
    this._dropIndex = null;
    if (from !== null && to !== null && from !== to) {
      this._moveStop(from, to);
    }
  }

  private _renderStopOrderList(selectedIds: string[]) {
    if (selectedIds.length < 2) return nothing;

    return html`
      <div class="stop-order-box">
        <div class="stop-order-header">
          <span class="stop-order-title">${localize(this.hass, "editor_stop_order")}</span>
          <span class="stop-order-hint">${localize(this.hass, "editor_stop_order_hint")}</span>
        </div>
        <ul class="stop-order-list">
          ${selectedIds.map((entityId, idx) => {
            const { label, stopId } = this._getStopDisplayInfo(entityId);
            const isDragging = this._dragIndex === idx;
            const isDropTarget =
              this._dropIndex === idx && this._dragIndex !== null && this._dragIndex !== idx;
            const dropPosition =
              isDropTarget && this._dragIndex !== null
                ? this._dragIndex < idx
                  ? "drop-after"
                  : "drop-before"
                : "";

            return html`
              <li
                class="stop-order-item ${isDragging ? "dragging" : ""} ${dropPosition}"
                draggable="true"
                data-index=${idx}
                @dragstart=${(ev: DragEvent) => this._handleDragStart(idx, ev)}
                @dragover=${(ev: DragEvent) => this._handleDragOver(idx, ev)}
                @drop=${(ev: DragEvent) => this._handleDrop(idx, ev)}
                @dragend=${() => this._handleDragEnd()}
              >
                <span
                  class="drag-handle"
                  aria-hidden="true"
                  @pointerdown=${(ev: PointerEvent) => this._handleTouchDragStart(idx, ev)}
                  @pointermove=${(ev: PointerEvent) => this._handleTouchDragMove(ev)}
                  @pointerup=${(ev: PointerEvent) => this._handleTouchDragEnd(ev)}
                  @pointercancel=${(ev: PointerEvent) => this._handleTouchDragEnd(ev)}
                >
                  <ha-icon icon="mdi:drag"></ha-icon>
                </span>
                <div class="stop-order-info">
                  <span class="stop-order-label" title=${label}>${label}</span>
                  ${stopId ? html`<span class="stop-order-code">#${stopId}</span>` : nothing}
                </div>
                <div class="stop-order-actions">
                  <button
                    type="button"
                    class="order-btn"
                    ?disabled=${idx === 0}
                    aria-label=${localize(this.hass, "editor_move_up", { stop: label })}
                    title=${localize(this.hass, "editor_move_up", { stop: label })}
                    @click=${() => this._moveStop(idx, idx - 1)}
                  >
                    <ha-icon icon="mdi:arrow-up"></ha-icon>
                  </button>
                  <button
                    type="button"
                    class="order-btn"
                    ?disabled=${idx === selectedIds.length - 1}
                    aria-label=${localize(this.hass, "editor_move_down", { stop: label })}
                    title=${localize(this.hass, "editor_move_down", { stop: label })}
                    @click=${() => this._moveStop(idx, idx + 1)}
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

  protected render() {
    if (!this.hass || !this._config) {
      return nothing;
    }

    syncCustomCardMetadata(this.hass);
    const selectedIds = this._getSelectedEntityIds();

    return html`
      <div class="editor">
        ${this._renderStopOrderList(selectedIds)}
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

  static styles = css`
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
}

declare global {
  interface HTMLElementTagNameMap {
    "ha-titsa-card-editor": HaTitsaCardEditor;
  }
}
