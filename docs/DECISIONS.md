# Registro de decisiones técnicas

Formato: contexto → decisión → consecuencias. «Pendiente de aprobación» = necesita el visto
bueno de la propietaria antes de la Fase 2.

## D-01 · Versiones del stack (comprobadas en el registro npm el 11/12/2026)

Expo SDK 58 (`expo ~58.1.2`), React Native 0.88.2, React 19.3, Expo Router 58, Reanimated 4.7

- react-native-worklets 0.13, Gesture Handler 3.3, TanStack Query 5, Zustand 5, i18next 27 +
  react-i18next 18, supabase-js 2.120, zod 4, Supabase CLI 3.6, Turborepo 2, pnpm 10, Node 22.

* **TypeScript 6.0**, no 7: Expo 58 fija `typescript ~6.0`. Se revisará cuando Expo adopte TS 7.
* **ESLint 9.39**, no 10: `eslint-config-expo` usa `eslint-plugin-react`, que aún no es
  compatible con ESLint 10.
* Supabase CLI 3 usa `config.jsonc` (no `config.toml`).

## D-02 · Monorepo pnpm + Turborepo, `node-linker=hoisted`

React Native y Metro funcionan con enlaces simbólicos, pero `hoisted` evita problemas conocidos
con módulos nativos y autolinking. Los paquetes internos se consumen como TypeScript fuente
(sin compilar), resuelto por Metro y por `moduleResolution: Bundler`.

## D-03 · Expo Router con `expo-router/js-tabs`

En Expo Router 58 `Tabs` desde `expo-router` está obsoleto en favor de pestañas nativas.
Usamos las pestañas JS porque permiten una `tabBar` propia: el **MiniPlayer persistente va
encima de `BottomTabBar`**, cosa que las pestañas nativas no permiten hoy.

## D-04 · Estilos: StyleSheet + tokens propios (no NativeWind)

Prueba aislada de NativeWind 4.2.7 (Tailwind 3.4) con Expo 58:

- requiere `tailwind.config.js`, `global.css`, `babel.config.js` propio (jsxImportSource +
  plugin), `withNativeWind` en Metro y un `.d.ts`;
- con TS 6 falla `import './global.css'` (TS2882) hasta añadir declaraciones;
- falló el bundle («Cannot find module 'babel-preset-expo'») hasta instalarlo explícitamente;
- después el export iOS funcionó, pero el comportamiento en ejecución no se pudo verificar sin
  simulador; NativeWind 5 (para Tailwind 4) solo está en RC.

Decisión: **StyleSheet + `@lumen/ui-tokens` + `useTheme()`**. Menos dependencias y
configuración, tipos estrictos en todos los estilos, tema claro/oscuro sin capa de
compilación, y los mismos tokens servirán a la web. Coste: algo más de código por componente.

## D-05 · i18n con instancia propia y regla de lint

`i18next` + `react-i18next`, idioma base `en`; `es` existe vacío y no está habilitado
(`ENABLED_LOCALES = ['en']`). Claves tipadas (augmentación de `CustomTypeOptions`).
ESLint `react/jsx-no-literals` prohíbe texto literal en JSX y una prueba verifica que toda clave
usada en `t('…')` existe en `en.json`.

## D-06 · Pruebas de base de datos sin Docker

El contenedor de desarrollo no tiene Docker, así que `supabase start` no era posible.
Las migraciones se prueban en PostgreSQL 16 con pgTAP y un _shim_ mínimo de Supabase
(`supabase/tests/local/supabase_shim.sql`: roles `anon/authenticated/service_role`,
`auth.users`, `auth.uid()`). Las mismas pruebas deberían correr con `supabase test db`, **pero
no se ha comprobado** en un stack Supabase real (PostgreSQL 17). Pendiente: ejecutarlas con
Docker antes de usar un proyecto alojado.

## D-07 · Esquemas expuestos por la API

PostgREST expone `content`, `private` y `ops` (además de `public`, vacío). La seguridad está en
RLS + privilegios: `content` y `ops` son de solo lectura para la app; `private` solo filas
propias; `anon` no tiene ningún privilegio en `private`. Lo comprueban las pruebas 001–006.

## D-08 · Consentimientos al registrarse

Con confirmación de email activada no hay sesión tras el registro, así que el cliente no puede
escribir en `private.user_consents`. Las versiones aceptadas viajan en los metadatos del alta y
el trigger `handle_new_user` (SECURITY DEFINER, `search_path` fijo) crea perfil, ajustes y
consentimientos validando el formato. La tabla es solo de inserción (sin update/delete).

## D-09 · Exportación y eliminación de cuenta

`private.export_my_data()` (SECURITY INVOKER: solo ve lo que RLS permite) devuelve JSON con
todas las filas del usuario. `private.delete_my_account()` borra `auth.users` y todo cae en
cascada. La app los ofrece en _My faith → Privacy_.

## D-10 · Ajustes: local primero, servidor si hay sesión

Zustand persistido en AsyncStorage guarda traducción, tamaño, tema e idioma (sin cuenta
también). Al iniciar sesión gana la copia del servidor; después los cambios locales se suben
con _debounce_. La sesión de Supabase se guarda en SecureStore (troceada).

## D-11 · País de la tienda: módulo nativo propio (decidido 11/12/2026)

`pickCountry(storefront, deviceRegion)` prefiere el país de la cuenta de la tienda y, si no hay,
usa la región del dispositivo, indicando la fuente. Se eligió un **módulo nativo local**
(`apps/mobile/modules/store-country`, nombre nativo `LumenStoreCountry`) en vez de RevenueCat:
no depende de un tercero ni de una cuenta, no envía datos fuera del dispositivo y está
disponible ya, antes de la suscripción.

- iOS: StoreKit 2 `Storefront.current?.countryCode` (alfa‑3 → alfa‑2 con la tabla de `packages/core`).
- Android: Play Billing 9.2.1 `getBillingConfigAsync().countryCode`. Cuando llegue RevenueCat,
  que también usa Play Billing, Gradle unificará la versión.
- En JS hay un tiempo límite de 4 s y cualquier error cuenta como «desconocido».
  **Aún no compilado**: este entorno no tiene Xcode ni Android SDK. Hay que probarlo con un
  _development build_ (`npx expo run:ios` / `run:android`). En Expo Go se usa la región del dispositivo.

## D-12 · País desconocido oculta las traducciones restringidas (aprobado 11/12/2026)

Si no se conoce el país, `isTranslationAvailable` oculta las traducciones con
`excluded_countries` (hoy solo KJV). Es la opción conservadora frente a los derechos de la Corona.

## D-13 · Canon por traducción — KJV con apócrifos (aprobado 11/12/2026)

BSB: canon protestante (66 libros). WEB: 81 libros (protocanónicos + deuterocanónicos; Ester
griega, Daniel griego, 1–2 Esdras, Oración de Manasés, Salmo 151…). KJV: 66 libros + los 14 de los
apócrifos de la edición de 1611 tal como los publica eBible.org (80 libros, 36 822 versículos);
su `canon` pasa a `ecumenical` (= incluye deuterocanónicos/apócrifos; migración
`20261211110000`). En la KJV «Ester (adiciones)» se numera 10:4–16:24 como en la Vulgata: el
importador admite rangos de capítulos por edición (`chapterRanges`). La Carta de Jeremías es
Baruc 6. `checkBookAvailability` avisa cuando un libro no existe en la traducción activa.

## D-14 · Fidelidad del texto bíblico

Parser USFM propio (sin dependencias) que **falla ante cualquier marcador desconocido** en vez
de adivinar. Se guarda texto + _spans_ (palabras de Jesús, añadidos del traductor, nombre
divino, etiqueta de hablante) + encabezados, párrafos y poesía; se descartan notas, números
Strong y referencias paralelas. Verificación automática contra el export VPL oficial de eBible:
**BSB 31 086, WEB 38 029 y KJV 36 822 versículos idénticos (100 %)**.

Etiquetas de hablante del Cantar (WEB), decidido 11/12/2026: cuando una etiqueta (`\sp`) aparece
dentro de un versículo (1:4, 5:1, 6:13, 8:5) se conserva en su sitio, como la publica eBible,
marcada con el span `speaker`; la app debe mostrarla como etiqueta (no como texto bíblico) y
omitirla al copiar o leer en voz alta. Si la etiqueta está entre versículos, es el encabezado
del versículo siguiente.

## D-15 · Correspondencias de versificación

`bible_verse_mappings` registra, frente a la KJV, versículos ausentes, extra o renumerados.
BSB: 16; WEB: 10 (incluida la doxología de Romanos 16:25‑27, que WEB coloca en 14:24‑26 y hoy
se registra como «absent/extra» y no como «renumbered»; mejora prevista en la Fase 2).

## D-16 · Publicación bloqueada por licencia

Las traducciones se importan con `is_active = false`. Un trigger impide activarlas si su
licencia no está `verified`, y otro impide degradar una licencia con contenido publicado.
`verify-license` exige `--reviewer "Nombre"`: la verificación la hace una persona.

## D-17 · Proveedores de acceso

Email con contraseña (mínimo 10 caracteres, confirmación por email). Apple y Google están
configurados pero **desactivados** (`config.jsonc`, `ops.app_configuration`,
`app.config.ts → extra.authProviders`) porque requieren cuentas de pago/desarrollador.
Se puede usar toda la app sin cuenta.

## D-18 · Telemetría desactivada en herramientas

`supabase telemetry disable` y `turbo telemetry disable` (el CLI intentaba contactar con
PostHog/Vercel). Ninguna analítica en la app.

## D-19 · Pruebas de la app con Jest

`jest-expo` + Testing Library 14 (render asíncrono). Reanimated 4 no arranca bajo Jest (su mock
necesita Worklets nativo), así que `jest.setup.js` sustituye la pequeña parte de la API que
usamos; `lucide-react-native` se resuelve a su build CommonJS en Jest.

## D-20 · Textos legales y consentimiento para datos religiosos (11/12/2026)

Borradores de Términos y Política de privacidad (versión `2026-12-11`, en inglés) en
`packages/i18n/src/legal/*.en.json`, legibles dentro de la app sin conexión (`/legal/terms`,
`/legal/privacy`) y copiados a `docs/legal/` con `pnpm legal:md`. Pendientes de revisión legal y
de completar los datos del titular.
Como notas, subrayados y lectura pueden revelar creencias religiosas (categoría especial, RGPD
art. 9), el alta pide un **segundo consentimiento explícito**, separado y sin marcar
(`religious_data`), que se registra en `private.user_consents` (migración `20261211120000`).
Sin cuenta no se guarda nada en el servidor.

## D-21 · Vista previa web para revisar la app en el ordenador (11/12/2026)

A petición de la propietaria, la app se puede ver en un navegador. Se compila **el mismo código**
con `react-native-web`, `react-dom` y `@expo/metro-runtime` (solo `devDependencies` de
`apps/mobile`; no cambian iOS/Android) y `pnpm --filter @lumen/mobile preview:web` genera
`apps/mobile/dist/web-preview/` (ignorado por git): un único bundle (`web.output: 'single'`,
rutas asíncronas desactivadas en web) dentro de un marco de teléfono. Sirve solo para revisar:
modo invitado, sin servidor ni audio, y las elecciones se guardan en ese navegador. No es una
versión web del producto.

## D-22 · Nueva dirección visual a partir de las maquetas (11/12/2026)

La propietaria eligió el estilo de unas maquetas de 18 pantallas y pidió adaptarlo. Se mantienen
la paleta, las fuentes y las 5 pestañas aprobadas; cambian radios (12/16/24), una variante de
texto `eyebrow`, los iconos de pestañas y el diseño de bienvenida, intereses, cuenta, Hoy,
Estudiar, Escuchar, Mi fe y el mini reproductor (detalle en `DESIGN_SYSTEM.md`). Los degradados
se dibujan con `react-native-svg`, sin dependencias nuevas ni imágenes. **No se adoptaron** de
las maquetas: la Reina-Valera 1909 (no está entre las traducciones aprobadas; posible traducción
para la versión en español), el acceso con Apple/Google (fuera de la Fase 1 y requiere la cuenta
de pago de Apple Developer) ni los datos de ejemplo.

## D-23 · Texto bíblico dentro de la app (Fase 2, opción A) (12/12/2026)

La propietaria eligió la opción A: el lector funciona sin servidor y sin conexión.
`pnpm bible:bundle` genera, desde las mismas fuentes USFM de eBible.org y **sin modificar el
texto**, un JSON por libro en `apps/mobile/assets/bible/{bsb,web}` y un `manifest.json` con el
SHA-256 de la fuente y el estado de la licencia; `src/features/bible/bundled.ts` (generado)
carga cada libro solo cuando se abre. Una prueba compara lo incluido con la fuente, palabra por
palabra.

- **Solo BSB y WEB.** **KJV no se incluye**: por los derechos de la Corona en el Reino Unido,
  una app descargada en una tienda británica llevaría el texto aunque estuviera oculto. Se
  ofrecerá como descarga en una fase posterior. Hasta entonces aparece como «no disponible en
  este dispositivo» y quien la tenga elegida lee la BSB con un aviso.
- **Licencias:** `bible:bundle` se niega a incluir una traducción sin licencia `verified`, salvo
  con `--allow-unverified` (usado ahora, en desarrollo). El manifiesto registra
  `licenseStatus: "unverified"`. **Antes de publicar en las tiendas hay que verificar las
  licencias y regenerar sin esa opción.**
- Favoritos y subrayados (4 colores) se guardan **por referencia** en el dispositivo; con sesión
  iniciada se sincronizan con `private.bible_bookmarks` / `bible_highlights` (gana el último
  cambio; los borrados se guardan hasta sincronizarse).
- Tamaño: unos 10 MB de texto; el bundle de Android pasa a 23 MB. Si el arranque se resiente,
  se moverán los libros a archivos de recursos (`expo-asset`) sin cambiar el formato.

## D-24 · Contenido de estudio escrito por personas, como archivos (Fase 3) (12/12/2026)

Sigue el plan de la Fase 0 para `tools/editorial` (Markdown con front matter, referencias
validadas con `parseReference`, estado de revisión) y la opción A de la Fase 2: el contenido va
**dentro de la app**, sin servidor y sin conexión.

- Autores y revisores escriben archivos en `content/` (guía en `content/README.md`). Solo entra
  en la app lo que está en `published`, con revisor distinto del autor y fecha de revisión.
- Las citas bíblicas marcadas `, BSB` o `, WEB` se comparan palabra por palabra con el texto
  incluido (prioridad 2: fiabilidad del texto bíblico).
- **Sin contenido real todavía.** Claude no escribe explicaciones ni devocionales (regla «sin
  IA»): hay 7 muestras **DEMO** con texto de relleno en `content/demo/`, que solo enseñan el
  diseño. `pnpm content:build --production` las excluye y `pnpm release:check` impide una
  versión de tienda con DEMO o con licencias sin verificar.
- Las tablas de contenido en la base de datos y `tools/ingest-knowledge` quedan para cuando
  haya servidor; el formato de archivo es la fuente de verdad.
- `formatReference` escribe «Psalm 23» para un solo salmo y «Psalms 1–3» para varios.

## D-25 · Borradores redactados con IA y revisados por Paul (12/12/2026)

La propietaria eligió que Claude redacte el contenido de estudio y que **Paul** lo revise. Cambia
la regla 2 de `CLAUDE.md` con su aprobación expresa. No cambia la regla 1: **la app no usa IA**;
los textos se redactan durante el desarrollo, sin coste ni API, y se cargan como contenido.

- Cada texto dice cómo se redactó (`drafted_with: ai`) y la app lo muestra: «Drafted with AI
  assistance», «To be reviewed by Paul» / «Reviewed by Paul on …», y una nota al pie. Se
  cambiaron las frases que prometían «escrito por personas, nunca por una máquina».
- Los borradores quedan en `in_review`: se ven en la vista previa (marcados «DRAFT») para que
  Paul los lea, pero `content:build --production` los excluye y `release:check` falla si están.
- Las fuentes de un borrador de IA son los pasajes bíblicos en los que se apoya; no se citan
  comentarios que no se hayan consultado de verdad.
- Primera tanda: introducción a Juan, explicaciones de Juan 3:16–21, Salmo 23 y Mateo 6:25–34, y
  7 devocionales (una semana). Las muestras DEMO se retiraron. Antes de escribir más, Paul
  valida el tono y el enfoque.

**Firma del revisor (12/12/2026).** A petición de la propietaria, debajo de cada texto aparece
la firma de Paul. Dice solo lo que ha ocurrido: «Waiting for Paul’s review», «Reviewed and
approved by Paul · fecha» o «Edited and approved by Paul · fecha» (campo `review`). En los
borradores de IA se mantiene una línea breve que lo indica; no se presenta a Paul como autor de
un texto que no escribió.

## D-26 · Diario privado (12/12/2026)

Escritura libre, sin versículo (las notas por versículo siguen aparte). Mismo patrón que las
notas: primero en el dispositivo, y con sesión iniciada también en la cuenta.

- Tabla `private.journal_entries` (migración aditiva `20261212100000`): título opcional (≤ 120),
  texto (≤ 20 000), día de la entrada, y un `client_id` que crea el dispositivo, único por usuario,
  para que un reintento de subida no duplique una entrada. RLS de filas propias, probado en
  `supabase/tests/007_journal.test.sql`; `anon` no tiene acceso.
- Entra en la exportación de la cuenta (`journal`) y se borra al eliminarla (en cascada en el
  servidor, y también en el dispositivo).
- Nunca se usa para analítica, búsqueda ni nada más; la pantalla lo dice.

## D-27 · Listen: música incluida en la app y licencia verificada por una persona (12/12/2026)

- Cada canción es un archivo en `content/music/` (título, artista, salmo, duración, titular de
  los derechos, de dónde sale el permiso, letra) con su audio en `content/music/audio/`. Lo
  comprueba y construye `pnpm content:check` / `content:build`, como el contenido de estudio.
- El audio va **dentro de la app** (funciona sin conexión, sin servidor ni CDN de pago). Si el
  catálogo crece, se pasará a descarga desde almacenamiento gratuito; se decidirá entonces.
- **Ninguna canción llega a la tienda sin `licence: verified`**, con quién lo verificó y cuándo.
  `content:build --production` excluye las no verificadas y las DEMO; `release:check` falla si
  quedan. Las canciones de la propietaria (canal «Echoes of the Psalms», hechas con SUNO)
  esperan a que se confirme qué plan se usó y que permite uso comercial en una app.
- Mientras tanto hay **una muestra DEMO**: un tono de prueba generado con ffmpeg (sin música ni
  voz), para probar el reproductor.
- Reproductor con `expo-audio` (SDK 58): un único reproductor para toda la app, mini‑reproductor
  sobre las pestañas, pantalla completa (±15 s, barra ajustable con lector de pantalla, letra,
  «Read Psalm N») y enlace desde el salmo en el lector. Reproducción en segundo plano y
  controles en la pantalla de bloqueo. **Sin permiso de micrófono.** No se registra qué escucha
  nadie.

**Licencias confirmadas (12/12/2026).** La propietaria confirmó que las licencias de BSB, WEB y
KJV están revisadas (revisor: Paul, sin apellido por decisión suya) y que sus canciones se hacen
con SUNO Premier. Las traducciones quedan `verified` y el texto de la app se generó sin
`--allow-unverified`. Cada canción real se marcará `licence: verified` al añadirla.

## D-28 · Fase 4: panel de administración, canciones en el servidor y audio en Cloudflare R2 (16/12/2026)

Aprobado por la propietaria: Cloudflare sí (plan gratuito); dominio propio todavía no; el panel
es una web aparte; Supabase en la organización «Lumen» (proyecto gratuito `lumen`, París).

- **Qué es «cada texto»**: una canción se enlaza a uno o varios pasajes bíblicos de cualquier
  libro (capítulo entero o rango de versículos) y aparece debajo de ese capítulo en el lector
  («Songs from this chapter»). Explicaciones y devocionales no se enlazan.
- **Datos**: `content.songs` y `content.song_passages` (migración `20261216100000_songs.sql`).
  Todo el mundo lee las publicadas; solo escriben los administradores (`ops.admins`,
  `ops.is_admin()`). Nadie puede hacerse administrador a sí mismo: se añade a mano por SQL.
  Una canción no se publica sin audio, duración y licencia verificada (restricción en BD).
- **Audio**: Cloudflare R2, bucket privado. La Edge Function `song-audio` firma URLs SigV4
  (`play`: 1 h, cualquiera, solo canciones publicadas; `upload`: 15 min, solo administradores).
  Las claves de R2 solo viven en los secretos de la función. Sin dominio propio se usa el
  endpoint `<cuenta>.r2.cloudflarestorage.com`. Sin HLS ni CDN por ahora (MP3/M4A tal cual).
- **Solo dentro de la app**: el archivo se descarga a la carpeta privada de la app
  (`expo-file-system`, `Paths.document/songs`), donde otras apps y reproductores no llegan, y
  así suena sin conexión. No hay DRM: alguien con el móvil manipulado podría extraerlo; se
  acepta (lo mismo pasa con cualquier app de música sin DRM).
- **Panel** (`apps/admin`): Expo web, inicio de sesión con correo y contraseña, lista de
  canciones, editor (título, artista, letra, pasajes, subida con progreso, licencia con «quién
  y cuándo», publicar/retirar, borrar en dos pasos). Español o inglés según el navegador.
  Publicado gratis como Worker de solo archivos estáticos (`apps/admin/wrangler.jsonc`) en
  https://lumen.tamaratrueballc.workers.dev; Workers Builds lo construye y despliega desde
  `main` en cada cambio de `apps/admin` o `packages`. El CORS del bucket admite esa dirección.
- **App**: la lista de canciones del servidor se guarda en el dispositivo (sirve sin
  conexión); las canciones incluidas en la app (DEMO) siguen funcionando igual.
- **Pendiente (Fase 5)**: limitar `play` a suscriptores. Ahora cualquiera con la app puede
  escuchar las canciones publicadas.

## D-29 · Vista previa privada de la app conectada a la nube (19/12/2026)

- La vista previa en una página de Claude no puede hablar con servidores externos, y para
  instalar la app en el móvil faltan las cuentas de Apple y Google (no autorizadas). Para ver la
  app conectada al proyecto `lumen` (canciones, cuentas) se publica su versión web como Worker
  de archivos estáticos `lumen-preview` (`apps/mobile/wrangler.jsonc`, `pnpm preview:hosted`).
- **Solo la propietaria entra**: Cloudflare Access (plan gratuito de Zero Trust) pide su correo
  y un código antes de servir nada. Es obligatorio porque la vista previa incluye borradores en
  revisión (D-25), que no pueden ser públicos. No se publica antes de que Access esté activo.
- En la web la sesión de Supabase se guarda en el almacenamiento del navegador; en el móvil,
  en el llavero del sistema (sin cambios).
- Las licencias de BSB, WEB y KJV se marcaron `verified` también en la nube, copiando la
  verificación local de Paul (12/12/2026) con las mismas huellas de las páginas de licencia.
- Publicada el 19/12/2026 en https://lumen-preview.tamaratrueballc.workers.dev. Antes de la
  primera compilación se subió un Worker vacío y se protegió **el Worker entero** con Access
  (destino `worker`, cubre workers.dev y versiones), política «Owner only» con código por correo.
  Las URL de versiones (`preview_urls`) están desactivadas. Workers Builds la recompila con cada
  cambio en `apps/mobile`, `packages` o `content` de `main`.

## D-30 · LUMEN Plus: qué es gratis y qué es de suscripción (19/12/2026, aprobado por la propietaria)

- **Siempre gratis**: la Biblia (todas las traducciones), búsqueda, subrayados, favoritos,
  notas y diario privado; las introducciones a los libros y el devocional del día.
- **LUMEN Plus**: todas las canciones (salvo las marcadas «muestra gratis» en el panel), todas
  las explicaciones y los devocionales anteriores. Prueba gratis de **7 días** (se configura en
  las tiendas).
- **Quién tiene acceso** lo decide el servidor, `ops.my_access()`: una suscripción de tienda
  (`private.entitlements`, una fila por persona, solo la escribe el servidor), una
  **invitación** (`ops.access_grants`, por correo, con fecha de fin opcional; solo cuenta con el
  correo confirmado, para que nadie la use registrándose con un correo ajeno) o ser
  administrador. Solo los administradores ven y gestionan invitaciones (panel → Invitaciones).
- **Canciones**: la función `song-audio` solo da el enlace si la canción es muestra gratis o la
  persona tiene acceso (403 `subscription_required` si no). Las copias ya guardadas en el móvil
  solo se reproducen si la app ve acceso.
- **Explicaciones y devocionales** van dentro de la app (D-24): el bloqueo es de la app, no del
  servidor. Se acepta, como en cualquier app con contenido incluido.
- La app guarda la última respuesta del servidor para funcionar sin conexión hasta que el acceso
  habría terminado (`accessNow`); al cerrar sesión o entrar otra persona se borra al momento.
- **Sin cobro todavía**: RevenueCat, Apple Developer y Google Play son de pago o requieren
  cuentas no autorizadas. La pantalla LUMEN Plus explica qué incluye y que las suscripciones
  abren pronto; **no hay botón de compra** (nada de botones muertos). Cuando se autoricen,
  RevenueCat escribirá `private.entitlements` mediante un webhook (Edge Function, rol de
  servicio) y la app añadirá el botón de compra y «Restaurar compras».
- Privacidad: `entitlements` guarda solo tienda, producto, prueba sí/no y fecha de fin; entra en
  la exportación de datos (`subscription`, `access`) y se borra con la cuenta. Las invitaciones
  guardan el correo de la persona invitada y, opcionalmente, un nombre.

## D-31 · Política de privacidad 2026-12-19 (19/12/2026)

- Se actualiza la privacidad (no los términos) para lo construido desde el 11/12: diario,
  acceso a LUMEN Plus (sin datos de pago, que solo ven Apple o Google), **invitaciones**
  (correo y nombre opcional de la persona invitada; base: interés legítimo; se quitan a
  petición y las terminadas se limpian), **Cloudflare** como encargado (canciones en Europa
  occidental), región de Supabase (París) y la frase sobre IA alineada con D-25.
- El consentimiento de datos religiosos sigue la versión de la privacidad: `2026-12-19`.
  Migración `20261219110000_privacy_policy_2026_12_19.sql`.
- Sigue siendo un **borrador pendiente de abogado**; faltan los datos del titular, los plazos de
  copias y registros, y la sección de suscripciones de los términos antes de cobrar.

## D-32 · Elección gratis diaria y plan anual (19/12/2026, aprobado por la propietaria)

- **Elección gratis diaria**: con una cuenta gratuita, cada día se puede abrir **una canción o
  un texto de estudio** a elegir, hasta el final de ese día. Sin anuncios (se descartaron:
  privacidad, contenido no controlado, poco ingreso). Hace falta cuenta para que el servidor
  pueda dar la canción y nadie se lo salte; además anima a registrarse.
- `private.daily_unlocks` (una fila por persona y día; nadie la cambia ni la borra para elegir
  otra vez) y `private.unlock_today(fecha, tipo, id)`: la fecha es el día de la persona, aceptada
  si está a un día como mucho de la del servidor (husos horarios). Las elecciones de hace más de
  dos días se borran al hacer la siguiente (datos mínimos). `ops.my_access()` las devuelve y
  `ops.can_play_song()` (que usa `song-audio`) las tiene en cuenta.
- Los textos de estudio van dentro de la app: la elección de un texto la aplica la app.
- **Planes**: mensual 4,99 € y anual 39,99 € (un 33 % menos, 3,33 € al mes), ambos con 7 días
  gratis. Se muestran en la pantalla LUMEN Plus (`packages/core/src/access/plans.ts`) sin botón
  de compra hasta que estén las tiendas; allí cada país tendrá su precio.
- La privacidad 2026-12-19 (borrador, aún sin publicar) incluye la elección diaria.

## D-33 · Letra sincronizada con el versículo que se canta (19/12/2026)

- Tabla `content.song_cues` (migración `20261219130000_song_cues.sql`): por cada línea de la
  letra, el momento en que empieza (ms) y, si se quiere, el versículo que canta (libro,
  capítulo, versículo; los tres o ninguno). Lectura pública de las canciones visibles;
  escritura solo admin. pgTAP en `011_song_cues.test.sql`.
- Cada marca guarda también el **texto de la línea**: si después se cambia la letra, las
  marcas que ya no coinciden se descartan (`validCues`, `packages/core/src/music/cues.ts`) en
  vez de resaltar la línea equivocada. El panel avisa de cuántas se quitarán.
- Panel: tarjeta «Letra sincronizada» en la ficha de la canción (cuando ya tiene audio y
  letra guardada). Se escucha la canción y se pulsa «Marcar ahora» al empezar cada línea; el
  versículo se escribe como «4», «23:4» o referencia completa (`parseCueVerse`). Guardar
  sustituye todas las marcas de la canción.
- `song-audio` deja reproducir borradores **solo a admins**, para poder marcarlos antes de
  publicar; al resto les sigue respondiendo 404.
- App: en el reproductor la línea que suena se resalta, se puede tocar una línea para ir a
  ese momento, y aparece «Now singing · Psalm 23:4» con un botón para leer ese versículo en
  la Biblia. Sin marcas, la letra se ve como antes. No se envía nada del usuario.

## D-34 · Recorrido de los Salmos: 150 días (20/12/2026, aprobado por la propietaria)

- **Un salmo al día, a su ritmo**: el día N es el Salmo N. Se sugiere el primer día sin
  terminar, pero se puede abrir cualquier día y volver atrás.
- **Acceso**: los días 1 a 7 son gratis para todos; del 8 al 150, con LUMEN Plus
  (`canOpenJourneyDay`, `packages/core/src/journey/psalms.ts`). El salmo en sí siempre se puede
  leer gratis en la pestaña Bible. Como los textos de Study, el bloqueo lo aplica la app (el
  contenido va dentro de ella).
- **Cada día**: botón «Read Psalm N», una introducción breve, las canciones enlazadas a ese
  salmo (las de siempre: Plus o muestra gratis), una pregunta para el diario («Write in my
  journal» abre una entrada nueva con la pregunta a la vista y un título sugerido) y «Mark this
  day as done».
- **Textos**: `content/journeys/psalms/psalm-001.md` … `psalm-150.md`. Los 150 son borradores
  de Claude (`drafted_with: ai`, `status: in_review`, revisor Paul), como en D-25: en la vista
  previa se ven con el aviso de borrador; en las tiendas solo entran los que Paul publique. Un
  día sin texto publicado sigue funcionando: muestra el salmo, sus canciones y una pregunta
  general. Las introducciones no citan la Biblia (sin bloques `>`): se lee el salmo entero.
- **Progreso**: en el móvil (`lumen.journey`) y, con cuenta, en `private.journey_progress`
  (migración `20261220100000_journey_progress.sql`: solo día y fecha; filas propias; RLS con
  pgTAP en `012_journey_progress.test.sql`). Entra en la exportación y se borra con la cuenta.
  Lo que se escribe va al diario, como siempre. La política de privacidad (borrador
  2026-12-19) lo menciona.

## D-35 · Diario cifrado de extremo a extremo (20/12/2026, aprobado por la propietaria)

- **Opcional y gratis**, con **clave de rescate**. Se activa en Journal → «Journal
  encryption» y pide tener cuenta (protege la copia de la cuenta; sin cuenta el diario solo
  está en el móvil).
- **Cómo funciona** (`packages/core/src/journal/crypto.ts`): una clave del diario aleatoria
  de 32 bytes cifra cada entrada con XChaCha20-Poly1305 (nonce nuevo de 24 bytes por entrada;
  título y texto juntos). Esa clave se guarda en el servidor dos veces, envuelta con una clave
  derivada por scrypt (N = 2^15, r = 8, p = 1, sal de 16 bytes): una con la contraseña y otra
  con el **código de rescate** (32 caracteres en base32 de Crockford, 160 bits, en 8 grupos de
  4; se usa en lugar de 24 palabras para no añadir otra librería). El servidor nunca recibe la
  contraseña, el código ni la clave.
- **Librerías**: `@noble/ciphers` y `@noble/hashes` (JavaScript puro, auditadas, MIT) y
  `expo-crypto` para el azar seguro del sistema. Autorizado por la propietaria.
- **Base de datos** (migración `20261220110000_journal_encryption.sql`): tabla
  `private.journal_keys` (filas propias) y columna `journal_entries.sealed`; una entrada es o
  legible (`title`, `body`) o sellada (`sealed`), nunca las dos. pgTAP en
  `013_journal_encryption.test.sql`. La exportación incluye la clave envuelta; en el móvil
  desbloqueado añade las entradas abiertas.
- **En el móvil**: la clave se guarda en el Keychain / Keystore (`expo-secure-store`), así la
  contraseña se pide una vez por dispositivo; en la web solo en memoria (se pide en cada
  visita). Las entradas en el propio móvil siguen en su almacenamiento local, como antes: el
  cifrado protege la copia del servidor; el móvil lo protege su bloqueo.
- **Sincronización** (`journal-sync.ts`): antes de subir nada se comprueba si el diario está
  cifrado; si lo está y este dispositivo no tiene la clave, no se sube ni se baja nada hasta
  desbloquearlo. Al activarlo, todas las entradas se vuelven a subir selladas y sustituyen a
  las legibles. Las copias de seguridad del proveedor pueden conservar la versión anterior
  hasta que caduquen (plazo de la política de privacidad).
- **Si se pierden la contraseña y el código, nadie puede recuperar el diario.** La app lo dice
  antes de activarlo y no deja continuar hasta marcar «I’ve written down my recovery code».
- Aún no hay opción para desactivarlo; se puede cambiar la contraseña, recuperarla con el
  código y bloquear el diario en un dispositivo.

## D-36 · Versículo del día: lista elegida, revisa Paul (20/12/2026, aprobado por la propietaria)

- `content/verses/verse-of-the-day.md`: 366 referencias, una por línea (día 1 = 1 de enero; el
  29 de febrero es el día 60 y en años no bisiestos se salta). **Solo referencias, ningún
  texto**: las palabras salen de la Biblia de la app, sin modificar, en la traducción que lee el
  usuario (BSB o WEB; KJV si la tiene en el móvil).
- Borrador de Claude (`drafted_with: ai`, `status: in_review`, revisor Paul). `pnpm
content:check` comprueba que cada versículo existe en BSB y WEB (máx. 4 versículos de un mismo
  capítulo, sin repetir). Las compilaciones de tienda solo llevan la lista si está `published`;
  si no, Today muestra el Salmo 119:105 de siempre. `release:check` lo vigila.
- En la vista previa la tarjeta dice «DRAFT» mientras la lista espera revisión. Tocar el
  versículo lo abre en la Biblia. Sin servidor ni SQL: va dentro de la app.

## D-37 · Mis listas: canciones y versículos (20/12/2026, aprobado por la propietaria)

- Listas propias que mezclan canciones y versículos, en el orden que elige la persona. Gratis
  (las canciones de LUMEN Plus siguen necesitando Plus para sonar). Máx. 50 listas de 200
  elementos; nombre de 1–60 caracteres.
- Un versículo se guarda **por referencia** (libro, capítulo, versículo), nunca el texto; una
  canción, por su id. Validación con zod en `packages/core/src/lists/lists.ts`.
- En el móvil (`lumen.lists`) y, con cuenta, en `private.user_lists` (migración
  `20261220120000_user_lists.sql`: una fila por lista con `items` jsonb; filas propias; RLS con
  pgTAP en `014_user_lists.test.sql`; límite de 50 por trigger). Se envía la lista entera y gana
  el último cambio. Entra en la exportación y se borra con la cuenta.
- «Reproducir en orden»: cola en el reproductor; al terminar una canción empieza la siguiente
  (salta las que ya no existen). Elegir otra canción a mano termina la cola. El reproductor
  muestra «Next: …» y un botón para saltar.
- Se añade desde el reproductor («Add to a list») y desde el menú de un versículo en la Biblia.
  Borrar una lista pide confirmación en la propia pantalla (sin `Alert`, que no funciona en web).

## D-38 · Mi momento diario: rutina + recordatorio local, sin rachas (20/12/2026, aprobado por la propietaria)

- La persona elige de 1 a 4 actividades (leer la Biblia, escuchar una canción, orar, escribir en
  el diario) y marca lo que ha hecho **hoy**. Solo se guarda el día de hoy: **sin historial, sin
  rachas**, cada día empieza de cero. Reglas en `packages/core/src/moment/daily-moment.ts`.
- **Solo en el móvil** (`lumen.moment`); no hay tabla ni sincronización: datos mínimos.
- Recordatorio diario con `expo-notifications` (~58.1.11, MIT, gratis; versión de
  `bundledNativeModules` del SDK 58): notificación **local** programada por el propio teléfono
  (trigger diario con id fijo `lumen-daily-moment`, así una hora nueva sustituye a la anterior).
  Sin servicio push, sin token, nada sale del móvil. El texto es de la app, nunca del usuario.
  Pide permiso solo al activar el recordatorio; si está denegado, explica cómo activarlo en
  Ajustes. Hora en pasos de 15 min con botones − / + (sin selector nativo extra). En la vista
  previa web no hay recordatorios y la pantalla lo dice.
- My faith: la tarjeta «Coming soon» pasa a «Set up my daily moment» o «1 of 2 done today».

## D-39 · Escritorio de revisión en el panel, con publicación automática (20/12/2026, aprobado por la propietaria)

- El panel (`apps/admin`) tiene una sección **Revisar**, la primera: todo lo que está
  `in_review` en `content/` (explicaciones, introducciones, devocionales, los 150 días de los
  Salmos y la lista del versículo del día, esta con el texto BSB de cada referencia). Se lee
  allí mismo y se **aprueba** o se **piden cambios** con un comentario.
- La lista la genera `pnpm content:build` en `apps/admin/src/generated/review-items.json`, con
  una **huella** (sha256) de cada archivo sin los campos de revisión. La decisión se guarda en
  `ops.content_reviews` (una fila por archivo; solo administradores; RLS con pgTAP en
  `015_content_reviews.test.sql`) junto a la huella del texto que se leyó: si el archivo cambia
  después, la aprobación ya no vale y vuelve a «Por revisar».
- Publicación automática: `.github/workflows/publish-reviews.yml` (GitHub Actions, plan
  gratuito) cada hora llama a `ops.approved_reviews()` (pública: solo ruta, huella y fecha; sin
  comentarios ni revisor). `tools/editorial/review-sync.mjs` (Node sin dependencias) decide si
  hay algo que publicar; solo entonces instala, pone `status: published` + `reviewed_at`,
  ejecuta `content:check` y `content:build` y hace push. Cloudflare recompila la vista previa y
  el panel. Una comprobación sin trabajo tarda segundos (≈720 min/mes como máximo de 2.000).
- Los comentarios de «pedir cambios» no salen del panel: el botón «Copiar los cambios para
  Claude» los copia para pegarlos en el chat.
- Necesita dos variables del repositorio en GitHub (no secretas): `SUPABASE_URL` y
  `SUPABASE_ANON_KEY` (la clave pública, la misma que usa la app).

## D-40 · Publicar sin aprobación de Paul + calendario en el panel (20/12/2026, decisión expresa de la propietaria)

- La propietaria cambia la regla 2 de CLAUDE.md: «Quitar la revisión, sin mi aprobación. Aunque
  la regla diga eso, cámbialo. Aunque siempre revisa que los textos que generes son fieles a la
  realidad, sin inventarte nada.» Y: «No escribas lo de “redactado con ayuda de IA”.»
- Los 162 archivos que estaban `in_review` (3 explicaciones, la introducción a Juan, 7
  devocionales, los 150 días de los Salmos y la lista de 366 versículos) pasan a `published`,
  sin `reviewer`. El validador (`packages/core`: editorial,
  recorrido y versículos) ya no exige revisor ni fecha de revisión para publicar; si se indica
  un revisor, debe ser distinto del autor.
- **Comprobación de fidelidad hecha antes de publicar**: lectura completa de las explicaciones,
  la introducción y los devocionales con sus citas BSB; los 150 días comparados uno a uno con el
  encabezado BSB de cada salmo. Corregidos 4 detalles: Salmo 87 (el texto dice «Rahab», nombre
  poético de Egipto), Salmo 90 (atribución a Moisés presentada como lo que dice el encabezado),
  Salmo 128 («your wife… your sons», como el texto) y Salmo 150 (los instrumentos tal como los
  nombra la BSB). La lista de versículos ya se comprueba automáticamente (existe en BSB y WEB).
- La app ya no muestra «First draft prepared with AI assistance» ni frases que afirmen una
  revisión humana («checked and approved by a person», «Reviewed by people», «written by people
  and reviewed»). La firma bajo un texto solo aparece si es verdad: «Written by …» para un texto
  de una persona y «Reviewed and approved by …» si hubo revisión real.
- Privacidad y condiciones (borradores) dejan de decir que una persona revisa los textos; nota
  para el abogado sobre el art. 50 del Reglamento europeo de IA en `docs/legal/README.md`.
- El escritorio de revisión de D-39 se retira: sección «Revisar», `review-sync.mjs` y la tarea
  horaria de GitHub. La tabla `ops.content_reviews` y `ops.approved_reviews()` se quedan en la
  base de datos (las migraciones son solo aditivas) y no se usan. Las variables
  `SUPABASE_URL` / `SUPABASE_ANON_KEY` de GitHub ya no hacen falta.
- **Calendario** (primera sección del panel, como en las capturas aprobadas): mes con ‹ ›, «Ir a
  hoy», 4 recuadros de resumen, leyenda verde / ámbar / rojo, cuadrícula lunes–domingo con el
  devocional y el versículo de cada día, y detalle del día con «Leer el texto». Usa las mismas
  reglas que la app (`devotionalForDate`, ahora genérica, y `dailyVerseIndex`); solo cuenta como
  listo lo publicado. `pnpm content:build` genera `apps/admin/src/generated/calendar.json`
  (devocionales en texto plano y los 366 versículos con su texto BSB). El recorrido de los
  Salmos no va por fechas y el calendario lo explica.

## D-41 · Textos de cada día desde el calendario + imagen del versículo para compartir (20/12/2026)

- Cada día se publican **un versículo del día y un devocional**. La propietaria los sube **un mes
  de una vez** desde el calendario del panel y puede crear, editar y borrar cada día allí mismo.
- Tabla `content.daily_texts` (migración `20261221100000_daily_texts.sql`): un registro por
  fecha (`day` único), versículo por columnas (libro, capítulo, versículo inicial y final, máx. 4),
  devocional (título, pasaje, cuerpo Markdown), `status` draft/published. RLS: cualquiera lee lo
  publicado; solo administradores escriben. Función `content.replace_daily_month` sustituye un
  mes entero en una transacción (security invoker; comprueba `is_admin`). pgTAP: 016 (207 en 16
  archivos).
- Formato: un Markdown por mes (`# AAAA-MM`, `## AAAA-MM-DD`, `verse:`, `title:`, `passage:`,
  cuerpo). El analizador vive en `packages/core` (`daily/month.ts`) y comparte la comprobación de
  citas con `pnpm content:check` (`editorial/quotes.ts`). El panel la ejecuta en el navegador con
  la Biblia de la app (copiada a `apps/admin/public/bible` al compilar, no se versiona). Ningún
  archivo con errores se guarda.
- Un día sin texto subido usa lo incluido en la app (D-36 y devocionales), así nunca queda vacío.
- La app guarda en el móvil los días publicados (una semana atrás, cinco adelante): sin conexión
  sigue funcionando. Los devocionales subidos se abren como artículo (`day-AAAA-MM-DD`), sin firma.
- **Imagen para redes, desde la app** (petición de la propietaria): el usuario comparte el
  versículo del día como imagen, en verde o crema, para publicación (4:5, 1080×1350) o reel/
  historia (9:16, 1080×1920). Se dibuja en el móvil con react-native-svg y se captura con
  `react-native-view-shot`; se comparte con `expo-sharing` (ambas MIT, incluidas en Expo, sin
  servicios externos ni datos enviados). En la web solo se comparte como texto. Los botones de
  «imagen para redes» del boceto del panel no se construyen.

## D-42 · Desde enero de 2027 solo cuentan los textos subidos (20/12/2026, petición de la propietaria)

- La propietaria pide borrar lo que aparecía en enero y meses siguientes antes de subir enero.
  Eso no estaba en la base de datos: eran los textos incluidos en la app (lista de 366
  versículos y 7 devocionales que se repiten), que rellenaban el calendario.
- `BUILT_IN_DAILY_UNTIL = '2026-12-31'` (`packages/core/src/daily/month.ts`): hasta esa fecha se
  usan los textos incluidos; desde el 1/1/2027 solo lo subido desde el calendario. Un día sin
  nada subido: el calendario lo marca en rojo, Today muestra «sin devocional» y el versículo de
  reserva (Salmo 119:105). Los devocionales incluidos siguen en Study.
- Primer mes preparado: `content/daily/2027-01.md` (31 versículos y 31 devocionales, redactados
  por Claude; cada cita BSB, referencia y encabezado de salmo comprobados contra la Biblia de la
  app; 0 errores con el mismo validador del panel).

## D-43 · Ilustraciones en acuarela (21/12/2026, elegidas por la propietaria)

- Donde había degradados de relleno (Today, Study, Listen, reproductor, mini‑reproductor,
  recorrido de los Salmos, bienvenida, crear cuenta y LUMEN Plus) ahora hay acuarelas.
  La propietaria eligió el estilo B «Acuarela» entre cuatro (grabado, acuarela, vidriera,
  minimalista) y aprobó las capturas.
- Son 8 escenas originales dibujadas por Claude en SVG (`content/illustrations/`): sin
  licencias de terceros, sin coste y sin servicios de generación de imágenes. La app lleva JPEG
  de 720 px (unos 110 KB en total) creados con `tools/illustrations/render.mjs`.
- Componente `Watercolor`: decorativo (oculto a lectores de pantalla), un poco más oscuro en
  modo oscuro. Con texto encima: o bien se funde con el color de la pantalla y el texto usa el
  color normal, o bien (versículo del día) se oscurece y el texto es claro, con contraste AA.
- Canciones: columna `content.songs.illustration` (migración `20261221120000_song_illustration.sql`,
  pgTAP 017; 212 en 17 archivos) y tarjeta «Carátula» en el panel. Vacía = automática:
  según el salmo (`songIllustration` en `packages/core`), o una fija según el id.
- El versículo del día cambia de acuarela cada día; cada devocional tiene siempre la misma.
- El componente `Artwork` sigue en el código, pero las pantallas ya no lo usan.

## D-44 · Preparar una versión de tienda con un solo comando (21/12/2026)

- **Qué bloqueaba:** `pnpm release:check` fallaba solo por lo que va **dentro** de la app. El
  repositorio guarda la versión de desarrollo, que incluye el tono de prueba `DEMO · Test tone`
  (licencia `unverified`). Las canciones de verdad llegan del servidor, y la base de datos ya
  impide publicar una canción sin licencia `verified` (D-27). Las licencias de las Biblias
  (BSB, WEB) están `verified`.
- **Decisión:** `pnpm release:prepare` = `content:build --production` + `release:check`. Se
  ejecuta justo antes de cada versión de tienda. El repositorio sigue con la versión de
  desarrollo (el tono de prueba sirve para tests y la vista previa). Después, `pnpm content:build`
  la restaura.
- **Arreglo:** `content:check`/`content:build` fallaban desde D-42 porque leían
  `content/daily/` (archivos de mes que se suben en el panel). Ahora se ignoran, y hay un test.
