# Licencias de contenido, fuentes, iconos y software

Regla: nada con derechos entra en la app sin licencia verificada. En base de datos, cada
fuente tiene una fila en `content.content_licenses` con estado `pending` → `verified`, la URL,
el hash SHA‑256 de la página de licencia descargada (evidencia), quién verificó y cuándo.
Un trigger impide publicar contenido cuya licencia no esté `verified`.

## Textos bíblicos

| Código | Obra                  | Licencia                                                                                                                | Fuente oficial del texto                              | Página de licencia                       | Estado en BD                  |
| ------ | --------------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------- | ----------------------------- |
| BSB    | Berean Standard Bible | Dominio público (dedicada el 30/04/2023)                                                                                | eBible.org `engbsb_usfm.zip` (edición del 7 dic 2026) | https://berean.bible/terms.htm           | `verified` — Paul, 12/12/2026 |
| WEB    | World English Bible   | Dominio público. «World English Bible» es marca de eBible.org: solo se puede usar el nombre para el texto sin modificar | eBible.org `eng-web_usfm.zip` (7 dic 2026)            | https://ebible.org/eng-web/copyright.htm | `verified` — Paul, 12/12/2026 |
| KJV    | King James Version    | Dominio público salvo en el Reino Unido (patente de letras de la Corona) → oculta para `GB`                             | eBible.org `eng-kjv_usfm.zip` (15 nov 2026)           | https://ebible.org/kjv/copr.htm          | `verified` — Paul, 12/12/2026 |

Obligaciones prácticas:

- Mostrar el nombre completo de la traducción y su condición (`SourceBadge`) junto al texto.
- WEB: no llamar «World English Bible» a un texto modificado. LUMEN no modifica el texto
  (verificado palabra por palabra contra el export VPL de eBible.org; ver `PROGRESS.md`).
- KJV: no ofrecerla con cuenta de tienda del Reino Unido (`excluded_countries = {GB}`).
- La KJV incluye los apócrifos de la edición de 1611 (aprobado; ver `DECISIONS.md` D-13).

Para pasar una licencia a `verified` una persona con nombre debe leerla:
`pnpm bible:import verify-license --translation BSB --reviewer "Nombre Apellido" [--publish]`.

### Revisión asignada a Paul (12/12/2026)

La propietaria designó a **Paul** para revisar las licencias y el 12/12/2026 confirmó que
están revisadas. Se registró con `verify-license --reviewer "Paul"` (sin apellido, por decisión de
la propietaria) y el texto de la app se volvió a generar como verificado; el texto no cambió.

- [x] **BSB** — https://berean.bible/terms.htm: el texto está dedicado al dominio público
      (desde el 30/04/2023) y se puede incluir en una app de pago sin permiso ni regalías.
- [x] **WEB** — https://ebible.org/eng-web/copyright.htm: el texto es de dominio público y el
      nombre «World English Bible» solo se usa para el texto sin modificar.
- [x] **KJV** — https://ebible.org/kjv/copr.htm: dominio público fuera del Reino Unido; en el
      Reino Unido la protege la patente de letras de la Corona. LUMEN la oculta para `GB` y no
      la incluye dentro de la app (D-23).

Cuando exista la base de datos del servidor, hay que registrar lo mismo allí
(`verify-license --translation <código> --reviewer "Paul" --publish`).

## Contenido de estudio

Los textos de `content/` los redacta Claude como borrador durante el desarrollo (D-25) y los
revisa Paul; pertenecen a LUMEN. Las citas bíblicas que incluyen son de la BSB o la WEB (dominio
público) y se comprueban palabra por palabra.

## Música

Ninguna canción entra en una versión de tienda sin que una persona haya comprobado quién tiene
los derechos (grabación y letra) y que la app puede reproducirla: `licence: verified`, con
`licence_verified_by` y `licence_verified_at` en su archivo de `content/music/` (D-27).

- **Canciones de «Echoes of the Psalms» (SUNO)**: la propietaria las hace con el plan **SUNO
  Premier** (confirmado el 12/12/2026). Los planes de pago de SUNO dan la propiedad y el uso
  comercial de las canciones creadas **mientras la suscripción está activa**; las hechas con el
  plan gratuito no lo tienen. No se pudieron leer las condiciones actuales de SUNO desde el
  entorno de desarrollo: la propietaria las confirma. Cada canción se marca `licence: verified`
  al añadirla, indicando que se hizo con Premier. Las letras se basan en salmos de dominio
  público.
- **DEMO · Test tone** (`content/demo/music/`): tono generado con ffmpeg por el equipo, sin
  música, voz ni obra de terceros. Solo para pruebas; nunca en la tienda.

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
- No hay fotografías. Las ilustraciones (D-43) son ocho acuarelas **originales** dibujadas con
  código para LUMEN (`content/illustrations/*.svg`, sin imágenes de terceros ni generadores de
  imágenes): son propiedad del proyecto. La imagen del versículo para compartir (D-41)
  se dibuja con código: degradados, el texto BSB (dominio público) y las fuentes Newsreader e
  Inter (OFL).

## Software (principales dependencias)

Todas con licencias permisivas: Expo 58 y React Native 0.88 (MIT), React (MIT), Expo Router
(MIT), Reanimated / Gesture Handler (MIT), TanStack Query (MIT), Zustand (MIT), i18next y
react-i18next (MIT), expo-audio (MIT), supabase-js (MIT), zod (MIT), fflate (MIT), pg (MIT), Turborepo (MIT),
Vitest / Jest (MIT), ESLint (MIT), Prettier (MIT), Supabase CLI (MIT), @noble/ciphers y @noble/hashes (MIT; cifrado del diario, D-35), expo-crypto (MIT), expo-notifications (MIT; solo recordatorios locales, D-38), react-native-view-shot y expo-sharing (MIT; imagen del versículo para compartir, D-41).
Ningún SDK de IA ni de analítica está instalado.
