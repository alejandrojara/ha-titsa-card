import { describe, expect, it, vi } from "vitest";
import type { HomeAssistant, TitsaArrival } from "../src/types";
import {
  MANUAL_SNAPSHOT_TTL_MS,
  TITSA_LINES_INDEX_URL,
  buildTitsaLineUrl,
  computeLiveMinutes,
  computeManualSnapshotCountdown,
  extractArrivalsFromEntity,
  findDefaultTitsaSensor,
  findRefreshButtonEntity,
  findRefreshButtonForEntity,
  formatCountdown,
  formatDestination,
  getAvailableLinesForEntities,
  isArrivalExpired,
  isNightLine,
  isPausedSnapshotStale,
  normalizeLineCode,
  resolveConfiguredStops,
} from "../src/utils";

function mockHass(overrides: Partial<HomeAssistant> = {}): HomeAssistant {
  return {
    states: {},
    entities: {},
    language: "es",
    callService: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe("utils", () => {
  it("normalizes TITSA line codes cleanly", () => {
    expect(normalizeLineCode("015")).toBe("15");
    expect(normalizeLineCode("238")).toBe("238");
    expect(normalizeLineCode("030a")).toBe("30A");
    expect(normalizeLineCode("0")).toBe("0");
    expect(normalizeLineCode("  ")).toBe("");
  });

  it("builds safe 3-digit zero-padded titsa.com line URLs with index fallback for non-numeric codes", () => {
    expect(buildTitsaLineUrl("15")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-015",
    );
    expect(buildTitsaLineUrl("015")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-015",
    );
    expect(buildTitsaLineUrl(" 10 ")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-010",
    );
    expect(buildTitsaLineUrl("5")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-005",
    );
    expect(buildTitsaLineUrl("905")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-905",
    );
    expect(buildTitsaLineUrl("0975")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-975",
    );

    // Non-numeric / special shuttle / zero / malformed inputs fall back safely to the index
    for (const fallbackInput of [
      "",
      "   ",
      "0",
      "000",
      "LANZADERA",
      "AERO",
      "L1",
      "30A",
      "15/16",
      "../etc/passwd",
      "javascript:alert(1)",
      null,
      undefined,
    ]) {
      expect(buildTitsaLineUrl(fallbackInput)).toBe(TITSA_LINES_INDEX_URL);
    }
  });

  it("formats ALL-CAPS TITSA destinations while preserving acronyms", () => {
    expect(formatDestination("INTERCAMBIADOR STA.CRUZ")).toBe("Intercambiador Sta. Cruz");
    expect(formatDestination("EL CARDONAL - LA GALLEGA")).toBe("El Cardonal - La Gallega");
    expect(formatDestination("PUERTO DE LA CRUZ")).toBe("Puerto de la Cruz");
    expect(formatDestination("AEROPUERTO TFS")).toBe("Aeropuerto TFS");
    expect(formatDestination("CAMPUS U.L.L.")).toBe("Campus U.L.L.");
    expect(formatDestination("Intercambiador Laguna")).toBe("Intercambiador Laguna");
  });

  it("computes live ticking countdown minutes and expires departed buses / stale paused snapshots", () => {
    const baseMs = Date.parse("2026-11-20T13:55:00Z");
    const arrival: TitsaArrival = {
      line: "238",
      destination: "SAN MATIAS",
      minutes: 10,
      estimated_arrival: "2026-11-20T14:05:00Z",
    };

    expect(computeLiveMinutes(arrival, baseMs)).toBe(10);
    // 4 minutes later -> ticks down to 6 min locally
    expect(computeLiveMinutes(arrival, baseMs + 4 * 60_000)).toBe(6);
    // Within 30 seconds or shortly past -> 0 ("Ahora") and not expired yet
    expect(computeLiveMinutes(arrival, baseMs + 9.6 * 60_000)).toBe(0);
    expect(isArrivalExpired(arrival, baseMs + 11 * 60_000)).toBe(false);
    // More than 90 seconds past estimated arrival -> expired
    expect(isArrivalExpired(arrival, baseMs + 12 * 60_000)).toBe(true);

    // Paused snapshot freshness check (4-minute defense-in-depth threshold)
    expect(isPausedSnapshotStale("2026-11-22T14:06:00Z", Date.parse("2026-11-22T14:08:30Z"))).toBe(
      false,
    );
    expect(isPausedSnapshotStale("2026-11-22T14:06:00Z", Date.parse("2026-11-22T14:12:00Z"))).toBe(
      true,
    );
  });

  it("extracts arrivals from both aggregated stop sensors and per-line sensors", () => {
    const lineEntity = {
      entity_id: "sensor.tres_de_mayo_9386_linea_15",
      state: "2026-11-20T14:02:00Z",
      attributes: {
        stop_id: "9386",
        stop_name: "Tres de Mayo",
        line: "15",
        line_name: "SANTA CRUZ - LA LAGUNA",
        destination: "INTERCAMBIADOR LAGUNA",
        minutes: 4,
        following_arrivals: [
          {
            destination: "INTERCAMBIADOR LAGUNA",
            minutes: 14,
            estimated_arrival: "2026-11-20T14:12:00Z",
            is_approximate: false,
          },
        ],
      },
    };
    const arrivals = extractArrivalsFromEntity(lineEntity);
    expect(arrivals).toHaveLength(2);
    expect(arrivals[0]).toMatchObject({
      line: "15",
      destination: "INTERCAMBIADOR LAGUNA",
      minutes: 4,
    });
    expect(arrivals[1]).toMatchObject({
      line: "15",
      minutes: 14,
    });
  });

  it("auto-discovers refresh button via device_id and slug fallback", () => {
    const hassWithDevice = mockHass({
      states: {
        "sensor.mi_parada_custom": { entity_id: "sensor.mi_parada_custom", state: "ok", attributes: {} },
        "button.mi_boton_custom": { entity_id: "button.mi_boton_custom", state: "unknown", attributes: {} },
      },
      entities: {
        "sensor.mi_parada_custom": { entity_id: "sensor.mi_parada_custom", device_id: "dev_1" },
        "button.mi_boton_custom": { entity_id: "button.mi_boton_custom", device_id: "dev_1" },
      },
    });
    expect(
      findRefreshButtonEntity(hassWithDevice, {
        type: "custom:ha-titsa-card",
        entity: "sensor.mi_parada_custom",
      }),
    ).toBe("button.mi_boton_custom");

    const hassSlugFallback = mockHass({
      states: {
        "sensor.tres_de_mayo_9386_proxima_guagua": {
          entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
          state: "ok",
          attributes: {},
        },
        "sensor.tres_de_mayo_9386_linea_15": {
          entity_id: "sensor.tres_de_mayo_9386_linea_15",
          state: "ok",
          attributes: {},
        },
        "button.tres_de_mayo_9386_actualizar": {
          entity_id: "button.tres_de_mayo_9386_actualizar",
          state: "unknown",
          attributes: {},
        },
      },
    });
    expect(
      findRefreshButtonEntity(hassSlugFallback, {
        type: "custom:ha-titsa-card",
        entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      }),
    ).toBe("button.tres_de_mayo_9386_actualizar");
    expect(
      findRefreshButtonEntity(hassSlugFallback, {
        type: "custom:ha-titsa-card",
        entity: "sensor.tres_de_mayo_9386_linea_15",
      }),
    ).toBe("button.tres_de_mayo_9386_actualizar");
  });

  it("picks default ha-titsa sensor for getStubConfig and identifies night lines", () => {
    const hass = mockHass({
      states: {
        "sensor.temperature": { entity_id: "sensor.temperature", state: "22", attributes: {} },
        "sensor.tres_de_mayo_9386_proxima_guagua": {
          entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
          state: "2026-11-20T13:55:23Z",
          attributes: { stop_id: "9386", arrivals: [] },
        },
      },
    });
    expect(findDefaultTitsaSensor(hass)).toBe("sensor.tres_de_mayo_9386_proxima_guagua");
    expect(isNightLine("975")).toBe(true);
    expect(isNightLine("238")).toBe(false);
  });

  it("resolves single and multi-stop configs while preserving order, deduplicating, and normalizing overrides", () => {
    expect(
      resolveConfiguredStops({
        type: "custom:ha-titsa-card",
        entity: "sensor.tres_de_mayo_9386_proxima_guagua",
        title: "Mi parada",
        lines: ["15"],
      }),
    ).toEqual([
      {
        entity: "sensor.tres_de_mayo_9386_proxima_guagua",
        title: "Mi parada",
        lines: ["15"],
      },
    ]);

    expect(
      resolveConfiguredStops({
        type: "custom:ha-titsa-card",
        entities: [
          " sensor.tres_de_mayo_9386_proxima_guagua ",
          {
            entity: "sensor.plaza_militar_2_9486_proxima_guagua",
            title: "  Plaza Militar 2 (014)  ",
            lines: ["014", "26", "14"],
            max_arrivals: 20,
            refresh_entity: "button.custom_9486",
          },
          "sensor.tres_de_mayo_9386_proxima_guagua",
          "",
        ],
      }),
    ).toEqual([
      { entity: "sensor.tres_de_mayo_9386_proxima_guagua" },
      {
        entity: "sensor.plaza_militar_2_9486_proxima_guagua",
        title: "Plaza Militar 2 (014)",
        lines: ["14", "26"],
        max_arrivals: 12,
        refresh_entity: "button.custom_9486",
      },
    ]);
  });

  it("discovers per-stop refresh buttons and aggregates known lines across multiple stops", () => {
    const hass = mockHass({
      entities: {
        "sensor.stop_a_proxima_guagua": { entity_id: "sensor.stop_a_proxima_guagua", device_id: "dA" },
        "button.stop_a_actualizar": { entity_id: "button.stop_a_actualizar", device_id: "dA" },
        "sensor.stop_b_proxima_guagua": { entity_id: "sensor.stop_b_proxima_guagua", device_id: "dB" },
        "button.stop_b_actualizar": { entity_id: "button.stop_b_actualizar", device_id: "dB" },
      },
      states: {
        "sensor.stop_a_proxima_guagua": {
          entity_id: "sensor.stop_a_proxima_guagua",
          state: "ok",
          attributes: { filtered_lines: ["015", "232"], arrivals: [] },
        },
        "button.stop_a_actualizar": { entity_id: "button.stop_a_actualizar", state: "unknown", attributes: {} },
        "sensor.stop_b_proxima_guagua": {
          entity_id: "sensor.stop_b_proxima_guagua",
          state: "ok",
          attributes: {
            arrivals: [
              { line: "14", destination: "LAGUNA", minutes: 0, estimated_arrival: "2026-11-28T17:08:00Z" },
              { line: "26", destination: "LAGUNA", minutes: 19, estimated_arrival: "2026-11-28T17:27:00Z" },
            ],
          },
        },
        "button.stop_b_actualizar": { entity_id: "button.stop_b_actualizar", state: "unknown", attributes: {} },
      },
    });

    expect(findRefreshButtonForEntity(hass, "sensor.stop_a_proxima_guagua")).toBe(
      "button.stop_a_actualizar",
    );
    expect(findRefreshButtonForEntity(hass, "sensor.stop_b_proxima_guagua")).toBe(
      "button.stop_b_actualizar",
    );
    expect(
      getAvailableLinesForEntities(hass, [
        "sensor.stop_a_proxima_guagua",
        "sensor.stop_b_proxima_guagua",
      ]),
    ).toEqual(["14", "15", "26", "232"]);
  });

  it("computes manual snapshot countdown (priority: expires_at -> last_updated/local -> last_estimation) and protects against estimation clock lag", () => {
    expect(formatCountdown(180_000)).toBe("3:00");
    expect(formatCountdown(125_000)).toBe("2:05");
    expect(formatCountdown(29_100)).toBe("0:30");
    expect(formatCountdown(0)).toBe("0:00");
    expect(formatCountdown(-2_000)).toBe("0:00");

    const nowMs = Date.parse("2026-11-28T17:10:00Z");

    // Non-manual or non-paused -> null
    expect(
      computeManualSnapshotCountdown(
        undefined,
        { polling_paused: false, manual_snapshot: false },
        nowMs,
      ),
    ).toBeNull();

    // Priority 1: explicit backend manual_snapshot_expires_at
    const fromExplicit = computeManualSnapshotCountdown(
      {
        entity_id: "sensor.x",
        state: "2026-11-28T17:12:00Z",
        attributes: {},
        last_updated: "2026-11-28T17:09:50Z",
      },
      {
        polling_paused: true,
        manual_snapshot: true,
        manual_snapshot_expires_at: "2026-11-28T17:11:30Z",
      },
      nowMs,
    );
    expect(fromExplicit).toMatchObject({
      remainingMs: 90_000,
      remainingSeconds: 90,
      totalMs: MANUAL_SNAPSHOT_TTL_MS,
      ratio: 0.5,
      formatted: "1:30",
    });

    // Priority 2: entityObj.last_updated + 180s (and newer local refresh overrides stale last_updated)
    const fromUpdated = computeManualSnapshotCountdown(
      {
        entity_id: "sensor.x",
        state: "2026-11-28T17:12:00Z",
        attributes: {},
        last_updated: "2026-11-28T17:09:00Z",
      },
      {
        polling_paused: true,
        manual_snapshot: true,
        last_estimation: "2026-11-28T17:08:00Z",
      },
      nowMs,
    );
    expect(fromUpdated?.formatted).toBe("2:00");

    const fromLocalRefresh = computeManualSnapshotCountdown(
      {
        entity_id: "sensor.x",
        state: "2026-11-28T17:12:00Z",
        attributes: {},
        last_updated: "2026-11-28T17:09:00Z",
      },
      {
        polling_paused: true,
        manual_snapshot: true,
      },
      nowMs,
      Date.parse("2026-11-28T17:09:40Z"),
    );
    expect(fromLocalRefresh?.formatted).toBe("2:40");

    // Priority 3: last_estimation fallback
    const fromEstimation = computeManualSnapshotCountdown(
      undefined,
      {
        polling_paused: true,
        manual_snapshot: true,
        last_estimation: "2026-11-28T17:07:20Z",
      },
      nowMs,
    );
    expect(fromEstimation?.formatted).toBe("0:20");

    // isPausedSnapshotStale does not falsely expire when last_updated is fresh even if TITSA's estimation lags
    expect(
      isPausedSnapshotStale(
        "2026-11-28T17:05:00Z",
        nowMs,
        4 * 60_000,
        "2026-11-28T17:09:30Z",
      ),
    ).toBe(false);
    expect(
      isPausedSnapshotStale(
        "2026-11-28T17:05:00Z",
        nowMs,
        4 * 60_000,
        "2026-11-28T17:05:10Z",
      ),
    ).toBe(true);
  });
});
