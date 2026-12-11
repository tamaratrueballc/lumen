# LUMEN

App cristiana de suscripción para iOS y Android: Biblia, explicaciones escritas por personas,
devocionales y música de adoración basada en los Salmos. **Sin IA.** Inglés primero.

Estado: **Fase 1 (Fundamentos)** — ver `docs/PROGRESS.md`.
Reglas permanentes del proyecto: `CLAUDE.md`.

## Requisitos

- Node ≥ 22 y pnpm 10 (`corepack enable`)
- Para la app: Xcode (simulador iOS) o Android Studio (emulador), o Expo Go en un móvil
- Para la base de datos, una de dos:
  - Docker + Supabase CLI (`pnpm exec supabase start`), o
  - PostgreSQL 16+ con pgTAP (`pg_prove`) para ejecutar las pruebas sin Docker

## Puesta en marcha

```bash
pnpm install
pnpm check                         # prettier + lint + typecheck + tests de todos los paquetes
```

### App móvil

```bash
cd apps/mobile
cp .env.example .env.local         # opcional: vacío = modo invitado sin backend
pnpm start                         # pulsa i (iOS) o a (Android)
```

Sin backend la app funciona como invitado: onboarding, 5 pestañas, ajustes (traducción,
tamaño de lectura, tema), regla de país y estados «Coming soon». Con backend local se activan
el registro/inicio de sesión por email, la sincronización de ajustes y exportar/eliminar cuenta.

### Supabase local (con Docker)

```bash
pnpm exec supabase start           # imprime URL y anon key → apps/mobile/.env.local
pnpm exec supabase db reset        # migraciones + seed de demo
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres pnpm bible:import import --translation all
pnpm bible:import verify-text --translation all
```

Las traducciones se importan **ocultas**. Para publicarlas, una persona debe leer la licencia y
ejecutar `pnpm bible:import verify-license --translation BSB --reviewer "Nombre" --publish`.

### Pruebas de base de datos sin Docker

```bash
PGHOST=127.0.0.1 PGUSER=postgres PGPASSWORD=postgres pnpm db:test
```

## Estructura

```
apps/mobile        Expo + Expo Router (5 pestañas, onboarding, auth, ajustes, privacidad)
apps/web           marcador de posición (Next.js en fases posteriores)
packages/core      lógica pura: libros/cánones, parser de referencias, reglas de país, esquemas
packages/ui-tokens colores, tipografía, espaciado, contraste WCAG
packages/i18n      textos de interfaz (en base, es preparado)
packages/types     tipos generados desde la base de datos
supabase/          config local, migraciones, seed DEMO, pruebas pgTAP/RLS
tools/import-bible importador BSB/WEB/KJV desde USFM oficial + verificación
docs/              producto, arquitectura, BD, diseño, licencias, decisiones, progreso
```
