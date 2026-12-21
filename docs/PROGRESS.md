# Progreso

## Fase 1 — Fundamentos (11/12/2026) — completada, pendiente de revisión

| #   | Tarea                                                   | Estado                                                                                                  |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | Inspeccionar directorio                                 | ✔ `/home/user` estaba vacío; no se sobrescribió nada                                                    |
| 2   | Monorepo, TS estricto, ESLint, Prettier, scripts        | ✔ pnpm + Turborepo; `lint`, `typecheck`, `test`, `check`, `format`                                      |
| 3   | App Expo, 5 pestañas, onboarding                        | ✔ 4 bienvenidas, intereses opcionales, «Continue without an account», «Coming soon» sin botones muertos |
| 4   | i18n                                                    | ✔ `en` completo; `es` preparado (vacío, desactivado)                                                    |
| 5   | Tokens + componentes claro/oscuro                       | ✔ 20 componentes; contraste verificado                                                                  |
| 6   | Supabase local, migraciones, RLS + pruebas              | ✔ 9 migraciones, 15 tablas, 90 pruebas pgTAP (sin Docker; ver D-06)                                     |
| 7   | Auth por email; Apple/Google preparados; uso sin cuenta | ✔ código listo; **no probado contra un servidor de Auth real**                                          |
| 8   | Importador BSB/WEB/KJV                                  | ✔ importado en PostgreSQL local y verificado contra eBible                                              |
| 9   | Parser de referencias                                   | ✔ `packages/core`, con pruebas                                                                          |
| 10  | País de la tienda + regla de exclusión                  | ✔ lógica y pruebas; módulo nativo escrito, ⚠ sin compilar aún (D-11)                                    |
| 11  | Documentación                                           | ✔ README, CLAUDE.md, .env.example, docs/_, docs/legal/_                                                 |
| 12  | Lint, typecheck, pruebas, app ejecutable                | ✔ todo en verde; bundle iOS/Android generado; ⚠ no ejecutada en simulador (no disponible aquí)          |

### Resultados de verificación

| Comprobación                | Resultado                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm typecheck`            | 6/6 paquetes sin errores                                                              |
| `pnpm lint`                 | 6/6 paquetes, 0 errores, 0 avisos                                                     |
| `pnpm test`                 | 265 pruebas: core 70, ui-tokens 32, i18n 10, import-bible 25, mobile 128              |
| `pnpm db:test`              | 6 archivos, 90 pruebas pgTAP, PASS (con y sin seed DEMO)                              |
| `expo export` iOS + Android | OK, 7 archivos de fuente incluidos                                                    |
| Importación                 | BSB 66 libros / 31 086 versículos · WEB 81 / 38 029 · KJV 80 / 36 822 (con apócrifos) |
| `verify-text` vs eBible VPL | BSB, WEB y KJV 100 % idénticos                                                        |

### Real · simulado · pendiente

- **Real**: monorepo, lógica de dominio, tokens y componentes, i18n, navegación y onboarding,
  ajustes persistentes, regla de país (con región del dispositivo), esquema + RLS + pruebas,
  importador y verificación del texto, exportar/eliminar cuenta (BD probada).
- **Simulado / maqueta**: MiniPlayer (sin audio), versículo del día (fijo, BSB Sal 119:105),
  seed DEMO, iconos de la plantilla de Expo.
- **Pendiente**: compilar y probar el módulo nativo del país de la tienda; prueba en
  simulador/dispositivo; prueba con `supabase start` (Docker) y flujo de email real;
  verificación humana de licencias y publicación de traducciones; revisión legal y datos del
  titular en los textos legales (`docs/legal/README.md`); traducción al español; subir el
  repositorio a GitHub.

### Decisiones de la revisión del 11/12/2026

KJV con apócrifos (D-13) · país desconocido oculta KJV (D-12) · módulo nativo propio para el
país de la tienda (D-11) · colores derivados aprobados · etiquetas de hablante del Cantar dentro
del versículo (D-14) · textos legales en borrador + consentimiento explícito para datos
religiosos (D-20).

### Vista previa web (11/12/2026)

- `pnpm --filter @lumen/mobile preview:web` compila la app para navegador (D-21); publicada como
  artefacto privado «LUMEN app preview» para revisarla en el ordenador.

### Nueva dirección visual (11/12/2026)

- Pantallas de la Fase 1 adaptadas al estilo de las maquetas elegidas (D-22): bienvenida,
  intereses, cuenta, Hoy, Estudiar, Escuchar, Mi fe, mini reproductor e iconos de pestañas.

## Próxima: Fase 2 — lector bíblico, búsqueda, favoritos (no iniciada; requiere aprobación)

## Fase 2 — Lector de la Biblia, opción A (12/12/2026) — completada, pendiente de revisión

- **Lector** (pestaña Bible): capítulo con títulos, párrafos y poesía tal como vienen en la
  fuente; números de versículo; capítulo anterior/siguiente; selector de libro y capítulo;
  selector de traducción; tamaño de lectura; línea de fuente y licencia.
- **Acciones de versículo**: subrayar en 4 colores (dorado, verde, rosa, azul), quitar
  subrayado, favorito y compartir.
- **Búsqueda**: toda la Biblia / AT / NT, palabras completas por su inicio, resultados en
  negrita; escribir una referencia («Psalm 23», «Jn 3:16») ofrece ir directamente.
- **Mi fe → Favorites**: favoritos y subrayados guardados, con el texto de la traducción activa.
- **Hoy**: «Continue reading» lleva al último capítulo leído.
- Sincronización con la cuenta al iniciar sesión (código listo; ⚠ sin probar contra un servidor
  real). Eliminar la cuenta borra también lo guardado en el dispositivo.
- KJV no está en la app (D-23). Licencias aún sin verificar: incluido con `--allow-unverified`.

| Comprobación          | Resultado                                                                 |
| --------------------- | ------------------------------------------------------------------------- |
| `pnpm check`          | 17/17 tareas en verde                                                     |
| `pnpm test`           | 349 pruebas: core 79, ui-tokens 34, i18n 10, import-bible 30, mobile 196  |
| `expo export` Android | OK (23 MB con el texto bíblico)                                           |
| Vista previa web      | lector, acciones, búsqueda, libros, Hoy y favoritos revisados sin errores |

## Fase 3 — Estudio y devocionales escritos por personas (12/12/2026) — completada, pendiente de revisión

- **Formato y herramienta**: `content/` + `tools/editorial` (`content:check`, `content:build`,
  `release:check`), analizador en `packages/core/src/editorial` (D-24).
- **Study**: temas (solo los que tienen contenido), introducciones a libros, explicaciones y
  devocionales; pantalla de cada texto con autor, revisor y fecha, fuentes, botón para leer el
  pasaje y aviso claro en las muestras DEMO; pantalla por tema.
- **Hoy**: el devocional del día (por fecha o por turno) abre el texto completo.
- **Lector**: «Study this chapter» bajo el texto (introducción del libro y explicaciones del
  capítulo) y «Read the explanation» en el panel del versículo.
- Llegar a un versículo desde la búsqueda o una explicación lo subraya y desplaza la pantalla
  hasta él, sin abrir el panel.
- ⚠ Solo hay contenido **DEMO** (texto de relleno): falta que personas escriban y revisen el
  contenido real.

| Comprobación          | Resultado                                                                             |
| --------------------- | ------------------------------------------------------------------------------------- |
| `pnpm check`          | 20/20 tareas en verde                                                                 |
| `pnpm test`           | 406 pruebas: core 95, ui-tokens 34, i18n 10, import-bible 30, editorial 7, mobile 230 |
| `pnpm content:check`  | 7 archivos DEMO, 0 problemas                                                          |
| `pnpm release:check`  | falla, como debe: hay DEMO y licencias sin verificar                                  |
| `expo export` Android | OK (23 MB)                                                                            |
| Vista previa web      | Hoy, Study, tema, explicación y lector revisados sin errores                          |

## Notas privadas y primeros borradores (12/12/2026)

- **Notas privadas** en cualquier versículo (panel del versículo → «Add a private note»), marca
  ✎ en el lector, lista «My notes» en Mi fe. Se guardan en el dispositivo y, con sesión
  iniciada, en `private.bible_notes` (solo filas propias, RLS ya probado). Se incluyen en la
  exportación de la cuenta y se borran al eliminarla.
- **Contenido (D-25)**: 11 borradores redactados con IA, en revisión por Paul. Ninguno publicado.
- Pruebas: 442 (core 96, ui-tokens 34, i18n 10, import-bible 30, editorial 7, mobile 265);
  `pnpm check` 20/20 en verde.

## Diario privado y pestaña Listen (12/12/2026)

- **Diario (D-26)**: Mi fe → Journal. Entradas con título opcional, por día, la más reciente
  primero; borrar pide confirmación. En el dispositivo y, con sesión, en
  `private.journal_entries` (RLS probado, exportación y borrado de cuenta incluidos).
- **Listen (D-27)**: lista de canciones, reproductor completo, mini‑reproductor real y «Songs
  from this psalm» bajo el salmo en el lector. Solo hay una muestra **DEMO** (tono de prueba):
  las canciones reales esperan la verificación de la licencia de SUNO.
- Pruebas: 517 (core 100, ui-tokens 34, i18n 10, import-bible 30, editorial 10, mobile 333);
  pgTAP 102; `pnpm check` 20/20 en verde; `expo export` Android OK.
- `release:check` falla, como debe: borradores en revisión, muestra DEMO de música, canciones sin
  licencia verificada y licencias bíblicas sin verificar.
- **Licencias (12/12/2026)**: BSB, WEB y KJV verificadas (Paul). `release:check` ya solo falla
  por los borradores en revisión y por la música (muestra DEMO, sin canciones reales todavía).

## Fase 4: panel de administración y canciones enlazadas a pasajes (16/12/2026)

- **Base de datos (D-28)**: `content.songs`, `content.song_passages`, `ops.admins`,
  `ops.is_admin()`; pgTAP 119 (8 archivos), incluidas las reglas de quién escribe.
- **Proyecto Supabase en la nube** (`lumen`, organización «Lumen», París): aplicadas las 11
  migraciones; avisos de seguridad: ninguno. Función `song-audio` desplegada.
- **Panel** `apps/admin`: entrar, lista, editor de canción, pasajes, subida a R2, licencia,
  publicar. Compila para web (`expo export`).
- **App**: canciones del servidor en Listen y bajo cualquier capítulo del lector; se guardan en
  la app para escucharlas sin conexión; aviso claro si no hay conexión la primera vez.
- Pruebas: mobile 339, core +5, editorial +2 (firma SigV4 contra el vector oficial de AWS);
  `pnpm check` 23/23 en verde.
- **19/12/2026**: R2 activo (bucket privado `lumen-songs`, Europa occidental), secretos de la
  función guardados, Data API con `content, private, ops`, Paul es administrador y el panel está
  publicado en https://lumen.tamaratrueballc.workers.dev. **Primera canción real subida y
  publicada desde el panel**: funciona de punta a punta.
- 19/12: la app conectada a la nube, publicada como vista previa privada (D-29) en
  lumen-preview.tamaratrueballc.workers.dev. La propietaria confirmó que entra solo con el
  código de Access, ve su canción en Listen y bajo su pasaje, y suena.
- Limitar la escucha a suscriptores: hecho en la Fase 5.

## Fase 5: LUMEN Plus, acceso de suscriptores e invitaciones (19/12/2026)

- **Decisiones de la propietaria (D-30)**: Biblia gratis siempre; canciones, explicaciones y
  devocionales anteriores con LUMEN Plus; prueba de 7 días; invitaciones desde el panel;
  RevenueCat sin cuenta todavía.
- **Base de datos**: migración `20261219100000_subscriptions.sql` (`private.entitlements`,
  `ops.access_grants`, `content.songs.free_sample`, `ops.my_access()`, exportación ampliada).
  pgTAP 136 (9 archivos), con las reglas de quién ve y cambia qué.
- **Servidor**: `song-audio` comprueba el acceso antes de dar el enlace de una canción.
- **App**: acceso guardado en el móvil (sirve sin conexión), candados en canciones,
  explicaciones y devocionales anteriores, pantalla LUMEN Plus (qué incluye, qué es gratis, tu
  acceso, invitaciones) y fila en My faith. Mobile 379 pruebas, core +7.
- **Panel**: sección Invitaciones (añadir con nombre y fecha de fin, quitar en dos pasos) y
  casilla «muestra gratis» en cada canción.
- `pnpm check` 23/23 en verde.
- 19/12: migración aplicada en la nube y `song-audio` actualizada por la propietaria; panel y
  vista previa recompilados con la Fase 5. La propietaria lo probó y funciona (candados,
  LUMEN Plus como administradora, muestra gratis e invitaciones).
- Privacidad 2026-12-19 (D-31): diario, LUMEN Plus, invitaciones, Cloudflare, región. Versión
  registrada también en la nube (`legal.document_versions`).
- Pendiente: cobro real con
  RevenueCat + tiendas (requiere autorización); añadir RevenueCat a la privacidad y la sección
  de suscripciones a los términos antes de cobrar.

## Más allá de la Fase 5: lo que la competencia no tiene (19/12/2026)

Orden aprobado: 1) elección gratis diaria y plan anual; 2) letra sincronizada con el versículo; 3) recorrido de los Salmos; 4) diario cifrado de extremo a extremo.

- **1. Hecho (D-32)**: migración `20261219120000_daily_unlock.sql`, pgTAP 151 (10 archivos);
  `song-audio` usa `ops.can_play_song()`; tarjeta «Gratis hoy» en canciones y textos
  bloqueados; planes mensual y anual en la pantalla LUMEN Plus. Mobile 397 pruebas. Aplicado
  en la nube por la propietaria (SQL y `song-audio`).
- **2. Hecho (D-33)**: letra sincronizada. Migración `20261219130000_song_cues.sql` (pgTAP
  158, 11 archivos); `cues.ts` en core; reproductor con línea resaltada, tocar para saltar y
  «Read Psalm 23:4»; herramienta «Letra sincronizada» en el panel; `song-audio` deja a los
  admins escuchar borradores. Aplicado en la nube por la propietaria.
- **3. Hecho (D-34)**: recorrido de los Salmos. 150 borradores en `content/journeys/psalms/`
  (pendientes de la revisión de Paul); pantallas `/journey` y `/journey/[day]`; tarjeta en
  Today y en Study; progreso en el móvil y en `private.journey_progress` (pgTAP 166, 12
  archivos). Aplicado y probado en la nube por la propietaria.
- **4. Hecho (D-35)**: diario cifrado de extremo a extremo, opcional y gratis, con código de
  rescate. Migración `20261220110000_journal_encryption.sql` (pgTAP 176, 13 archivos);
  pantalla `/journal-security`. Aplicado y probado en la nube por la propietaria.

## Terminar My faith (20/12/2026)

Elegido por la propietaria: listas propias de canciones y versículos; «mi momento diario»
(rutina + recordatorio local, sin rachas); versículo del día con lista elegida que revisa Paul.

- **Versículo del día. Hecho (D-36)**: 366 referencias en `content/verses/verse-of-the-day.md`
  (en revisión de Paul); `daily.ts` en core; `pnpm content:build` crea
  `assets/content/daily-verses.json`; la tarjeta de Today usa el texto de la Biblia de la app en
  la traducción del lector y abre el versículo al tocarlo.
- **Mis listas. Hecho (D-37)**: canciones y versículos, reproducción en orden, sincronizadas
  con `private.user_lists` (pgTAP 186, 14 archivos). Pantallas `/lists`, `/lists/[id]` y
  `/add-to-list`. **Pendiente: aplicar la migración en la nube.**
- **Mi momento diario. Hecho (D-38)**: pantalla `/moment`, recordatorio local diario, sin rachas;
  solo en el móvil. Nueva dependencia `expo-notifications` (gratis). Con esto **My faith queda
  completa** (sin «Coming soon»).

## Escritorio de revisión (20/12/2026)

- **Hecho (D-39)**: sección «Revisar» en el panel con los 162 textos pendientes; aprobar o pedir
  cambios; publicación automática cada hora con GitHub Actions. Migración
  `20261220130000_content_reviews.sql` (pgTAP 195, 15 archivos). **Pendiente: aplicar la
  migración en la nube y crear las dos variables del repositorio en GitHub.**

## D-40 · Publicación sin aprobación + calendario del panel (20/12/2026)

- ✔ Fidelidad comprobada de los 162 textos de Claude (4 correcciones en Salmos 87, 90, 128, 150).
- ✔ Todo publicado; validador sin revisor obligatorio; sin avisos de IA ni de revisión humana.
- ✔ Panel: sección «Calendario» (en lugar de «Revisar»); tarea horaria de GitHub retirada.
- ⚠ Pendiente del abogado: art. 50 del Reglamento europeo de IA.

## D-41 · Textos de cada día y versículo para compartir (20/12/2026)

- ✔ Tabla `content.daily_texts` + función `replace_daily_month` (pgTAP 207, 16 archivos).
- ✔ Panel: «Subir mes» con comprobación completa (citas BSB incluidas), vista previa, publicar o
  borrador; añadir, editar y borrar cada día en el calendario.
- ✔ App: Today usa el versículo y el devocional subidos (y los incluidos si falta un día).
- ✔ App: pantalla «Share the verse» con imagen verde o crema, post o reel/historia.
- ✔ Migración aplicada en la nube (SQL Editor, 20/12/2026).

## D-42 · Enero de 2027 (20/12/2026)

- ✔ Desde 2027 el calendario y la app solo usan textos subidos.
- ✔ `content/daily/2027-01.md` listo, validado (31 días) y subido desde el panel (20/12/2026).

## D-43 · Ilustraciones en acuarela (21/12/2026)

- ✔ 8 acuarelas originales en la app; carátula de cada canción elegible en el panel.
- ✅ Migración `20261221120000_song_illustration.sql` aplicada en la nube (21/12/2026).

## D-44 · Bloqueos de tienda (21/12/2026)

- ✔ `content:check`/`content:build` vuelven a funcionar (ignoran `content/daily/`).
- ✔ `pnpm release:prepare` deja la app sin DEMO; `release:check` pasa ✔.
- ✔ Nube revisada (21/12/2026): 1 canción publicada con licencia `verified`, ninguna DEMO;
  licencias BSB, WEB y KJV `verified`; sin datos DEMO en `ops.app_configuration`.
