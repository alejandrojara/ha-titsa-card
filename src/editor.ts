import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { localize, syncCustomCardMetadata } from "./localize";
import type { HomeAssistant, TitsaCardConfig, TitsaStopEntryConfig } from "./types";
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

  private _stopOverrides = new Map<string, TitsaStopEntryConfig>();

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
    const lineOptions = [...knownLines]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((line) => ({ value: line, label: line }));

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
                label: localize(this.hass, "editor_style_marquesina"),
              },
              {
                value: "minimal",
                label: localize(this.hass, "editor_style_minimal"),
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

    return schema;
  }

  private _computeLabel = (schema: HaFormSchemaItem): string =>
    localize(this.hass, `editor_${schema.name}`);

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
                : item && typeof item === "object" && typeof (item as { entity?: unknown }).entity === "string"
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

  protected render() {
    if (!this.hass || !this._config) {
      return nothing;
    }

    syncCustomCardMetadata(this.hass);

    return html`
      <div class="editor">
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
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    "ha-titsa-card-editor": HaTitsaCardEditor;
  }
}
