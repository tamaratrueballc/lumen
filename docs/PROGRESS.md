# Progreso

## Fase 1 — Fundamentos (11/12/2026) — completada, pendiente de revisión

| #   | Tarea                                                   | Estado                                                                                                  |
| --- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | Inspeccionar directorio                                 | ✔ `/home/user` estaba vacío; no se sobrescribió nada                                                    |
| 2   | Monorepo, TS estricto, ESLint, Prettier, scripts        | ✔ pnpm + Turborepo; `lint`, `typecheck`, `test`, `check`, `format`                                      |
| 3   | App Expo, 5 pestañas, onboarding                        | ✔ 4 bienvenidas, intereses opcionales, «Continue without an account», «Coming soon» sin botones muertos |
| 4   | i18n                                                    | ✔ `en` completo; `es` preparado (vacío, desactivado)                                                    |
| 5   | Tokens + componentes claro/oscuro                       | ✔ 20 componentes; contraste verificado                                                                  |
| 6   | Supabase local, migraciones, RLS + pruebas              | ✔ 7 migraciones, 15 tablas, 88 pruebas pgTAP (sin Docker; ver D-06)                                     |
| 7   | Auth por email; Apple/Google preparados; uso sin cuenta | ✔ código listo; **no probado contra un servidor de Auth real**                                          |
| 8   | Importador BSB/WEB/KJV                                  | ✔ importado en PostgreSQL local y verificado contra eBible                                              |
| 9   | Parser de referencias                                   | ✔ `packages/core`, con pruebas                                                                          |
| 10  | País de la tienda + regla de exclusión                  | ✔ lógica y pruebas; ⚠ módulo nativo del storefront pendiente (D-11)                                     |
| 11  | Documentación                                           | ✔ README, CLAUDE.md, .env.example, docs/*                                                               |
| 12  | Lint, typecheck, pruebas, app ejecutable                | ✔ todo en verde; bundle iOS/Android generado; ⚠ no ejecutada en simulador (no disponible aquí)          |

### Resultados de verificación

| Comprobación                | Resultado                                                                      |
| --------------------------- | ------------------------------------------------------------------------------ |
| `pnpm typecheck`            | 6/6 paquetes sin errores                                                       |
| `pnpm lint`                 | 6/6 paquetes, 0 errores, 0 avisos                                              |
| `pnpm test`                 | 239 pruebas: core 70, ui-tokens 32, i18n 4, import-bible 22, mobile 111        |
| `pnpm db:test`              | 6 archivos, 88 pruebas pgTAP, PASS (con y sin seed DEMO)                       |
| `expo export` iOS + Android | OK, 7 archivos de fuente incluidos                                             |
| Importación                 | BSB 66 libros / 31 086 versículos · WEB 81 / 38 029 · KJV 66 / 31 102 (≈ 9 s)  |
| `verify-text` vs eBible VPL | BSB y KJV 100 % idénticos; WEB idéntico salvo 4 etiquetas de hablante (Cantar) |

### Real · simulado · pendiente

- **Real**: monorepo, lógica de dominio, tokens y componentes, i18n, navegación y onboarding,
  ajustes persistentes, regla de país (con región del dispositivo), esquema + RLS + pruebas,
  importador y verificación del texto, exportar/eliminar cuenta (BD probada).
- **Simulado / maqueta**: MiniPlayer (sin audio), versículo del día (fijo, BSB Sal 119:105),
  seed DEMO, iconos de la plantilla de Expo.
- **Pendiente**: módulo nativo del storefront; prueba en simulador/dispositivo; prueba con
  `supabase start` (Docker) y flujo de email real; verificación humana de licencias y
  publicación de traducciones; textos legales (versión `draft-0`); traducción al español.

## Próxima: Fase 2 — lector bíblico, búsqueda, favoritos (no iniciada; requiere aprobación)
