# CLAUDE.md — instrucciones permanentes para trabajar en LUMEN

LUMEN es una app cristiana de suscripción (iOS/Android): lectura de la Biblia, explicaciones
fieles al texto bíblico, devocionales y música de adoración basada en los Salmos.
Lee también `docs/PRODUCT.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` y
`docs/PROGRESS.md` antes de empezar una tarea.

## Decisiones innegociables (no las cambies sin aprobación expresa de la propietaria)

1. **Sin IA en la app.** Nada de chat con IA, respuestas generadas, llamadas a proveedores de
   IA (OpenAI, Anthropic, Google…), embeddings ni búsqueda semántica. **No instales SDKs de IA.**
2. **Coste de IA: 0 $. Ninguna API de pago.** Explicaciones y devocionales se cargan como
   contenido. Claude redacta textos durante el desarrollo (`drafted_with: ai`, D-25). Desde el
   20/12/2026 (D-40, decisión expresa de la propietaria) **se publican sin la aprobación de
   Paul**, y la app **no** muestra el aviso «redactado con ayuda de IA». A cambio, Claude
   **siempre comprueba que cada texto es fiel**: citas BSB palabra por palabra, referencias y
   encabezados correctos, nada inventado. La app tampoco afirma que una persona los revisó.
3. **Inglés primero** (idioma base de interfaz y contenido); español después. i18n desde el
   principio: **ningún texto de interfaz va escrito directamente en los componentes**
   (ESLint `react/jsx-no-literals` lo impide; las claves viven en `packages/i18n/src/locales`).
4. **Traducciones de dominio público**, importadas **sin modificar**:
   - **BSB** (por defecto) — dominio público desde el 30/04/2023 — https://berean.bible/terms.htm
   - **WEB** (opcional) — dominio público; «World English Bible» es marca de eBible.org —
     https://ebible.org/eng-web/copyright.htm
   - **KJV** (opcional) **excepto cuentas del Reino Unido** (derechos de la Corona) —
     https://ebible.org/kjv/copr.htm
   - La elección del usuario se guarda. Notas, subrayados y favoritos se guardan **por referencia
     (libro, capítulo, versículo)**, nunca el texto.
   - Cada traducción tiene en BD la lista de países donde se oculta (KJV: `GB`). El país sale del
     _storefront_ de la tienda. Si un usuario con KJV pasa a una cuenta GB → cambio automático a BSB.
   - WEB incluye deuterocanónicos: el modelo admite cánones distintos y avisa si un libro no
     existe en la traducción activa.
5. **5 pestañas:** Today, Bible, Study, Listen, My faith; mini‑reproductor persistente sobre la
   barra de pestañas.
6. **Privacidad por diseño:** RGPD (se opera desde España), datos mínimos, diario privado por
   defecto, **ninguna analítica con texto del usuario**, eliminación y exportación de cuenta.
7. **No activar servicios de pago** (Supabase Pro, Apple Developer, Google Play, RevenueCat,
   Cloudflare de pago) **sin autorización**. Trabaja en local o con planes gratuitos.

La planificación (Fase 0) está aprobada: no cambies alcance, stack ni estructura sin preguntar.
Antes de cambiar una tecnología, propone la alternativa y espera respuesta.

## Prioridades (en este orden)

1. Seguridad y privacidad · 2. Fiabilidad del texto bíblico · 3. Experiencia de usuario ·
2. Accesibilidad · 5. Mantenibilidad · 6. Rendimiento

## Normas de desarrollo

- TypeScript estricto. Sin `any` salvo justificación documentada en el propio código.
- Componentes pequeños; UI, lógica de negocio (`packages/core`) y acceso a datos separados.
- Toda pantalla tiene estados de carga, vacío, error y sin conexión.
- Pantallas aún no construidas muestran un «Coming soon» claro (`ComingSoon`); **nunca botones muertos**.
- Ningún secreto en el repositorio; solo `.env.example`.
- Sin dependencias innecesarias. Comprueba versiones estables actuales antes de añadir una.
- Datos de demo marcados `DEMO` y nunca en producción (`supabase/seed/`).
- No usar imágenes, fuentes ni textos con derechos sin licencia verificada (`docs/LICENSES.md`).
- Documenta cada decisión técnica en `docs/DECISIONS.md` y el avance en `docs/PROGRESS.md`.
- Accesibilidad para público 50+: texto de interfaz 17 px, lectura 20 px (16–32), respeta el
  tamaño de texto del sistema, objetivos táctiles ≥ 48×48, contraste WCAG AA, animaciones
  desactivadas con «reducir movimiento». El dorado (`accent`) nunca es color de texto en claro.

## Base de datos

- Esquemas `content` (público, solo lectura), `private` (filas propias, RLS), `ops` (configuración).
- UUID como PK, `created_at`/`updated_at`, FKs, índices únicos, **RLS en todas las tablas con
  pruebas automáticas** (`supabase/tests`).
- Migraciones versionadas y **solo aditivas**: nunca edites una migración aplicada; crea otra.
- Una traducción no se publica sin licencia `verified` (lo impide un trigger).
- Tras cambiar migraciones: `pnpm db:test`, `pnpm db:erd`, regenerar `packages/types`.

## Comandos

```bash
pnpm install
pnpm lint && pnpm typecheck && pnpm test   # o: pnpm check (incluye prettier)
pnpm db:test                               # pgTAP + RLS (PostgreSQL local con pgTAP)
pnpm db:erd                                # regenera el diagrama de docs/DATABASE.md
pnpm bible:import import --translation all
pnpm bible:bundle [--allow-unverified]     # texto bíblico dentro de la app (BSB, WEB)
pnpm content:check && pnpm content:build   # contenido de estudio (content/README.md)
pnpm release:prepare                       # antes de una versión de tienda: quita DEMO y comprueba (release:check)
pnpm --filter @lumen/mobile start          # Expo
```

Telemetría desactivada en CLIs (`supabase telemetry disable`, `turbo telemetry disable`).
