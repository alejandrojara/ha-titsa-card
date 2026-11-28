import type {
  HassEntity,
  HomeAssistant,
  TitsaArrival,
  TitsaCardConfig,
  TitsaSensorAttributes,
  TitsaStopEntryConfig,
} from "./types";

const SPANISH_PARTICLES = new Set([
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
  "lo",
]);

const PRESERVE_UPPER = new Set(["TFS", "TFN", "ULL", "IES", "CEIP", "S/C", "SC", "TITSA", "(T)"]);

/** Normalize a TITSA line code ('015' -> '15', '238' -> '238', '030a' -> '30A'). */
export function normalizeLineCode(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return "";
  const match = cleaned.match(/^0*(\d+)([A-Z]*)$/);
  if (match) {
    const num = match[1].replace(/^0+/, "") || "0";
    return `${num}${match[2]}`;
  }
  return cleaned;
}

export const TITSA_LINES_INDEX_URL =
  "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios";

/**
 * Build a safe titsa.com line info URL for a TITSA line code.
 * Two-digit lines on titsa.com require a 3-digit zero-padded slug (e.g. "15" -> "linea-015").
 * Non-numeric or special shuttle codes safely fall back to the lines index page.
 */
export function buildTitsaLineUrl(rawLine: string | null | undefined): string {
  if (rawLine === null || rawLine === undefined) return TITSA_LINES_INDEX_URL;
  const normalized = normalizeLineCode(String(rawLine));
  if (!/^[1-9]\d{0,3}$/.test(normalized)) {
    return TITSA_LINES_INDEX_URL;
  }
  const padded = normalized.padStart(3, "0");
  return `${TITSA_LINES_INDEX_URL}/linea-${padded}`;
}

/** Format ALL-CAPS TITSA destinations cleanly into readable Title Case. */
export function formatDestination(raw: string): string {
  const collapsed = raw
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.(?=[A-ZÁÉÍÓÚÜÑ]{2})/g, ". ");
  if (!collapsed) return "";
  if (collapsed !== collapsed.toUpperCase()) return collapsed;

  const tokens = collapsed.split(" ");
  return tokens
    .map((token, idx) => {
      if (PRESERVE_UPPER.has(token) || /^(?:[A-ZÁÉÍÓÚÜÑ]\.){2,}$/.test(token)) {
        return token;
      }
      const lower = token.toLowerCase();
      const match = lower.match(/^([("'\-/]*)([^\W\d_])(.*)$/u);
      if (!match) return token;
      const [, prefix, first, rest] = match;
      const core = first + rest;
      const prevToken = idx > 0 ? tokens[idx - 1] : "";
      const isSegmentStart =
        idx === 0 || /^[-–—/:|]$/.test(prevToken) || /[-–—/:|]$/.test(prevToken);
      if (!isSegmentStart && !prefix && SPANISH_PARTICLES.has(core)) {
        return core;
      }
      return `${prefix}${first.toUpperCase()}${rest}`;
    })
    .join(" ");
}

/**
 * Extract a normalized arrivals list from either an aggregated ha-titsa stop
 * sensor (`arrivals`) or an individual per-line sensor (`line` + `following_arrivals`).
 */
export function extractArrivalsFromEntity(entityObj: HassEntity | undefined): TitsaArrival[] {
  if (!entityObj) return [];
  const attrs = entityObj.attributes as TitsaSensorAttributes;
  if (Array.isArray(attrs.arrivals)) {
    return attrs.arrivals;
  }

  if (typeof attrs.line === "string" && attrs.line.trim()) {
    const results: TitsaArrival[] = [];
    const hasPrimary =
      (typeof attrs.minutes === "number" && !Number.isNaN(attrs.minutes)) ||
      (entityObj.state &&
        entityObj.state !== "unknown" &&
        entityObj.state !== "unavailable" &&
        !Number.isNaN(Date.parse(entityObj.state)));

    if (hasPrimary) {
      results.push({
        line: attrs.line,
        line_name: attrs.line_name ?? undefined,
        destination: attrs.destination ?? "",
        minutes: typeof attrs.minutes === "number" ? attrs.minutes : 0,
        estimated_arrival: entityObj.state,
        is_approximate: false,
      });
    }

    for (const next of attrs.following_arrivals ?? []) {
      results.push({
        line: attrs.line,
        line_name: attrs.line_name ?? undefined,
        destination: next.destination,
        minutes: next.minutes,
        estimated_arrival: next.estimated_arrival,
        is_approximate: next.is_approximate,
      });
    }
    return results;
  }

  return [];
}

/**
 * Compute live countdown minutes from the ISO estimated_arrival timestamp.
 * Falls back to arrival.minutes if estimated_arrival is unavailable/invalid.
 */
export function computeLiveMinutes(arrival: TitsaArrival, nowMs: number = Date.now()): number {
  if (arrival.estimated_arrival) {
    const targetMs = Date.parse(arrival.estimated_arrival);
    if (!Number.isNaN(targetMs)) {
      const diffSec = (targetMs - nowMs) / 1000;
      if (diffSec <= 30) return 0;
      return Math.round(diffSec / 60);
    }
  }
  return Math.max(0, Math.round(arrival.minutes ?? 0));
}

/** Return true if an arrival's estimated timestamp is well in the past (>90 s ago). */
export function isArrivalExpired(
  arrival: TitsaArrival,
  nowMs: number = Date.now(),
  graceSeconds: number = 90,
): boolean {
  if (!arrival.estimated_arrival) return false;
  const targetMs = Date.parse(arrival.estimated_arrival);
  if (Number.isNaN(targetMs)) return false;
  return (targetMs - nowMs) / 1000 < -graceSeconds;
}

export const MANUAL_SNAPSHOT_TTL_MS = 180_000;

export interface ManualSnapshotCountdown {
  remainingMs: number;
  remainingSeconds: number;
  totalMs: number;
  ratio: number;
  formatted: string;
}

/** Format remaining milliseconds as M:SS (clamped >= 0, ceiling to nearest second). */
export function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Compute remaining validity countdown for a paused manual snapshot (ha-titsa TTL is 180 s).
 * Priority:
 * 1. Explicit `attrs.manual_snapshot_expires_at` (if exposed by backend)
 * 2. Freshest of `entityObj.last_updated` and local refresh timestamp + 180 s
 * 3. `attrs.last_estimation` + 180 s fallback
 */
export function computeManualSnapshotCountdown(
  entityObj: HassEntity | undefined,
  attrs: TitsaSensorAttributes,
  nowMs: number = Date.now(),
  localRefreshedAtMs?: number,
  ttlMs: number = MANUAL_SNAPSHOT_TTL_MS,
): ManualSnapshotCountdown | null {
  if (!attrs.polling_paused || !attrs.manual_snapshot) {
    return null;
  }

  let expiresAtMs: number | null = null;

  if (typeof attrs.manual_snapshot_expires_at === "string" && attrs.manual_snapshot_expires_at) {
    const parsed = Date.parse(attrs.manual_snapshot_expires_at);
    if (!Number.isNaN(parsed)) {
      expiresAtMs = parsed;
    }
  }

  if (expiresAtMs === null) {
    const lastUpdatedMs = entityObj?.last_updated ? Date.parse(entityObj.last_updated) : Number.NaN;
    const validLastUpdated = !Number.isNaN(lastUpdatedMs) ? lastUpdatedMs : null;
    const validLocal =
      typeof localRefreshedAtMs === "number" &&
      !Number.isNaN(localRefreshedAtMs) &&
      nowMs - localRefreshedAtMs <= ttlMs + 60_000
        ? localRefreshedAtMs
        : null;

    if (validLastUpdated !== null || validLocal !== null) {
      const startMs = Math.max(validLastUpdated ?? 0, validLocal ?? 0);
      expiresAtMs = startMs + ttlMs;
    }
  }

  if (expiresAtMs === null && attrs.last_estimation) {
    const estMs = Date.parse(attrs.last_estimation);
    if (!Number.isNaN(estMs)) {
      expiresAtMs = estMs + ttlMs;
    }
  }

  if (expiresAtMs === null) {
    return null;
  }

  const remainingMs = Math.max(0, Math.min(ttlMs, expiresAtMs - nowMs));
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const ratio = ttlMs > 0 ? Math.max(0, Math.min(1, remainingMs / ttlMs)) : 0;

  return {
    remainingMs,
    remainingSeconds,
    totalMs: ttlMs,
    ratio,
    formatted: formatCountdown(remainingMs),
  };
}

/**
 * Defense-in-depth freshness check for paused manual snapshots (backend TTL is 180 s;
 * allow 240 s here to account for TITSA estimation clock lag / device clock skew).
 * Uses the freshest of `lastUpdated` (HA state update time) and `lastEstimation` when available
 * so a freshly fetched snapshot is not misclassified as stale when TITSA's estimation clock lags.
 */
export function isPausedSnapshotStale(
  lastEstimation: string | null | undefined,
  nowMs: number = Date.now(),
  maxAgeMs: number = 4 * 60_000,
  lastUpdated?: string | null,
): boolean {
  const estMs = lastEstimation ? Date.parse(lastEstimation) : Number.NaN;
  const updMs = lastUpdated ? Date.parse(lastUpdated) : Number.NaN;
  const hasEst = !Number.isNaN(estMs);
  const hasUpd = !Number.isNaN(updMs);
  if (!hasEst && !hasUpd) return false;
  const freshestMs = hasEst && hasUpd ? Math.max(estMs, updMs) : hasUpd ? updMs : estMs;
  return nowMs - freshestMs > maxAgeMs;
}

/** Format an ISO8601 timestamp as local HH:MM clock time. */
export function formatClockTime(iso: string | null | undefined, locale: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);
  } catch {
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }
}

/**
 * Normalize single (`entity`) or multi-stop (`entities`) card configuration into
 * an ordered, deduplicated list of per-stop entries.
 */
export function resolveConfiguredStops(config: TitsaCardConfig | undefined): TitsaStopEntryConfig[] {
  if (!config) return [];

  if (Array.isArray(config.entities) && config.entities.length > 0) {
    const seen = new Set<string>();
    const stops: TitsaStopEntryConfig[] = [];
    for (const rawEntry of config.entities) {
      if (typeof rawEntry === "string") {
        const entity = rawEntry.trim();
        if (!entity || seen.has(entity)) continue;
        seen.add(entity);
        stops.push({ entity });
      } else if (rawEntry && typeof rawEntry === "object" && typeof rawEntry.entity === "string") {
        const entity = rawEntry.entity.trim();
        if (!entity || seen.has(entity)) continue;
        seen.add(entity);
        const entry: TitsaStopEntryConfig = { entity };
        if (typeof rawEntry.title === "string" && rawEntry.title.trim()) {
          entry.title = rawEntry.title.trim();
        }
        if (typeof rawEntry.refresh_entity === "string" && rawEntry.refresh_entity.trim()) {
          entry.refresh_entity = rawEntry.refresh_entity.trim();
        }
        if (typeof rawEntry.max_arrivals === "number" && rawEntry.max_arrivals >= 1) {
          entry.max_arrivals = Math.min(12, Math.floor(rawEntry.max_arrivals));
        }
        if (Array.isArray(rawEntry.lines)) {
          const cleaned = [
            ...new Set(rawEntry.lines.map((l) => normalizeLineCode(String(l))).filter(Boolean)),
          ];
          if (cleaned.length > 0) {
            entry.lines = cleaned;
          }
        }
        stops.push(entry);
      }
    }
    return stops;
  }

  if (typeof config.entity === "string" && config.entity.trim()) {
    const entry: TitsaStopEntryConfig = { entity: config.entity.trim() };
    if (typeof config.title === "string" && config.title.trim()) {
      entry.title = config.title.trim();
    }
    if (typeof config.refresh_entity === "string" && config.refresh_entity.trim()) {
      entry.refresh_entity = config.refresh_entity.trim();
    }
    if (typeof config.max_arrivals === "number" && config.max_arrivals >= 1) {
      entry.max_arrivals = Math.min(12, Math.floor(config.max_arrivals));
    }
    if (Array.isArray(config.lines) && config.lines.length > 0) {
      entry.lines = config.lines;
    }
    return [entry];
  }

  return [];
}

/** Auto-discover the matching TITSA refresh button entity for a given sensor entity ID. */
export function findRefreshButtonForEntity(
  hass: HomeAssistant | undefined,
  entityId: string | undefined,
  refreshEntityOverride?: string,
): string | undefined {
  if (refreshEntityOverride) {
    return refreshEntityOverride;
  }
  if (!hass || !entityId) {
    return undefined;
  }

  // 1. Device-registry match via hass.entities (works regardless of entity_id language/renames)
  const sensorReg = hass.entities?.[entityId];
  if (sensorReg?.device_id && hass.entities) {
    for (const [candidateId, entry] of Object.entries(hass.entities)) {
      if (
        entry?.device_id === sensorReg.device_id &&
        candidateId.startsWith("button.") &&
        hass.states[candidateId]
      ) {
        return candidateId;
      }
    }
  }

  // 2. Smart slug fallback (Spanish _proxima_guagua/_linea_X -> _actualizar, English _next_bus/_line_X -> _refresh)
  const slug = entityId.replace(/^sensor\./, "");
  const bases = new Set<string>();
  for (const suffix of ["_proxima_guagua", "_next_bus"]) {
    if (slug.endsWith(suffix)) {
      bases.add(slug.slice(0, -suffix.length));
    }
  }
  const lineMatch = slug.match(/^(.+)_(?:linea|line)_[a-z0-9]+$/i);
  if (lineMatch) {
    bases.add(lineMatch[1]);
  }
  for (const base of bases) {
    for (const btnSuffix of ["_actualizar", "_refresh"]) {
      const candidate = `button.${base}${btnSuffix}`;
      if (hass.states[candidate]) {
        return candidate;
      }
    }
  }

  return undefined;
}

/** Auto-discover the matching TITSA refresh button entity for the configured sensor. */
export function findRefreshButtonEntity(
  hass: HomeAssistant | undefined,
  config: TitsaCardConfig,
): string | undefined {
  const firstStop = resolveConfiguredStops(config)[0];
  return findRefreshButtonForEntity(
    hass,
    config.entity || firstStop?.entity,
    config.refresh_entity || firstStop?.refresh_entity,
  );
}

/** Pick a sensible default ha-titsa sensor for the Home Assistant card picker stub. */
export function findDefaultTitsaSensor(hass?: HomeAssistant): string {
  if (!hass?.states) return "";
  for (const [entityId, stateObj] of Object.entries(hass.states)) {
    if (!entityId.startsWith("sensor.") || !stateObj) continue;
    const attrs = stateObj.attributes as TitsaSensorAttributes;
    if (attrs && typeof attrs.stop_id === "string" && Array.isArray(attrs.arrivals)) {
      return entityId;
    }
  }
  return "";
}

/** Return sorted list of known lines for an entity (from filtered_lines, line, and live arrivals). */
export function getAvailableLinesForEntity(
  hass: HomeAssistant | undefined,
  entityId: string | undefined,
): string[] {
  if (!hass || !entityId) return [];
  return getAvailableLinesForEntities(hass, [entityId]);
}

/** Return sorted list of known lines aggregated across one or more TITSA sensor entities. */
export function getAvailableLinesForEntities(
  hass: HomeAssistant | undefined,
  entityIds: string[],
): string[] {
  if (!hass || entityIds.length === 0) return [];
  const set = new Set<string>();
  for (const entityId of entityIds) {
    if (!entityId) continue;
    const stateObj = hass.states[entityId];
    if (!stateObj) continue;
    const attrs = stateObj.attributes as TitsaSensorAttributes;
    if (typeof attrs.line === "string") {
      const norm = normalizeLineCode(attrs.line);
      if (norm) set.add(norm);
    }
    for (const line of attrs.filtered_lines ?? []) {
      const norm = normalizeLineCode(String(line));
      if (norm) set.add(norm);
    }
    for (const arrival of attrs.arrivals ?? []) {
      const norm = normalizeLineCode(String(arrival.line));
      if (norm) set.add(norm);
    }
  }
  return [...set].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

/** Check if a TITSA line code is nocturnal (97x series on Tenerife). */
export function isNightLine(lineCode: string): boolean {
  const num = Number.parseInt(lineCode, 10);
  return !Number.isNaN(num) && num >= 970 && num <= 979;
}
