# Tarjeta TITSA para Home Assistant (`ha-titsa-card`)

[![CI](https://github.com/alejandrojara/ha-titsa-card/actions/workflows/ci.yml/badge.svg)](https://github.com/alejandrojara/ha-titsa-card/actions/workflows/ci.yml)
[![HACS](https://github.com/alejandrojara/ha-titsa-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/alejandrojara/ha-titsa-card/actions/workflows/hacs.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Tarjeta personalizada **no oficial** de Lovelace para **Home Assistant** con diseño estilo **marquesina TITSA** (y estilo **minimalista** nativo) para consultar en tiempo real las próximas guaguas de **TITSA (Tenerife)** junto con la integración [`alejandrojara/ha-titsa`](https://github.com/alejandrojara/ha-titsa).

> [!IMPORTANT]
> **Componente no oficial:** Este proyecto es una tarjeta comunitaria independiente desarrollada por terceros. **No está afiliado, patrocinado, avalado ni soportado oficialmente por Transportes Interurbanos de Tenerife, S.A. (TITSA) ni por el Cabildo Insular de Tenerife.** Para soporte o incidencias técnicas de esta tarjeta utiliza únicamente el [issue tracker de este repositorio](https://github.com/alejandrojara/ha-titsa-card/issues) y nunca los canales de atención al cliente de TITSA.

---

## Vista previa

### Tema claro

![Vista previa de ha-titsa-card en tema claro](docs/preview-light.png)

### Tema oscuro

![Vista previa de ha-titsa-card en tema oscuro](docs/preview-dark.png)

---

## Características principales

* **Dos estilos visuales integrados:**
  * **`marquesina` (predeterminado):** cabecera verde TITSA (`#75AD1C`) con código de parada (`#9386`), pastillas de línea, diferenciación automática de **líneas nocturnas (`97x`)** en azul noche y distintivos para llegadas **`Ahora`** e inminentes (`≤ 5 min`).
  * **`minimal`:** cabecera limpia adaptada al tema nativo de Home Assistant (claro y oscuro).
* **Configuración 100 % visual (sin YAML):** editor gráfico nativo (`<ha-form>`) con selector filtrado automáticamente a sensores de la integración `titsa` (compatible tanto con el sensor agregado `Próxima guagua` como con sensores individuales `Línea X`).
* **Cuenta atrás viva en local:** recalcula los minutos localmente cada 15 s a partir de `estimated_arrival` sin generar peticiones extra a `titsa.com`, y soporta tiempos aproximados (`>60 min`) y hora estimada opcional (`HH:MM`).
* **Tarjeta multi-parada con Acordeón Inteligente y resumen *peek*:** agrupa varias paradas (`entities: [...]`) en una sola tarjeta (retrocompatible con `entity:` para 1 parada).
  * **Fuera de sondeo / pausa:** cada parada ocupa una sola línea compacta (~52 px) con el chip `Consultar`. Al pulsarla, consulta bajo demanda **solo esa parada** (`button.press`), despliega sus líneas con **cuenta atrás de vigencia (`Manual · 2:45`) y micro-barra de progreso** (en ámbar en los últimos 30 s) y **vuelve a plegarse automáticamente** al vencer los 3 min si el sondeo automático está desactivado.
  * **Plegada con datos vigentes o sondeo activo:** muestra una mini-banda inferior de píldoras compactas (`[232 4 min] [15 4 min] [937 5 min] [934 5 min] [+3]`) para ver de golpe varias guaguas simultáneas sin recortar nombres largos de parada.
  * **Flexible:** múltiples paradas abiertas a la vez por defecto (u opción `accordion: true` para modo exclusivo), auto-despliegue configurable en ventana activa (`auto_expand_active`), **reordenación por arrastrar y soltar en el editor visual** (más botones `↑`/`↓` para móvil/teclado) y opción `collapse_when_paused` también para tarjetas individuales.
* **Interacción contextual (ficha de línea + refresco):**
  * Cuando se muestran llegadas, pulsar **toda la fila de una llegada** (marcada con un indicador sutil `›`) abre directamente la ficha oficial de esa línea en `titsa.com` en una nueva pestaña sin disparar refrescos ni consumir el *cooldown* de 30 s.
  * En tarjetas individuales, pulsar la **cabecera completa** (icono, título, `#código`, botón `↻`) o el **pie** (salvo `Ver N más`) actualiza los datos; en pausa / sin llegadas / no disponible, pulsar **en cualquier parte** actualiza los datos (si `tap_to_refresh` está activo).
  * En tarjetas multi-parada, pulsar una parada pausada la consulta y despliega; si ya tiene datos vigentes, pulsar su cabecera la pliega/despliega localmente sin gastar el *cooldown*, dejando su botón `↻` y su pie para refrescar.
  * La navegación a `titsa.com` se controla con `open_line_url` (activa por defecto y desacoplada de `tap_to_refresh`), ideal para desactivarla en paneles kiosco o tablets de pared.
* **Refresco bajo demanda con detección automática:** descubre automáticamente el botón `button.<parada>_actualizar` de cada dispositivo (sin depender del idioma ni del `entity_id`), con indicador de carga y aviso de *cooldown* de 30 s independientes por parada.
* **Expansión sin recargar:** si hay más guaguas que `max_arrivals`, el enlace **`Ver N más`** despliega el resto sin disparar una nueva consulta.
* **Preparada para vistas por Secciones (*Sections*):** implementa `getGridOptions()` y `getCardSize()`, localización automática en **español e inglés**, modo compacto y filtro opcional de líneas a nivel de tarjeta o por parada.
* **Paquete único autocontenido:** un solo archivo ES module (`ha-titsa-card.js`, ~27 KB gzip) sin dependencias externas en tiempo de ejecución.

---

## Requisitos previos

Necesitas tener instalada y configurada la integración comunitaria **[`alejandrojara/ha-titsa`](https://github.com/alejandrojara/ha-titsa)** en tu instancia de Home Assistant.

---

## Instalación

### Mediante HACS (recomendado)

[![Añadir repositorio a HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=alejandrojara&repository=ha-titsa-card&category=plugin)

1. Pulsa el botón superior (o añade `https://github.com/alejandrojara/ha-titsa-card` como repositorio personalizado de categoría **Dashboard** / **Lovelace** en HACS).
2. Instala **TITSA Card**.
3. Recarga el navegador (caché forzada) cuando HACS te lo indique.

### Instalación manual

1. Descarga `ha-titsa-card.js` desde la última [Release](https://github.com/alejandrojara/ha-titsa-card/releases).
2. Cópialo en `<config>/www/ha-titsa-card.js`.
3. Añade el recurso en **Ajustes → Paneles de control → ⋮ → Recursos**:
   * **URL:** `/local/ha-titsa-card.js`
   * **Tipo de recurso:** `Módulo JavaScript`

---

## Interacción contextual

| Estado / Zona | Acción al pulsar | Depende de |
| :--- | :--- | :--- |
| **Fila completa de llegada** (con `›`) | Abre la ficha de la línea en `titsa.com` en nueva pestaña (`linea-015`, `linea-905`, o índice general para lanzaderas especiales) sin consumir el *cooldown* | `open_line_url: true` |
| **Parada plegada en pausa** *(modo multi-parada)* | Consulta bajo demanda (`button.press`) solo esa parada y despliega sus líneas; se auto-pliega al vencer la vigencia (3 min) | `tap_to_refresh: true` |
| **Cabecera de parada con datos vigentes** *(modo multi-parada)* | Pliega o despliega localmente (mostrando la mini-banda *peek* de próximas guaguas al plegar) sin consumir el *cooldown* | *(siempre activo)* |
| **Cabecera completa** *(modo 1 parada)* | Actualiza la parada mediante `button.press` | `tap_to_refresh: true` |
| **Botón `↻`** / **«Consultar ahora»** | Actualiza la parada correspondiente mediante `button.press` | *(siempre activo si existe el botón)* |
| **Pie** (hora de actualización / etiqueta `Manual`) | Actualiza la parada mediante `button.press` | `tap_to_refresh: true` |
| **Enlace `Ver N más` / `Ver menos`** | Despliega o contrae la lista localmente sin refrescar | *(siempre activo)* |
| **Tarjeta completa en pausa / sin llegadas / no disponible** *(modo 1 parada)* | Actualiza la parada mediante `button.press` | `tap_to_refresh: true` |

---

## Configuración

### Editor visual (recomendado)

1. Edita tu panel de Home Assistant y pulsa **Añadir tarjeta**.
2. Busca **`Tarjeta de parada TITSA`** *(o **`TITSA Bus Stop Card`** si usas Home Assistant en inglés)*.
3. Selecciona **una o varias paradas TITSA** en el selector principal: con 1 parada funciona en modo individual (con opción `collapse_when_paused`); al elegir 2 o más activa automáticamente el **modo multi-parada agrupado** con reordenación mediante **arrastrar y soltar** (y botones `↑`/`↓` para móvil y teclado) y sus opciones (`accordion` y `auto_expand_active`). Los *overrides* avanzados por parada definidos en YAML se preservan al editar o reordenar desde la interfaz.

### Configuración en YAML

#### Ejemplo 1: Tarjeta multi-parada unificada (Acordeón Inteligente)

```yaml
type: custom:ha-titsa-card
style: minimal
show_arrival_time: true
accordion: false
auto_expand_active: true
entities:
  - sensor.tres_de_mayo_9386_proxima_guagua
  - sensor.la_salle_9145_proxima_guagua
  - sensor.plaza_militar_1_9151_proxima_guagua
  - sensor.hospital_la_candelaria_1581_proxima_guagua
  - entity: sensor.plaza_militar_2_9486_proxima_guagua
    title: Plaza Militar 2 (014)
    lines:
      - "14"
      - "26"
```

#### Ejemplo 2: Tarjeta individual estilo marquesina completo

```yaml
type: custom:ha-titsa-card
entity: sensor.tres_de_mayo_9386_proxima_guagua
style: marquesina
max_arrivals: 5
show_arrival_time: true
show_footer: true
tap_to_refresh: true
open_line_url: true
collapse_when_paused: false
```

#### Ejemplo 3: Estilo minimalista compacto para panel kiosco / pared

```yaml
type: custom:ha-titsa-card
entity: sensor.intercambiador_laguna_2625_proxima_guagua
title: Vuelta a Santa Cruz
style: minimal
compact: true
max_arrivals: 3
lines:
  - "15"
  - "105"
  - "20"
show_arrival_time: true
show_route_name: true
open_line_url: false
```

### Referencia de opciones

| Opción | Tipo | Predeterminado | Descripción |
| :--- | :--- | :--- | :--- |
| `entity` | `string` | *(obligatoria si no usas `entities`)* | Entidad `sensor.*` única de `ha-titsa` (sensor agregado `Próxima guagua` o individual `Línea X`). |
| `entities` | `(string \| object)[]` | — | Lista de paradas `sensor.*` de `ha-titsa`. Con 2 o más activa el **Acordeón Inteligente**; en YAML cada elemento puede ser un `string` o un objeto `{ entity, title?, lines?, max_arrivals?, refresh_entity? }`. |
| `style` | `"marquesina" \| "minimal"` | `"marquesina"` | Estilo visual de la cabecera. En modo multi-parada, `marquesina` muestra siempre la cabecera resumen y `minimal` la oculta si no se indica `title`. |
| `title` | `string` | `stop_name` / `Paradas TITSA` | Título personalizado opcional para la parada o cabecera global multi-parada. |
| `max_arrivals` | `number` (`1`–`12`) | `5` | Número máximo de llegadas visibles antes del botón «Ver N más». |
| `lines` | `string[]` | *(todas)* | Filtro adicional de códigos de línea a nivel de tarjeta (p. ej. `["15", "233"]`); puede sobrescribirse por parada en `entities`. |
| `compact` | `boolean` | `false` | Reduce el espaciado vertical para paneles densos o móvil. |
| `show_arrival_time` | `boolean` | `false` | Muestra la hora estimada (`HH:MM`) bajo los minutos restantes. |
| `show_route_name` | `boolean` | `false` | Muestra el nombre completo de la línea bajo el destino. |
| `show_footer` | `boolean` | `true` | Muestra el pie con la hora de última estimación, etiqueta `Manual` y botón de expansión. |
| `tap_to_refresh` | `boolean` | `true` | Permite actualizar al pulsar zonas de refresco (o consultar paradas pausadas al pulsarlas en modo multi-parada). |
| `open_line_url` | `boolean` | `true` | Abre la ficha oficial de la línea en `titsa.com` (nueva pestaña) al pulsar cualquier fila de llegada, mostrando un chevron `›` sutil. Desacoplada de `tap_to_refresh`; ponla a `false` en paneles kiosco/pared. |
| `accordion` | `boolean` | `false` | *(Multi-parada)* Modo acordeón exclusivo: mantiene como máximo 1 parada desplegada a la vez. |
| `auto_expand_active` | `boolean` | `true` | *(Multi-parada)* Despliega automáticamente las paradas cuando entra su ventana de sondeo activo; en `false` permanecen plegadas mostrando la mini-banda *peek*. |
| `collapse_when_paused` | `boolean` | `false` | *(1 parada)* Compacta la tarjeta en una sola cabecera horizontal cuando el sondeo está en pausa. |
| `refresh_entity` | `string` | *(auto)* | *(1 parada)* Sobrescribe manualmente la entidad `button.*` usada al actualizar (por defecto se detecta automáticamente por dispositivo o nombre). |

---

## Desarrollo local

```bash
npm ci
npm run typecheck
npm run test
npm run build
```

El paquete compilado se genera en `dist/ha-titsa-card.js`.

---

## Aviso legal

* **Componente no oficial y ausencia de afiliación:** `ha-titsa-card` es software libre e independiente de la comunidad, **no oficial y sin soporte, respaldo ni vinculación comercial o técnica con Transportes Interurbanos de Tenerife, S.A. (TITSA) ni con el Cabildo Insular de Tenerife**. El nombre *TITSA* es una marca registrada de su respectivo titular y se emplea únicamente con fines descriptivos y de interoperabilidad.
* **Exclusión de garantías:** Esta tarjeta se proporciona *«tal cual»* (*as is*), sin garantía de ningún tipo, y depende de los datos expuestos localmente por la integración `ha-titsa` en Home Assistant.

---

## Licencia

Distribuido bajo licencia [MIT](LICENSE).
