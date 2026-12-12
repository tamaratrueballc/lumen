# Sistema de diseño

Premium, cálido, contemplativo y editorial; accesible para público de 50+ años.
Fuente de verdad: `packages/ui-tokens` (colores, tipografía, espaciado, radios, movimiento,
iconos) y `apps/mobile/src/components` (componentes base).

Implementación: **StyleSheet de React Native + tokens propios** (no NativeWind; ver
`DECISIONS.md` D-04).

## Color

Valores de la Fase 0 sin cambios. Las filas marcadas _derivado_ no estaban en el brief; se
calcularon para cumplir el contraste AA y fueron **aprobadas el 11/12/2026**.

| Token            | Claro                | Oscuro               | Uso                                                       |
| ---------------- | -------------------- | -------------------- | --------------------------------------------------------- |
| background       | `#F7F4ED`            | `#111A16`            | fondo de pantalla                                         |
| surface          | `#FFFFFF`            | `#1B2821`            | tarjetas, hojas                                           |
| surfaceSecondary | `#ECE9E0`            | `#24352A`            | campos, chips, esqueletos                                 |
| primary          | `#344D40`            | `#9DB59D` _derivado_ | botones, enlaces, selección                               |
| onPrimary        | `#FFFFFF` _derivado_ | `#111A16` _derivado_ | texto sobre `primary`                                     |
| primaryLight     | `#809780`            | `#5F7A66` _derivado_ | decorativo (nunca texto)                                  |
| accent           | `#C5A978`            | `#D4C19A`            | relleno, borde, icono — **nunca texto sobre fondo claro** |
| textPrimary      | `#252D29`            | `#F2EFE6`            | texto principal                                           |
| textSecondary    | `#5E665D`            | `#A7B5A7`            | texto secundario                                          |
| border           | `#E1E3D9`            | `#2F4236` _derivado_ | separadores                                               |
| success          | `#648B6B`            | `#8FB596` _derivado_ | relleno/icono                                             |
| successText      | `#466B4C` _derivado_ | `#8FB596` _derivado_ | texto de éxito                                            |
| error            | `#C66A63`            | `#E8958E` _derivado_ | relleno/icono                                             |
| errorText        | `#9E4B44` _derivado_ | `#E8958E` _derivado_ | texto de error                                            |

### Contraste WCAG (calculado y comprobado por `packages/ui-tokens/test/contrast.test.ts`)

Relación frente a background / surface / surfaceSecondary. AA texto normal ≥ 4.5; texto grande
e iconos ≥ 3.

| Color                   | Claro                 | Oscuro                | Conclusión                            |
| ----------------------- | --------------------- | --------------------- | ------------------------------------- |
| textPrimary             | 12.87 / 14.13 / 11.64 | 15.44 / 13.31 / 11.29 | AA ✔                                  |
| textSecondary           | 5.41 / 5.94 / 4.89    | 8.29 / 7.15 / 6.06    | AA ✔ (el brief pedía comprobarlo)     |
| primary                 | 8.38 / 9.20 / 7.58    | 8.05 / 6.95 / 5.89    | AA ✔                                  |
| onPrimary sobre primary | 9.20                  | 8.05                  | AA ✔                                  |
| primaryLight            | 2.87 / 3.15 / 2.60    | 3.77 / 3.25 / 2.76    | ✘ solo decorativo                     |
| accent                  | 2.05 / 2.25 / 1.86    | 10.05 / 8.67 / 7.35   | ✘ en claro: nunca texto               |
| success                 | 3.51 / 3.86 / 3.18    | 7.79 / 6.72 / 5.70    | ✘ en claro como texto → `successText` |
| successText             | 5.51 / 6.06 / 4.99    | igual que success     | AA ✔                                  |
| error                   | 3.39 / 3.72 / 3.07    | 7.71 / 6.65 / 5.64    | ✘ en claro como texto → `errorText`   |
| errorText               | 5.39 / 5.93 / 4.88    | igual que error       | AA ✔                                  |

### Colores de subrayado (`highlightColors`)

Fondos detrás del texto de lectura; el texto conserva `textPrimary` y su contraste se comprueba
en `contrast.test.ts` (AA en claro y oscuro).

| Nombre | Claro     | Oscuro    |
| ------ | --------- | --------- |
| gold   | `#F3E4BF` | `#4D4226` |
| sage   | `#DCE7D8` | `#2E4636` |
| rose   | `#EEDDEA` | `#47333F` |
| sky    | `#DCE6F0` | `#2D3D4B` |

## Tipografía (OFL)

- **Newsreader** (serif): títulos, versículos, citas. Pesos 400, 500, 600 + cursiva 400.
- **Inter** (sans): interfaz. Pesos 400, 500, 600.
- Se cargan desde `@expo-google-fonts/*` importando solo esos 7 archivos.
- Interfaz 17 px. Lectura bíblica 20 px por defecto, ajustable 16–32 en pasos de 2, interlineado
  1.6. Todas las variantes respetan el tamaño de texto del sistema (`allowFontScaling`).
- Variantes: display, title, heading, body, bodyStrong, label, caption, eyebrow (etiqueta en
  mayúsculas sobre un título), editorial, quote.

## Espacio, forma, movimiento, iconos

- Espaciado 4 / 8 / 12 / 16 / 24 / 32 / 48 · radios 12 (controles) / 16 (tarjetas) / 24 (hojas)
  / 999 — formas suaves de la dirección visual aprobada el 11/12/2026.
- Objetivo táctil mínimo 48×48 (`touchTarget`), también en iconos (hitSlop).
- Animaciones 150 / 250 ms; **0 ms** cuando el sistema pide reducir movimiento
  (`ThemeProvider` usa `useReducedMotion`).
- Iconos Lucide de línea, trazo 1.75.

## Componentes base

Button, IconButton (etiqueta de accesibilidad obligatoria), Text (editorial y UI), VerseText,
Card, ListItem, Sheet, SegmentedTabs («Tabs»), Chip, Toggle, TextField, Banner, Skeleton,
EmptyState, ErrorState, ComingSoon, MiniPlayer (maqueta sin controles), SourceBadge, Screen,
StackHeader, Tile (tarjeta de media anchura; sin `onPress` es solo informativa) y Artwork. Todos admiten claro/oscuro vía `useTheme()` y obtienen sus textos de i18n.

## Dirección visual (aprobada el 11/12/2026)

Basada en las maquetas de «App Biblia» que eligió la propietaria: fondo crema, verde bosque,
títulos con serifa, tarjetas blancas redondeadas, y **degradados suaves en lugar de fotos**.

- `Artwork` dibuja esos degradados con `react-native-svg` (ya instalado): variantes `dawn`,
  `sand` (claras, para texto oscuro o sin texto) y `sage`, `earth`, `forest`, `night` (oscuras
  abajo a la izquierda, para texto blanco ≥ 4.5:1). Es decorativo: oculto a lectores de pantalla.
  No hay imágenes con licencia que verificar.
- Bienvenida: ilustración arriba que se funde con el fondo, «LUMEN» en `eyebrow`, título
  `display`, puntos de progreso, Continuar y Saltar.
- Hoy: fecha y saludo, versículo del día sobre `forest` (con Compartir), tarjeta de devocional y
  accesos a Biblia y Escuchar. Mi fe: perfil, rejilla de 4 `Tile`, «Mi momento diario» sin rachas.
- Mini reproductor sobre `primary` con miniatura `sand`.
- Iconos de pestañas: House, BookText, BookOpen, Headphones, Heart.
- Lo que aún no existe sigue mostrándose como «Coming soon»: las maquetas usan datos de ejemplo
  (nombre, contadores, canciones, precios) que **no** se han copiado a la app.
