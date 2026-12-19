# Arquitectura

```mermaid
flowchart LR
  subgraph App["apps/mobile (Expo / React Native)"]
    R[app/ — rutas Expo Router] --> F[src/features — casos de uso por dominio]
    F --> C[src/components — UI base]
    F --> L[src/lib — supabase, i18n, almacenamiento, red, país]
  end
  subgraph Pkgs["packages/"]
    core["@lumen/core<br/>libros, cánones, referencias, reglas de país, esquemas zod"]
    tokens["@lumen/ui-tokens"]
    i18n["@lumen/i18n"]
    types["@lumen/types (generado)"]
  end
  F --> core
  C --> tokens
  L --> i18n
  L --> types
  L -->|PostgREST + RLS, Auth| SB[(Supabase: content / private / ops)]
  IB[tools/import-bible] -->|USFM oficial eBible.org| SB
```

## Capas

| Capa              | Dónde                                | Regla                                                                             |
| ----------------- | ------------------------------------ | --------------------------------------------------------------------------------- |
| Rutas / pantallas | `apps/mobile/app/`                   | Componen features y componentes; sin lógica de negocio ni acceso directo a datos. |
| Features          | `apps/mobile/src/features/<dominio>` | Hooks de datos (TanStack Query), formularios, piezas de UI del dominio.           |
| Componentes base  | `apps/mobile/src/components`         | Presentacionales, tematizados, accesibles, textos vía props o i18n.               |
| Infraestructura   | `apps/mobile/src/lib`                | Cliente Supabase, i18n, SecureStore, AsyncStorage, NetInfo, país de la tienda.    |
| Dominio puro      | `packages/core`                      | Sin React ni red; 100 % probado con Vitest. Compartido con web y herramientas.    |
| Datos             | `supabase/`                          | Esquemas, RLS, funciones; la seguridad vive aquí, no en el cliente.               |

## Navegación

```
app/
  index.tsx                 → /today si el onboarding terminó, si no /welcome
  (onboarding)/welcome      4 pantallas de bienvenida (saltar / siguiente / atrás)
  (onboarding)/interests    intereses opcionales (se puede saltar)
  (onboarding)/account      crear cuenta · iniciar sesión · continuar sin cuenta
  auth/sign-in, auth/sign-up
  (tabs)/today | bible | study | listen | my-faith   + MiniPlayer sobre la barra
  settings                  traducción, tamaño de lectura, tema, idioma, país detectado
  privacy                   exportar datos, eliminar cuenta
```

## Estado

- **Servidor**: TanStack Query (caché, reintentos, `onlineManager` conectado a NetInfo).
- **Cliente**: Zustand persistido (`lumen.settings.v1`): ajustes, onboarding, intereses,
  aviso de cambio de traducción. Hidratación expuesta con `useSyncExternalStore`.
- **Sesión**: Supabase Auth con almacenamiento en SecureStore (troceado a 1800 caracteres).

## Modo sin backend

Si faltan `EXPO_PUBLIC_SUPABASE_URL/ANON_KEY`, `supabase` es `null`: la app funciona como
invitado con el registro local de traducciones (`features/bible/catalog.ts`, copia del
migration de datos) y las pantallas de cuenta muestran un aviso en vez de fallar.

## Regla de país

`useEnforceTranslationCountryRule` (en `app/_layout.tsx`) detecta el país
(`store-country.ts` → `pickCountry`), y con `resolveTranslationForCountry` cambia a BSB si la
traducción elegida está excluida en ese país, mostrando una vez `TranslationNotice`.

## Audio (D-27, D-28)

- Un único reproductor `expo-audio` (`src/features/listen/player.ts`) para el mini‑reproductor,
  la pestaña Listen y la pantalla del reproductor.
- Canciones incluidas en la app (`assets/music`, construidas desde `content/music`) y canciones
  del servidor (`server-songs.ts`: `content.songs` + `content.song_passages`, guardadas en
  AsyncStorage para verlas sin conexión).
- El audio de las canciones del servidor está en Cloudflare R2. `song-files.ts` pide a la Edge
  Function `song-audio` una URL firmada (1 h), la reproduce y guarda el archivo en la carpeta
  privada de la app; la próxima vez suena desde ahí, también sin conexión.
- `PassageSongs` muestra bajo cada capítulo las canciones que lo cantan, en cualquier libro.

## Panel de administración (`apps/admin`)

Expo web aparte (sin pestañas ni código de la app móvil). Usa `@lumen/core`, `@lumen/i18n`
(espacio `admin`) y `@lumen/ui-tokens`. Habla con Supabase con la clave pública y la sesión del
administrador; RLS decide qué puede hacer. La subida va directa del navegador a R2 con la URL
firmada de `song-audio` (el bucket necesita CORS para `PUT` desde el dominio del panel).

## LUMEN Plus (D-30)

`ops.my_access()` decide (suscripción de tienda, invitación por correo confirmado o
administrador). Reglas puras en `packages/core/src/access`; en la app,
`src/features/paywall/access.ts` (estado guardado, `useAccess`, `useOpenSong`) y `PlusLock`;
pantalla `app/subscribe.tsx`. `song-audio` repite la comprobación en el servidor.

## Herramientas

`tools/import-bible` (Node + `pg`): descarga → parsea USFM → valida contra `@lumen/core` →
escribe en una transacción → verifica contra el export VPL. Ver su README.
