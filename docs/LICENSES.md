# Licencias de contenido, fuentes, iconos y software

Regla: nada con derechos entra en la app sin licencia verificada. En base de datos, cada
fuente tiene una fila en `content.content_licenses` con estado `pending` → `verified`, la URL,
el hash SHA‑256 de la página de licencia descargada (evidencia), quién verificó y cuándo.
Un trigger impide publicar contenido cuya licencia no esté `verified`.

## Textos bíblicos

| Código | Obra                  | Licencia                                                                                                                | Fuente oficial del texto                              | Página de licencia                       | Estado en BD                             |
| ------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------- | ---------------------------------------- |
| BSB    | Berean Standard Bible | Dominio público (dedicada el 30/04/2023)                                                                                | eBible.org `engbsb_usfm.zip` (edición del 7 dic 2026) | https://berean.bible/terms.htm           | `pending` — pendiente de revisión humana |
| WEB    | World English Bible   | Dominio público. «World English Bible» es marca de eBible.org: solo se puede usar el nombre para el texto sin modificar | eBible.org `eng-web_usfm.zip` (7 dic 2026)            | https://ebible.org/eng-web/copyright.htm | `pending`                                |
| KJV    | King James Version    | Dominio público salvo en el Reino Unido (patente de letras de la Corona) → oculta para `GB`                             | eBible.org `eng-kjv_usfm.zip` (15 nov 2026)           | https://ebible.org/kjv/copr.htm          | `pending`                                |

Obligaciones prácticas:

- Mostrar el nombre completo de la traducción y su condición (`SourceBadge`) junto al texto.
- WEB: no llamar «World English Bible» a un texto modificado. LUMEN no modifica el texto
  (verificado palabra por palabra contra el export VPL de eBible.org; ver `PROGRESS.md`).
- KJV: no ofrecerla con cuenta de tienda del Reino Unido (`excluded_countries = {GB}`).
- Los apócrifos de la KJV **no** se importan (pendiente de decisión; ver `DECISIONS.md` D-13).

Para pasar una licencia a `verified` una persona con nombre debe leerla:
`pnpm bible:import verify-license --translation BSB --reviewer "Nombre Apellido" [--publish]`.

## Fuentes tipográficas

| Fuente                       | Licencia                  | Origen                                                     |
| ---------------------------- | ------------------------- | ---------------------------------------------------------- |
| Newsreader (Production Type) | SIL Open Font License 1.1 | `@expo-google-fonts/newsreader` (paquete MIT; fuentes OFL) |
| Inter (Rasmus Andersson)     | SIL Open Font License 1.1 | `@expo-google-fonts/inter` (paquete MIT; fuentes OFL)      |

La OFL permite incrustarlas en la app; no se venden por separado. Si se distribuyen los
archivos de fuente con otra app o web, conservar el aviso OFL.

## Iconos e imágenes

- **Lucide** (`lucide-react-native`): licencia ISC (los iconos derivados de Feather, MIT).
- Iconos de app y splash en `apps/mobile/assets/`: **los genéricos de la plantilla de Expo**
  (MIT). Son provisionales y deben sustituirse por la identidad de LUMEN antes de publicar.
- No hay fotografías ni ilustraciones en la Fase 1.

## Software (principales dependencias)

Todas con licencias permisivas: Expo 58 y React Native 0.88 (MIT), React (MIT), Expo Router
(MIT), Reanimated / Gesture Handler (MIT), TanStack Query (MIT), Zustand (MIT), i18next y
react-i18next (MIT), supabase-js (MIT), zod (MIT), fflate (MIT), pg (MIT), Turborepo (MIT),
Vitest / Jest (MIT), ESLint (MIT), Prettier (MIT), Supabase CLI (MIT).
Ningún SDK de IA ni de analítica está instalado.
