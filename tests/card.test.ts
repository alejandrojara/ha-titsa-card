import { afterEach, describe, expect, it, vi } from "vitest";
import "../src/index";
import type { HaTitsaCardEditor } from "../src/editor";
import type { HaTitsaCard } from "../src/ha-titsa-card";
import type { HomeAssistant, TitsaCardConfig } from "../src/types";

function createHass(
  sensorOverrides: Record<string, unknown> = {},
  state: string = "2026-11-20T13:55:23+00:00",
  language = "es",
): HomeAssistant {
  const nowIso = new Date(Date.now()).toISOString();
  const in3Min = new Date(Date.now() + 3 * 60_000).toISOString();
  const in14Min = new Date(Date.now() + 14 * 60_000).toISOString();
  const in60Min = new Date(Date.now() + 60 * 60_000).toISOString();

  return {
    language,
    locale: { language },
    callService: vi.fn().mockResolvedValue(undefined),
    entities: {
      "sensor.tres_de_mayo_9386_proxima_guagua": {
        entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
        device_id: "dev_9386",
      },
      "button.tres_de_mayo_9386_actualizar": {
        entity_id: "button.tres_de_mayo_9386_actualizar",
        device_id: "dev_9386",
      },
    },
    states: {
      "sensor.tres_de_mayo_9386_proxima_guagua": {
        entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
        state,
        attributes: {
          stop_id: "9386",
          stop_name: "Tres de Mayo",
          filtered_lines: [],
          arrivals: [
            {
              line: "15",
              line_name: "SANTA CRUZ - LA LAGUNA (DIRECTA)",
              destination: "INTERCAMBIADOR LAGUNA",
              minutes: 0,
              estimated_arrival: nowIso,
              is_approximate: false,
            },
            {
              line: "233",
              line_name: "INTERCAMBIADOR SANTA CRUZ - FINCA ESPAÑA",
              destination: "FINCA ESPAÑA",
              minutes: 3,
              estimated_arrival: in3Min,
              is_approximate: false,
            },
            {
              line: "975",
              line_name: "NOCTURNA",
              destination: "LA GALLEGA",
              minutes: 14,
              estimated_arrival: in14Min,
              is_approximate: false,
            },
            {
              line: "102",
              line_name: "PUERTO DE LA CRUZ",
              destination: "PUERTO DE LA CRUZ",
              minutes: 60,
              estimated_arrival: in60Min,
              is_approximate: true,
            },
          ],
          last_estimation: nowIso,
          polling_paused: false,
          manual_snapshot: false,
          ...sensorOverrides,
        },
      },
      "button.tres_de_mayo_9386_actualizar": {
        entity_id: "button.tres_de_mayo_9386_actualizar",
        state: "unknown",
        attributes: {},
      },
    },
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

describe("ha-titsa-card", () => {
  it("registers card metadata in window.customCards and exposes Sections grid options", () => {
    expect(window.customCards?.some((c) => c.type === "ha-titsa-card")).toBe(true);
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    expect(card.getGridOptions()).toEqual({
      columns: 12,
      min_columns: 6,
      rows: "auto",
      min_rows: 2,
    });
  });

  it("renders arrivals, night line styling, approximate >60 min, and expand toggle without refreshing", async () => {
    const hass = createHass();
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      max_arrivals: 2,
      show_route_name: true,
      show_arrival_time: true,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    expect(root.querySelector(".stop-title")?.textContent).toBe("Tres de Mayo");
    expect(root.querySelector(".stop-code-chip")?.textContent).toBe("#9386");

    const rows = root.querySelectorAll(".arrival-row");
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector(".line-pill")?.textContent).toBe("15");
    expect(rows[0].querySelector(".eta-badge.now")?.textContent).toBe("Ahora");
    expect(rows[1].querySelector(".eta-badge.imminent")?.textContent).toBe("3 min");

    // Expand toggle shows all 4 arrivals and MUST NOT trigger button.press
    const expandBtn = root.querySelector(".expand-btn") as HTMLButtonElement;
    expect(expandBtn.textContent?.trim()).toBe("Ver 2 más");
    expandBtn.click();
    await card.updateComplete;

    const allRows = root.querySelectorAll(".arrival-row");
    expect(allRows.length).toBe(4);
    expect(allRows[2].querySelector(".line-pill.night")?.textContent).toBe("975");
    expect(allRows[3].querySelector(".eta-badge")?.textContent).toBe(">60 min");
    expect(hass.callService).not.toHaveBeenCalled();
  });

  it("renders paused state and triggers button.press on CTA click and surfaces cooldown notice", async () => {
    const hass = createHass({
      arrivals: [],
      polling_paused: true,
      manual_snapshot: false,
    });
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    expect(root.querySelector(".state-title")?.textContent).toBe("Sondeo en pausa");

    const cta = root.querySelector(".cta-btn") as HTMLButtonElement;
    cta.click();
    await card.updateComplete;

    expect(hass.callService).toHaveBeenCalledWith("button", "press", undefined, {
      entity_id: "button.tres_de_mayo_9386_actualizar",
    });

    // Simulate real Home Assistant WebSocket HomeAssistantError payload
    // (HA sends English fallback in `message` + `translation_key` for frontend localization)
    hass.callService = vi.fn().mockRejectedValue({
      code: "home_assistant_error",
      message: "Please wait 25 seconds before refreshing this stop again.",
      translation_domain: "titsa",
      translation_key: "refresh_cooldown",
      translation_placeholders: { seconds: "25" },
    });
    (card as unknown as { _refreshing: boolean })._refreshing = false;
    await card.updateComplete;
    cta.click();
    await new Promise((r) => setTimeout(r, 10));
    await card.updateComplete;

    expect(root.querySelector(".notice")?.textContent).toContain(
      "Espera 25 segundos antes de volver a actualizar esta parada.",
    );
  });

  it("shows paused state instead of stale arrivals when a paused manual snapshot is older than 4 minutes", async () => {
    const sixMinAgoIso = new Date(Date.now() - 6 * 60_000).toISOString();
    const hass = createHass({
      polling_paused: true,
      manual_snapshot: true,
      last_estimation: sixMinAgoIso,
    });
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      max_arrivals: 2,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    expect(root.querySelector(".state-title")?.textContent).toBe("Sondeo en pausa");
    expect(root.querySelectorAll(".arrival-row")).toHaveLength(0);
    expect(root.querySelector(".manual-tag")).toBeNull();
    expect(root.querySelector(".expand-btn")).toBeNull();
    expect(root.querySelector(".cta-btn")?.textContent).toContain("Consultar ahora");
  });

  it("supports card-level line filtering, dark mode class, and English localization", async () => {
    const hass = createHass({}, "2026-11-20T13:55:23+00:00", "en");
    hass.themes = { darkMode: true };
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      lines: ["015"],
      style: "minimal",
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    expect(root.querySelector("ha-card")?.classList.contains("dark")).toBe(true);
    expect(root.querySelector(".header.minimal")).not.toBeNull();
    const rows = root.querySelectorAll(".arrival-row");
    expect(rows.length).toBe(1);
    expect(rows[0].querySelector(".eta-badge.now")?.textContent).toBe("Now");
  });

  it("renders individual per-line ha-titsa sensors seamlessly", async () => {
    const in6Min = new Date(Date.now() + 6 * 60_000).toISOString();
    const in18Min = new Date(Date.now() + 18 * 60_000).toISOString();
    const hass = createHass();
    hass.states["sensor.tres_de_mayo_9386_linea_15"] = {
      entity_id: "sensor.tres_de_mayo_9386_linea_15",
      state: in6Min,
      attributes: {
        stop_id: "9386",
        stop_name: "Tres de Mayo",
        line: "15",
        line_name: "SANTA CRUZ - LA LAGUNA",
        destination: "INTERCAMBIADOR LAGUNA",
        minutes: 6,
        following_arrivals: [
          {
            destination: "INTERCAMBIADOR LAGUNA",
            minutes: 18,
            estimated_arrival: in18Min,
            is_approximate: false,
          },
        ],
        last_estimation: new Date().toISOString(),
        polling_paused: false,
      },
    };
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_linea_15",
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const rows = card.shadowRoot!.querySelectorAll(".arrival-row");
    expect(rows.length).toBe(2);
    expect(rows[0].querySelector(".line-pill")?.textContent).toBe("15");
    expect(rows[0].querySelector(".eta-badge")?.textContent).toBe("6 min");
    expect(rows[1].querySelector(".eta-badge")?.textContent).toBe("18 min");
  });

  it("emits normalized config-changed events from visual editor", async () => {
    const hass = createHass();
    const editor = document.createElement("ha-titsa-card-editor") as HaTitsaCardEditor;
    editor.hass = hass;
    editor.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
    });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const received: TitsaCardConfig[] = [];
    editor.addEventListener("config-changed", (ev: Event) => {
      received.push((ev as CustomEvent<{ config: TitsaCardConfig }>).detail.config);
    });

    const form = editor.shadowRoot!.querySelector("ha-form")! as HTMLElement & {
      data: TitsaCardConfig;
      schema: Array<{ name: string; selector: Record<string, unknown> }>;
      computeLabel: (item: { name: string }) => string;
    };

    expect(form.data.open_line_url).toBe(true);
    expect(form.schema.find((s) => s.name === "open_line_url")).toEqual({
      name: "open_line_url",
      selector: { boolean: {} },
    });
    expect(form.computeLabel({ name: "open_line_url" })).toBe(
      "Abrir ficha de línea en titsa.com al pulsar",
    );

    editor.hass = createHass({}, "2026-11-20T13:55:23+00:00", "en");
    await editor.updateComplete;
    expect(form.computeLabel({ name: "open_line_url" })).toBe(
      "Open line info on titsa.com on tap",
    );

    form.dispatchEvent(
      new CustomEvent("value-changed", {
        detail: {
          value: {
            entity: "sensor.tres_de_mayo_9386_proxima_guagua",
            style: "minimal",
            title: "   ",
            lines: ["015", "233", "15"],
            max_arrivals: 6,
            open_line_url: false,
          },
        },
      }),
    );

    expect(received).toHaveLength(1);
    expect(received[0].style).toBe("minimal");
    expect(received[0].title).toBeUndefined();
    expect(received[0].lines).toEqual(["15", "233"]);
    expect(received[0].max_arrivals).toBe(6);
    expect(received[0].open_line_url).toBe(false);
  });

  it("handles contextual interaction when arrivals are shown: row links to titsa.com, header & footer refresh without double-firing", async () => {
    const nowIso = new Date(Date.now() + 5 * 60_000).toISOString();
    const hass = createHass();
    const sensorAttrs = hass.states["sensor.tres_de_mayo_9386_proxima_guagua"]!.attributes as {
      arrivals: Array<Record<string, unknown>>;
    };
    sensorAttrs.arrivals.push({
      line: "LANZADERA",
      destination: "PARQUE RURAL ANAGA",
      minutes: 25,
      estimated_arrival: nowIso,
      is_approximate: false,
    });

    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      max_arrivals: 2,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    const assertNoNestedInteractive = () => {
      const selector = 'a, button, [role="button"], [tabindex="0"]';
      const nodes = [...root.querySelectorAll(selector)];
      for (const el of nodes) {
        let parent = el.parentElement;
        while (parent) {
          expect(parent.matches(selector)).toBe(false);
          parent = parent.parentElement;
        }
      }
    };
    assertNoNestedInteractive();

    // Expand to inspect all 5 rows including non-numeric shuttle
    const expandBtn = root.querySelector(".expand-btn") as HTMLButtonElement;
    expandBtn.click();
    await card.updateComplete;
    expect(hass.callService).not.toHaveBeenCalled();

    // Keyboard activation on expand button MUST NOT trigger refresh
    expandBtn.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expandBtn.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(hass.callService).not.toHaveBeenCalled();

    const links = root.querySelectorAll("a.arrival-link") as NodeListOf<HTMLAnchorElement>;
    expect(links).toHaveLength(5);
    expect(links[0].getAttribute("href")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-015",
    );
    expect(links[1].getAttribute("href")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-233",
    );
    expect(links[2].getAttribute("href")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios/linea-975",
    );
    expect(links[4].getAttribute("href")).toBe(
      "https://titsa.com/index.php/tus-guaguas/lineas-y-horarios",
    );

    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      const chevron = link.querySelector("ha-icon.row-chevron");
      expect(chevron?.getAttribute("icon")).toBe("mdi:chevron-right");
      expect(chevron?.getAttribute("aria-hidden")).toBe("true");
    }

    // Tapping anywhere inside an arrival row (link, pill, destination, ETA, chevron) MUST NOT refresh
    links[0].click();
    (links[0].querySelector(".line-pill") as HTMLElement).click();
    (links[0].querySelector(".destination") as HTMLElement).click();
    (links[0].querySelector(".eta-badge") as HTMLElement).click();
    (links[0].querySelector(".row-chevron") as HTMLElement).click();
    links[0].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(hass.callService).not.toHaveBeenCalled();

    const resetRefreshing = async () => {
      (card as unknown as { _refreshing: boolean })._refreshing = false;
      await card.updateComplete;
    };

    // Clicking header parts (emblem, title, stop code) triggers refresh ONCE each
    (root.querySelector(".bus-emblem") as HTMLElement).click();
    expect(hass.callService).toHaveBeenCalledTimes(1);
    await resetRefreshing();

    (root.querySelector(".stop-title") as HTMLElement).click();
    expect(hass.callService).toHaveBeenCalledTimes(2);
    await resetRefreshing();

    (root.querySelector(".stop-code-chip") as HTMLElement).click();
    expect(hass.callService).toHaveBeenCalledTimes(3);
    await resetRefreshing();

    // Clicking refresh button triggers refresh ONCE (no double firing via header bubble)
    (root.querySelector(".refresh-btn") as HTMLButtonElement).click();
    expect(hass.callService).toHaveBeenCalledTimes(4);
    await resetRefreshing();

    // Clicking footer text triggers refresh ONCE
    (root.querySelector(".footer-left") as HTMLElement).click();
    expect(hass.callService).toHaveBeenCalledTimes(5);
  });

  it("refreshes when tapping anywhere in paused, empty, or unavailable states and prevents nested interactive elements", async () => {
    const assertNoNestedInteractive = (root: ShadowRoot) => {
      const selector = 'a, button, [role="button"], [tabindex="0"]';
      for (const el of root.querySelectorAll(selector)) {
        let parent = el.parentElement;
        while (parent) {
          expect(parent.matches(selector)).toBe(false);
          parent = parent.parentElement;
        }
      }
    };

    // 1. Paused state: tap anywhere on card refreshes once
    const pausedHass = createHass({ arrivals: [], polling_paused: true, manual_snapshot: false });
    const pausedCard = document.createElement("ha-titsa-card") as HaTitsaCard;
    pausedCard.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
    });
    pausedCard.hass = pausedHass;
    document.body.appendChild(pausedCard);
    await pausedCard.updateComplete;

    assertNoNestedInteractive(pausedCard.shadowRoot!);
    expect(pausedCard.shadowRoot!.querySelector("ha-card")?.classList.contains("card-interactive")).toBe(
      true,
    );
    (pausedCard.shadowRoot!.querySelector(".state-subtitle") as HTMLElement).click();
    expect(pausedHass.callService).toHaveBeenCalledTimes(1);

    (pausedCard as unknown as { _refreshing: boolean })._refreshing = false;
    await pausedCard.updateComplete;
    (pausedCard.shadowRoot!.querySelector("ha-card") as HTMLElement).click();
    expect(pausedHass.callService).toHaveBeenCalledTimes(2);

    // 2. Empty state: click + keyboard Enter/Space on state-box refresh once
    const emptyHass = createHass({ arrivals: [], polling_paused: false });
    const emptyCard = document.createElement("ha-titsa-card") as HaTitsaCard;
    emptyCard.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
    });
    emptyCard.hass = emptyHass;
    document.body.appendChild(emptyCard);
    await emptyCard.updateComplete;

    assertNoNestedInteractive(emptyCard.shadowRoot!);
    const stateBox = emptyCard.shadowRoot!.querySelector(".state-box") as HTMLElement;
    expect(stateBox.getAttribute("role")).toBe("button");
    expect(stateBox.getAttribute("tabindex")).toBe("0");

    stateBox.click();
    expect(emptyHass.callService).toHaveBeenCalledTimes(1);

    (emptyCard as unknown as { _refreshing: boolean })._refreshing = false;
    await emptyCard.updateComplete;
    stateBox.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(emptyHass.callService).toHaveBeenCalledTimes(2);

    (emptyCard as unknown as { _refreshing: boolean })._refreshing = false;
    await emptyCard.updateComplete;
    stateBox.dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
    expect(emptyHass.callService).toHaveBeenCalledTimes(3);

    // 3. Unavailable state: tap anywhere refreshes; tap_to_refresh: false disables card tap
    const unavailHass = createHass({ arrivals: [] }, "unavailable");
    const unavailCard = document.createElement("ha-titsa-card") as HaTitsaCard;
    unavailCard.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      tap_to_refresh: true,
    });
    unavailCard.hass = unavailHass;
    document.body.appendChild(unavailCard);
    await unavailCard.updateComplete;

    assertNoNestedInteractive(unavailCard.shadowRoot!);
    (unavailCard.shadowRoot!.querySelector(".state-title") as HTMLElement).click();
    expect(unavailHass.callService).toHaveBeenCalledTimes(1);

    unavailCard.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      tap_to_refresh: false,
    });
    (unavailCard as unknown as { _refreshing: boolean })._refreshing = false;
    await unavailCard.updateComplete;

    (unavailCard.shadowRoot!.querySelector(".state-title") as HTMLElement).click();
    expect(unavailHass.callService).toHaveBeenCalledTimes(1);
    (unavailCard.shadowRoot!.querySelector(".cta-btn") as HTMLButtonElement).click();
    expect(unavailHass.callService).toHaveBeenCalledTimes(2);
  });

  it("decouples open_line_url from tap_to_refresh for kiosk/wall panels", async () => {
    // Mode A: open_line_url: false, tap_to_refresh: true (kiosk/wall panel)
    const hassA = createHass();
    const cardA = document.createElement("ha-titsa-card") as HaTitsaCard;
    cardA.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      open_line_url: false,
      tap_to_refresh: true,
    });
    cardA.hass = hassA;
    document.body.appendChild(cardA);
    await cardA.updateComplete;

    const rootA = cardA.shadowRoot!;
    expect(rootA.querySelectorAll("a.arrival-link")).toHaveLength(0);
    expect(rootA.querySelectorAll(".row-chevron")).toHaveLength(0);
    const staticRows = rootA.querySelectorAll("li.arrival-row.static");
    expect(staticRows).toHaveLength(4);

    // Tapping a static row does not refresh; header & footer still refresh
    (staticRows[0] as HTMLElement).click();
    expect(hassA.callService).not.toHaveBeenCalled();

    (rootA.querySelector(".stop-title") as HTMLElement).click();
    expect(hassA.callService).toHaveBeenCalledTimes(1);

    (cardA as unknown as { _refreshing: boolean })._refreshing = false;
    await cardA.updateComplete;
    (rootA.querySelector(".footer-left") as HTMLElement).click();
    expect(hassA.callService).toHaveBeenCalledTimes(2);

    // Mode B: open_line_url: true, tap_to_refresh: false
    const hassB = createHass();
    const cardB = document.createElement("ha-titsa-card") as HaTitsaCard;
    cardB.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      open_line_url: true,
      tap_to_refresh: false,
    });
    cardB.hass = hassB;
    document.body.appendChild(cardB);
    await cardB.updateComplete;

    const rootB = cardB.shadowRoot!;
    expect(rootB.querySelectorAll("a.arrival-link")).toHaveLength(4);
    expect(rootB.querySelectorAll(".row-chevron")).toHaveLength(4);

    // Header and footer taps do NOT refresh, but explicit refresh button still works
    (rootB.querySelector(".stop-title") as HTMLElement).click();
    (rootB.querySelector(".footer-left") as HTMLElement).click();
    expect(hassB.callService).not.toHaveBeenCalled();

    (rootB.querySelector(".refresh-btn") as HTMLButtonElement).click();
    expect(hassB.callService).toHaveBeenCalledTimes(1);
  });

  it("renders multi-stop Smart Accordion: paused stops folded, tap queries single stop and auto-expands, auto-collapses on expiry", async () => {
    const nowIso = new Date(Date.now()).toISOString();
    const in4Min = new Date(Date.now() + 4 * 60_000).toISOString();
    const in19Min = new Date(Date.now() + 19 * 60_000).toISOString();

    const makeMultiHass = (overrides: {
      stop1Attrs?: Record<string, unknown>;
      stop2Attrs?: Record<string, unknown>;
      stop3Attrs?: Record<string, unknown>;
      callService?: HomeAssistant["callService"];
    } = {}): HomeAssistant => ({
      language: "es",
      locale: { language: "es" },
      callService: overrides.callService ?? vi.fn().mockResolvedValue(undefined),
      entities: {
        "sensor.tres_de_mayo_9386_proxima_guagua": {
          entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
          device_id: "d1",
        },
        "button.tres_de_mayo_9386_actualizar": {
          entity_id: "button.tres_de_mayo_9386_actualizar",
          device_id: "d1",
        },
        "sensor.la_salle_9145_proxima_guagua": {
          entity_id: "sensor.la_salle_9145_proxima_guagua",
          device_id: "d2",
        },
        "button.la_salle_9145_actualizar": {
          entity_id: "button.la_salle_9145_actualizar",
          device_id: "d2",
        },
        "sensor.plaza_militar_2_9486_proxima_guagua": {
          entity_id: "sensor.plaza_militar_2_9486_proxima_guagua",
          device_id: "d3",
        },
        "button.plaza_militar_2_9486_actualizar": {
          entity_id: "button.plaza_militar_2_9486_actualizar",
          device_id: "d3",
        },
      },
      states: {
        "sensor.tres_de_mayo_9386_proxima_guagua": {
          entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
          state: "unknown",
          attributes: {
            stop_id: "9386",
            stop_name: "Tres de Mayo",
            arrivals: [],
            polling_paused: true,
            manual_snapshot: false,
            last_estimation: null,
            ...overrides.stop1Attrs,
          },
        },
        "button.tres_de_mayo_9386_actualizar": {
          entity_id: "button.tres_de_mayo_9386_actualizar",
          state: "unknown",
          attributes: {},
        },
        "sensor.la_salle_9145_proxima_guagua": {
          entity_id: "sensor.la_salle_9145_proxima_guagua",
          state: "unknown",
          attributes: {
            stop_id: "9145",
            stop_name: "La Salle",
            arrivals: [],
            polling_paused: true,
            manual_snapshot: false,
            last_estimation: null,
            ...overrides.stop2Attrs,
          },
        },
        "button.la_salle_9145_actualizar": {
          entity_id: "button.la_salle_9145_actualizar",
          state: "unknown",
          attributes: {},
        },
        "sensor.plaza_militar_2_9486_proxima_guagua": {
          entity_id: "sensor.plaza_militar_2_9486_proxima_guagua",
          state: nowIso,
          attributes: {
            stop_id: "9486",
            stop_name: "Plaza Militar 2 (014)",
            arrivals: [
              {
                line: "14",
                destination: "INTERCAMBIADOR LAGUNA",
                minutes: 0,
                estimated_arrival: nowIso,
              },
              {
                line: "26",
                destination: "INTERCAMBIADOR LAGUNA",
                minutes: 19,
                estimated_arrival: in19Min,
              },
            ],
            polling_paused: true,
            manual_snapshot: true,
            last_estimation: nowIso,
            ...overrides.stop3Attrs,
          },
        },
        "button.plaza_militar_2_9486_actualizar": {
          entity_id: "button.plaza_militar_2_9486_actualizar",
          state: "unknown",
          attributes: {},
        },
      },
    });

    const callService = vi.fn().mockResolvedValue(undefined);
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      style: "minimal",
      entities: [
        "sensor.tres_de_mayo_9386_proxima_guagua",
        "sensor.la_salle_9145_proxima_guagua",
        "sensor.plaza_militar_2_9486_proxima_guagua",
      ],
    });
    card.hass = makeMultiHass({ callService });
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    const assertNoNestedInteractive = () => {
      const selector = 'a, button, [role="button"], [tabindex="0"]';
      for (const el of root.querySelectorAll(selector)) {
        let parent = el.parentElement;
        while (parent) {
          expect(parent.matches(selector)).toBe(false);
          parent = parent.parentElement;
        }
      }
    };
    assertNoNestedInteractive();

    // Minimal style without title hides global header for maximum vertical efficiency
    expect(root.querySelector(".header")).toBeNull();

    const sections = root.querySelectorAll(".stop-section");
    expect(sections).toHaveLength(3);

    // Order is fixed; stops 0 & 1 are paused/folded, stop 2 (active manual snapshot) is open
    expect(sections[0].querySelector(".stop-row-title")?.textContent).toBe("Tres de Mayo");
    expect(sections[0].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("false");
    expect(sections[0].querySelector(".stop-panel")).toBeNull();
    expect(sections[0].querySelector(".stop-status-chip")?.textContent).toContain("Consultar");

    expect(sections[1].querySelector(".stop-row-title")?.textContent).toBe("La Salle");
    expect(sections[1].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("false");

    expect(sections[2].querySelector(".stop-row-title")?.textContent).toBe("Plaza Militar 2 (014)");
    expect(sections[2].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("true");
    expect(sections[2].querySelectorAll("a.arrival-link")).toHaveLength(2);

    // Tapping paused stop 0 triggers button.press ONLY for stop 0
    (sections[0].querySelector(".stop-toggle") as HTMLButtonElement).click();
    await card.updateComplete;
    expect(callService).toHaveBeenCalledTimes(1);
    expect(callService).toHaveBeenCalledWith("button", "press", undefined, {
      entity_id: "button.tres_de_mayo_9386_actualizar",
    });

    // Backend pushes manual snapshot for stop 0 -> stop 0 auto-expands alongside stop 2 (accordion: false)
    card.hass = makeMultiHass({
      callService,
      stop1Attrs: {
        polling_paused: true,
        manual_snapshot: true,
        last_estimation: nowIso,
        arrivals: [
          {
            line: "232",
            destination: "EL CARDONAL - LA GALLEGA",
            minutes: 4,
            estimated_arrival: in4Min,
          },
          {
            line: "15",
            destination: "INTERCAMBIADOR LAGUNA",
            minutes: 4,
            estimated_arrival: in4Min,
          },
        ],
      },
    });
    await card.updateComplete;
    assertNoNestedInteractive();

    const updatedSections = root.querySelectorAll(".stop-section");
    expect(updatedSections[0].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe(
      "true",
    );
    expect(updatedSections[0].querySelectorAll("a.arrival-link")).toHaveLength(2);
    expect(updatedSections[2].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe(
      "true",
    );

    // Clicking an arrival row inside expanded stop 0 MUST NOT trigger refresh
    (updatedSections[0].querySelector("a.arrival-link") as HTMLAnchorElement).click();
    expect(callService).toHaveBeenCalledTimes(1);

    // After 3-minute TTL expires (manual_snapshot: false, arrivals: []), stop 0 auto-collapses!
    card.hass = makeMultiHass({
      callService,
      stop1Attrs: {
        polling_paused: true,
        manual_snapshot: false,
        last_estimation: nowIso,
        arrivals: [],
      },
    });
    await card.updateComplete;
    expect(root.querySelectorAll(".stop-section")[0].querySelector(".stop-panel")).toBeNull();
    expect(
      root.querySelectorAll(".stop-section")[0].querySelector(".stop-toggle")?.getAttribute("aria-expanded"),
    ).toBe("false");

    // In marquesina style, global header is always shown with live summary
    card.setConfig({
      type: "custom:ha-titsa-card",
      style: "marquesina",
      entities: [
        "sensor.tres_de_mayo_9386_proxima_guagua",
        "sensor.la_salle_9145_proxima_guagua",
        "sensor.plaza_militar_2_9486_proxima_guagua",
      ],
    });
    await card.updateComplete;
    expect(root.querySelector(".header.marquesina")).not.toBeNull();
    expect(root.querySelector(".multi-summary")?.textContent).toBe("1 activa · 2 en pausa");
  });

  it("shows compact peek pills strip for 4+ simultaneous buses when folded, preserves manual fold across polls, and supports accordion + auto_expand_active + per-stop overrides", async () => {
    const nowIso = new Date(Date.now()).toISOString();
    const in4Min = new Date(Date.now() + 4 * 60_000).toISOString();
    const in5Min = new Date(Date.now() + 5 * 60_000).toISOString();
    const in14Min = new Date(Date.now() + 14 * 60_000).toISOString();
    const in25Min = new Date(Date.now() + 25 * 60_000).toISOString();

    const makeActiveMultiHass = (
      callService = vi.fn().mockResolvedValue(undefined),
      stop1Extra: Record<string, unknown> = {},
    ): HomeAssistant => ({
      language: "es",
      locale: { language: "es" },
      callService,
      entities: {
        "sensor.tres_de_mayo_9386_proxima_guagua": {
          entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
          device_id: "d1",
        },
        "button.tres_de_mayo_9386_actualizar": {
          entity_id: "button.tres_de_mayo_9386_actualizar",
          device_id: "d1",
        },
        "sensor.la_salle_9145_proxima_guagua": {
          entity_id: "sensor.la_salle_9145_proxima_guagua",
          device_id: "d2",
        },
        "button.la_salle_9145_actualizar": {
          entity_id: "button.la_salle_9145_actualizar",
          device_id: "d2",
        },
      },
      states: {
        "sensor.tres_de_mayo_9386_proxima_guagua": {
          entity_id: "sensor.tres_de_mayo_9386_proxima_guagua",
          state: nowIso,
          attributes: {
            stop_id: "9386",
            stop_name: "Tres de Mayo",
            polling_paused: false,
            manual_snapshot: false,
            last_estimation: nowIso,
            arrivals: [
              { line: "232", destination: "EL CARDONAL", minutes: 4, estimated_arrival: in4Min },
              { line: "15", destination: "LAGUNA", minutes: 4, estimated_arrival: in4Min },
              { line: "975", destination: "LA GALLEGA", minutes: 5, estimated_arrival: in5Min },
              { line: "934", destination: "STA. CRUZ", minutes: 5, estimated_arrival: in5Min },
              { line: "233", destination: "FINCA ESPAÑA", minutes: 14, estimated_arrival: in14Min },
              { line: "921", destination: "INTERCAMBIADOR", minutes: 25, estimated_arrival: in25Min },
            ],
            ...stop1Extra,
          },
        },
        "button.tres_de_mayo_9386_actualizar": {
          entity_id: "button.tres_de_mayo_9386_actualizar",
          state: "unknown",
          attributes: {},
        },
        "sensor.la_salle_9145_proxima_guagua": {
          entity_id: "sensor.la_salle_9145_proxima_guagua",
          state: nowIso,
          attributes: {
            stop_id: "9145",
            stop_name: "La Salle",
            polling_paused: false,
            manual_snapshot: false,
            last_estimation: nowIso,
            arrivals: [
              { line: "15", destination: "LAGUNA", minutes: 0, estimated_arrival: nowIso },
              { line: "905", destination: "MUELLE NORTE", minutes: 14, estimated_arrival: in14Min },
            ],
          },
        },
        "button.la_salle_9145_actualizar": {
          entity_id: "button.la_salle_9145_actualizar",
          state: "unknown",
          attributes: {},
        },
      },
    });

    const callService = vi.fn().mockResolvedValue(undefined);
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      auto_expand_active: false,
      accordion: true,
      entities: [
        "sensor.tres_de_mayo_9386_proxima_guagua",
        {
          entity: "sensor.la_salle_9145_proxima_guagua",
          title: "Parada La Salle (Solo 15)",
          lines: ["15"],
        },
      ],
    });
    card.hass = makeActiveMultiHass(callService);
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    const sections = root.querySelectorAll(".stop-section");

    // auto_expand_active: false -> both start folded with compact peek pills strip
    expect(sections[0].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("false");
    const peekChips = sections[0].querySelectorAll(".peek-chip");
    expect(peekChips).toHaveLength(4);
    expect(peekChips[0].textContent).toContain("232");
    expect(peekChips[0].textContent).toContain("4 min");
    expect(peekChips[2].querySelector(".peek-line.night")?.textContent).toBe("975");
    expect(sections[0].querySelector(".peek-more")?.textContent).toBe("+2");

    // Per-stop override on stop 1: custom title + line filter ["15"] -> only 1 peek chip
    expect(sections[1].querySelector(".stop-row-title")?.textContent).toBe(
      "Parada La Salle (Solo 15)",
    );
    expect(sections[1].querySelectorAll(".peek-chip")).toHaveLength(1);
    expect(sections[1].querySelector(".peek-eta.now")?.textContent).toBe("Ahora");

    // Opening stop 0 expands locally without calling button.press
    (sections[0].querySelector(".stop-toggle") as HTMLButtonElement).click();
    await card.updateComplete;
    expect(callService).not.toHaveBeenCalled();
    expect(sections[0].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("true");
    expect(sections[0].querySelector(".peek-strip")).toBeNull();

    // accordion: true -> opening stop 1 automatically folds stop 0!
    (sections[1].querySelector(".stop-toggle") as HTMLButtonElement).click();
    await card.updateComplete;
    expect(callService).not.toHaveBeenCalled();
    expect(sections[0].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("false");
    expect(sections[1].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("true");

    // Folding stop 1 locally stays folded even across subsequent 120s live hass updates
    (sections[1].querySelector(".stop-toggle") as HTMLButtonElement).click();
    await card.updateComplete;
    expect(sections[1].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe("false");
    card.hass = makeActiveMultiHass(callService);
    await card.updateComplete;
    expect(root.querySelectorAll(".stop-section")[1].querySelector(".stop-toggle")?.getAttribute("aria-expanded")).toBe(
      "false",
    );

    // Explicit per-stop refresh button refreshes ONLY stop 0 and surfaces per-stop cooldown error cleanly
    const cooldownErr = {
      code: "home_assistant_error",
      message: "Please wait 20 seconds before refreshing this stop again.",
      translation_domain: "titsa",
      translation_key: "refresh_cooldown",
      translation_placeholders: { seconds: "20" },
    };
    const failingCallService = vi.fn().mockRejectedValue(cooldownErr);
    card.hass = makeActiveMultiHass(failingCallService);
    await card.updateComplete;

    (root.querySelectorAll(".stop-section")[0].querySelector(".stop-refresh-btn") as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 10));
    await card.updateComplete;

    expect(failingCallService).toHaveBeenCalledWith("button", "press", undefined, {
      entity_id: "button.tres_de_mayo_9386_actualizar",
    });
    expect(root.querySelectorAll(".stop-section")[0].querySelector(".notice")?.textContent).toContain(
      "Espera 20 segundos",
    );
    expect(root.querySelectorAll(".stop-section")[1].querySelector(".notice")).toBeNull();
  });

  it("supports single-stop compact paused mode (collapse_when_paused: true)", async () => {
    const hass = createHass({ arrivals: [], polling_paused: true, manual_snapshot: false });
    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entity: "sensor.tres_de_mayo_9386_proxima_guagua",
      style: "minimal",
      collapse_when_paused: true,
    });
    card.hass = hass;
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    expect(root.querySelector(".header.minimal.compact-paused")).not.toBeNull();
    expect(root.querySelector(".state-box")).toBeNull();
    expect(root.querySelector(".paused-hint")?.textContent).toContain("En pausa");
    expect(card.getCardSize()).toBe(1);

    // Tapping compact paused card triggers refresh once
    (root.querySelector(".stop-title") as HTMLElement).click();
    expect(hass.callService).toHaveBeenCalledTimes(1);
  });

  it("supports multi-stop selection in HaTitsaCardEditor while preserving per-stop YAML overrides", async () => {
    const hass = createHass();
    hass.states["sensor.la_salle_9145_proxima_guagua"] = {
      entity_id: "sensor.la_salle_9145_proxima_guagua",
      state: "unknown",
      attributes: { stop_id: "9145", stop_name: "La Salle", arrivals: [] },
    };

    const editor = document.createElement("ha-titsa-card-editor") as HaTitsaCardEditor;
    editor.hass = hass;
    editor.setConfig({
      type: "custom:ha-titsa-card",
      entities: [
        "sensor.tres_de_mayo_9386_proxima_guagua",
        {
          entity: "sensor.la_salle_9145_proxima_guagua",
          title: "La Salle Custom",
          lines: ["905"],
        },
      ],
    });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const form = editor.shadowRoot!.querySelector("ha-form")! as HTMLElement & {
      data: Record<string, unknown>;
      schema: Array<{ name: string; selector: Record<string, unknown> }>;
    };

    expect(form.data.entities).toEqual([
      "sensor.tres_de_mayo_9386_proxima_guagua",
      "sensor.la_salle_9145_proxima_guagua",
    ]);
    expect(form.schema.some((s) => s.name === "accordion")).toBe(true);
    expect(form.schema.some((s) => s.name === "auto_expand_active")).toBe(true);
    expect(form.schema.some((s) => s.name === "collapse_when_paused")).toBe(false);

    const emitted: TitsaCardConfig[] = [];
    editor.addEventListener("config-changed", (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: TitsaCardConfig }>).detail.config);
    });

    form.dispatchEvent(
      new CustomEvent("value-changed", {
        detail: {
          value: {
            entities: [
              "sensor.tres_de_mayo_9386_proxima_guagua",
              "sensor.la_salle_9145_proxima_guagua",
            ],
            compact: true,
            accordion: true,
          },
        },
      }),
    );

    expect(emitted).toHaveLength(1);
    expect(emitted[0].entity).toBeUndefined();
    expect(emitted[0].accordion).toBe(true);
    expect(emitted[0].entities).toEqual([
      "sensor.tres_de_mayo_9386_proxima_guagua",
      {
        entity: "sensor.la_salle_9145_proxima_guagua",
        title: "La Salle Custom",
        lines: ["905"],
      },
    ]);
  });

  it("renders manual snapshot validity countdown badge, 2px progress bar, amber expiring state, and manages dynamic 1s timer", async () => {
    const now = Date.now();
    const oneMinAgoIso = new Date(now - 60_000).toISOString();
    const in5MinIso = new Date(now + 5 * 60_000).toISOString();
    const expiringUpdatedIso = new Date(now - 160_000).toISOString(); // 20s left

    const makeHassWithCountdown = (stop2LastUpdated: string | null, stop2Manual = true): HomeAssistant => ({
      language: "es",
      locale: { language: "es" },
      callService: vi.fn().mockResolvedValue(undefined),
      entities: {},
      states: {
        "sensor.stop_a_proxima_guagua": {
          entity_id: "sensor.stop_a_proxima_guagua",
          state: "unknown",
          attributes: {
            stop_id: "9386",
            stop_name: "Tres de Mayo",
            polling_paused: true,
            manual_snapshot: false,
            arrivals: [],
          },
        },
        "sensor.stop_b_proxima_guagua": {
          entity_id: "sensor.stop_b_proxima_guagua",
          state: stop2Manual ? in5MinIso : "unknown",
          last_updated: stop2LastUpdated ?? undefined,
          attributes: {
            stop_id: "9486",
            stop_name: "Plaza Militar 2",
            polling_paused: true,
            manual_snapshot: stop2Manual,
            last_estimation: oneMinAgoIso,
            arrivals: stop2Manual
              ? [{ line: "14", destination: "LAGUNA", minutes: 5, estimated_arrival: in5MinIso }]
              : [],
          },
        },
      },
    });

    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      entities: ["sensor.stop_a_proxima_guagua", "sensor.stop_b_proxima_guagua"],
    });
    card.hass = makeHassWithCountdown(oneMinAgoIso, true);
    document.body.appendChild(card);
    await card.updateComplete;

    const root = card.shadowRoot!;
    const stopB = root.querySelectorAll(".stop-section")[1];
    expect(stopB.querySelector(".manual-tag")?.textContent).toMatch(/^Manual · 2:00|Manual · 1:59$/);
    expect(stopB.querySelector(".manual-tag")?.classList.contains("expiring")).toBe(false);
    expect(stopB.querySelector(".ttl-track > .ttl-bar")).not.toBeNull();
    expect((card as unknown as { _countdownTimer?: number })._countdownTimer).toBeDefined();

    // Fold stop B while still active -> compact countdown chip appears on the row header + ttl bar stays visible
    (stopB.querySelector(".stop-toggle") as HTMLButtonElement).click();
    await card.updateComplete;
    expect(stopB.querySelector(".stop-status-chip.manual")?.textContent?.trim()).toMatch(
      /^(2:00|1:59)$/,
    );
    expect(stopB.querySelector(".ttl-bar")).not.toBeNull();

    // Unfold and simulate <= 30s remaining -> switches to amber expiring accent
    (stopB.querySelector(".stop-toggle") as HTMLButtonElement).click();
    await card.updateComplete;
    card.hass = makeHassWithCountdown(expiringUpdatedIso, true);
    await card.updateComplete;
    const stopBExpiring = root.querySelectorAll(".stop-section")[1];
    expect(stopBExpiring.querySelector(".manual-tag.expiring")).not.toBeNull();
    expect(stopBExpiring.querySelector(".ttl-bar.expiring")).not.toBeNull();

    // Once manual snapshot expires -> auto-collapses, bar disappears, and 1s timer stops cleanly!
    card.hass = makeHassWithCountdown(null, false);
    await card.updateComplete;
    expect(root.querySelector(".ttl-bar")).toBeNull();
    expect((card as unknown as { _countdownTimer?: number })._countdownTimer).toBeUndefined();
  });

  it("skips re-rendering on unrelated HA entity updates and enforces accordion: true immediately when toggled", async () => {
    const nowIso = new Date(Date.now()).toISOString();
    const in4Min = new Date(Date.now() + 4 * 60_000).toISOString();

    const stopAState = {
      entity_id: "sensor.stop_a_proxima_guagua",
      state: in4Min,
      attributes: {
        stop_id: "9386",
        stop_name: "Tres de Mayo",
        polling_paused: false,
        manual_snapshot: false,
        last_estimation: nowIso,
        arrivals: [{ line: "15", destination: "LAGUNA", minutes: 4, estimated_arrival: in4Min }],
      },
    };
    const stopBState = {
      entity_id: "sensor.stop_b_proxima_guagua",
      state: in4Min,
      attributes: {
        stop_id: "9145",
        stop_name: "La Salle",
        polling_paused: false,
        manual_snapshot: false,
        last_estimation: nowIso,
        arrivals: [{ line: "905", destination: "MUELLE", minutes: 4, estimated_arrival: in4Min }],
      },
    };

    const baseHass: HomeAssistant = {
      language: "es",
      locale: { language: "es" },
      callService: vi.fn().mockResolvedValue(undefined),
      states: {
        "sensor.stop_a_proxima_guagua": stopAState,
        "sensor.stop_b_proxima_guagua": stopBState,
        "sensor.living_room_temperature": {
          entity_id: "sensor.living_room_temperature",
          state: "21.5",
          attributes: {},
        },
      },
    };

    const card = document.createElement("ha-titsa-card") as HaTitsaCard;
    card.setConfig({
      type: "custom:ha-titsa-card",
      accordion: false,
      entities: ["sensor.stop_a_proxima_guagua", "sensor.stop_b_proxima_guagua"],
    });
    card.hass = baseHass;
    document.body.appendChild(card);
    await card.updateComplete;

    // Both active stops open when accordion: false
    expect(card.shadowRoot!.querySelectorAll(".stop-section.expanded")).toHaveLength(2);

    const renderSpy = vi.spyOn(
      card as unknown as { render: () => unknown },
      "render",
    );

    // Unrelated entity update MUST NOT trigger render
    card.hass = {
      ...baseHass,
      states: {
        ...baseHass.states,
        "sensor.living_room_temperature": {
          entity_id: "sensor.living_room_temperature",
          state: "22.1",
          attributes: {},
        },
      },
    };
    await card.updateComplete;
    expect(renderSpy).not.toHaveBeenCalled();

    // Toggling accordion: true immediately collapses down to a single expanded stop
    card.setConfig({
      type: "custom:ha-titsa-card",
      accordion: true,
      entities: ["sensor.stop_a_proxima_guagua", "sensor.stop_b_proxima_guagua"],
    });
    await card.updateComplete;
    expect(card.shadowRoot!.querySelectorAll(".stop-section.expanded")).toHaveLength(1);
  });

  it("reorders multiple stops via drag-and-drop and up/down buttons in HaTitsaCardEditor while preserving YAML overrides", async () => {
    const hass = createHass();
    hass.states["sensor.la_salle_9145_proxima_guagua"] = {
      entity_id: "sensor.la_salle_9145_proxima_guagua",
      state: "unknown",
      attributes: { stop_id: "9145", stop_name: "La Salle", arrivals: [] },
    };
    hass.states["sensor.plaza_militar_2_9486_proxima_guagua"] = {
      entity_id: "sensor.plaza_militar_2_9486_proxima_guagua",
      state: "unknown",
      attributes: { stop_id: "9486", stop_name: "Plaza Militar 2", arrivals: [] },
    };

    const editor = document.createElement("ha-titsa-card-editor") as HaTitsaCardEditor;
    editor.hass = hass;
    editor.setConfig({
      type: "custom:ha-titsa-card",
      entities: [
        "sensor.tres_de_mayo_9386_proxima_guagua",
        {
          entity: "sensor.la_salle_9145_proxima_guagua",
          title: "La Salle Custom",
          lines: ["905"],
        },
        "sensor.plaza_militar_2_9486_proxima_guagua",
      ],
    });
    document.body.appendChild(editor);
    await editor.updateComplete;

    const root = editor.shadowRoot!;
    const form = root.querySelector("ha-form")! as HTMLElement & { schema: unknown };
    const initialSchemaRef = form.schema;

    // Schema stays memoized across unrelated hass updates
    editor.hass = { ...hass };
    await editor.updateComplete;
    expect(form.schema).toBe(initialSchemaRef);

    const items = root.querySelectorAll(".stop-order-item");
    expect(items).toHaveLength(3);
    expect(items[0].querySelector(".stop-order-label")?.textContent).toBe("Tres de Mayo");
    expect(items[1].querySelector(".stop-order-label")?.textContent).toBe("La Salle Custom");
    expect(items[2].querySelector(".stop-order-label")?.textContent).toBe("Plaza Militar 2");

    const emitted: TitsaCardConfig[] = [];
    editor.addEventListener("config-changed", (ev: Event) => {
      emitted.push((ev as CustomEvent<{ config: TitsaCardConfig }>).detail.config);
    });

    // HTML5 Drag & Drop: drag item 2 (Plaza Militar 2) onto item 0 (Tres de Mayo)
    items[2].dispatchEvent(new Event("dragstart", { bubbles: true }));
    items[0].dispatchEvent(new Event("dragover", { bubbles: true, cancelable: true }));
    items[0].dispatchEvent(new Event("drop", { bubbles: true, cancelable: true }));
    await editor.updateComplete;

    expect(emitted).toHaveLength(1);
    expect(emitted[0].entities).toEqual([
      "sensor.plaza_militar_2_9486_proxima_guagua",
      "sensor.tres_de_mayo_9386_proxima_guagua",
      {
        entity: "sensor.la_salle_9145_proxima_guagua",
        title: "La Salle Custom",
        lines: ["905"],
      },
    ]);

    // Accessible Move Up button on index 2 (La Salle Custom) moves it to index 1
    const updatedItems = root.querySelectorAll(".stop-order-item");
    expect(updatedItems[0].querySelector(".stop-order-label")?.textContent).toBe("Plaza Militar 2");
    const moveUpBtn = updatedItems[2].querySelectorAll<HTMLButtonElement>(".order-btn")[0];
    moveUpBtn.click();
    await editor.updateComplete;

    expect(emitted).toHaveLength(2);
    expect(emitted[1].entities).toEqual([
      "sensor.plaza_militar_2_9486_proxima_guagua",
      {
        entity: "sensor.la_salle_9145_proxima_guagua",
        title: "La Salle Custom",
        lines: ["905"],
      },
      "sensor.tres_de_mayo_9386_proxima_guagua",
    ]);
  });

  it("includes open_line_url: true in getStubConfig and keeps package.json, hacs.json, and CARD_VERSION in sync", async () => {
    const { CARD_VERSION, HaTitsaCard: CardClass } = await import("../src/index");
    const pkg = (await import("../package.json", { with: { type: "json" } })).default;
    const hacs = (await import("../hacs.json", { with: { type: "json" } })).default;

    expect(CardClass.getStubConfig().open_line_url).toBe(true);
    expect(CARD_VERSION).toBe(pkg.version);
    expect(hacs.filename).toBe("ha-titsa-card.js");
    expect(hacs.render_readme).toBe(true);
  });
});
