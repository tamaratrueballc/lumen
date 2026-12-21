# Contenido de estudio — guía para autores

Aquí viven las **explicaciones**, **introducciones a libros** y **devocionales** de LUMEN.
Pueden escribirlos personas o redactarlos Claude durante el desarrollo (`drafted_with: ai`).
La app nunca usa IA.

## Publicación sin aprobación previa (D-40)

Desde el 20/12/2026, por decisión de la propietaria, los textos se publican **sin la aprobación
de Paul** (`status: published`, sin `reviewer`) y la app **no** muestra el aviso «redactado con
ayuda de IA» ni dice que una persona los revisó. A cambio, **antes de publicar, Claude comprueba
que cada texto es fiel**: citas BSB palabra por palabra (lo comprueba también la herramienta),
referencias, encabezados y atribuciones de los salmos tal como dice el texto, y nada inventado.

Si alguien revisa un texto de verdad, puede añadir `reviewer`, `reviewed_at` y `review`: la app
lo dirá («Reviewed and approved by …»). Un texto escrito por una persona muestra «Written by …».
El calendario del panel enseña qué devocional y qué versículo salen cada día.

Cada texto es un archivo Markdown. El nombre del archivo es su identificador: minúsculas,
números y guiones (`john-3-16-21.md`). **No lo cambies una vez publicado.**

```
content/
  explanations/    explicaciones de un pasaje
  introductions/   introducciones a un libro
  devotionals/     devocionales
  demo/…           muestras DEMO para desarrollo (nunca en la versión publicada)
```

## Formato

```markdown
---
kind: explanation # explanation | introduction | devotional
title: Loved by God
summary: One or two sentences shown in lists.
passage: John 3:16-21 # introducciones: «book: John» en su lugar
author: Nombre Apellido
reviewer: Otra Persona # opcional (D-40); si se indica, distinto del autor
drafted_with: person # person | ai (borrador redactado con ayuda de IA)
review: approved # approved | edited (lo que hizo el revisor al aprobarlo)
reviewed_at: 2026-12-12 # solo si hubo revisión (D-40)
status: draft # draft | in_review | published
themes: [trust, peace] # peace, trust, forgiveness, rest
sources: # obras consultadas (obligatorio salvo en devocionales)
  - Autor, Título, editorial, año, página
date: 2026-12-24 # solo devocionales: el día en que se muestra (opcional)
---

## Un subtítulo

Un párrafo. Se puede usar **negrita** y _cursiva_.

> For God so loved the world that He gave His one and only Son…
> — John 3:16, BSB

- Una lista
- de puntos breves
```

Reglas que comprueba la herramienta:

- Solo `##` para subtítulos (el título va arriba). Sin HTML ni enlaces.
- El pasaje debe ser una referencia válida.
- **Citas bíblicas**: si la línea de cita termina en `, BSB` o `, WEB`, el texto citado se
  compara **palabra por palabra** con la traducción incluida en la app. Se puede citar parte de
  un versículo, pero no cambiar una palabra. La KJV no se puede citar así (no está en la app).
- En la versión de las tiendas solo entra lo `published`. La vista previa de desarrollo también
  muestra lo que está `in_review`, marcado «Not published yet».
- `reviewer` es opcional; si se indica, tiene que ser una persona distinta del autor.
- Un devocional con `date` se muestra ese día; los que no tienen fecha se turnan, uno por día.

## Recorrido de los Salmos (D-34)

`content/journeys/psalms/psalm-001.md` … `psalm-150.md`: un archivo por día (el día N es el
Salmo N). Se publican igual que el resto (`status: published`).

```markdown
---
journey: psalms
day: 23
title: The Lord is my shepherd
prompt: Which part of the shepherd’s care do you most need today?
author: Claude (AI)
drafted_with: ai
status: published
---

Una introducción breve (uno o dos párrafos). Sin citas `>`: el lector abre el salmo entero.
```

## Versículo del día (D-36)

`content/verses/verse-of-the-day.md`: 366 líneas, una referencia por día del año (la línea 60
es el 29 de febrero). Solo referencias, nunca el texto: la app lo toma de su Biblia. Se publica
como el resto (`status: published`). Se admiten rangos de hasta 4
versículos del mismo capítulo (`Philippians 4:6-7`).

## Calendario en el panel (D-40)

La sección **Calendario** del panel muestra, día a día, el devocional y el versículo que la app
enseña (verde: publicado; ámbar: sin publicar; rojo: falta texto). Los datos los genera
`pnpm content:build` en `apps/admin/src/generated/calendar.json`. El escritorio de revisión de
D-39 se retiró.

## Textos de cada día: un archivo por mes (D-41)

Cada día la app publica **un versículo del día y un devocional**. Se suben desde el panel
(Calendario → «Subir mes») con **un archivo Markdown por mes**, preparado con Claude a primeros
del mes anterior (p. ej. `2027-02.md` a primeros de enero):

```markdown
# 2027-02

## 2027-02-01

verse: Psalm 46:1
title: A very present help
passage: Psalm 46:1-3

> God is our refuge and strength, an ever-present help in times of trouble.
> — Psalm 46:1, BSB

The devotional, in one or more paragraphs.
```

- Un apartado `## AAAA-MM-DD` por cada día del mes, sin huecos ni repeticiones.
- `verse:` hasta 4 versículos seguidos; `title:` y `passage:` obligatorios si hay devocional.
- El panel comprueba el archivo antes de guardar: días, referencias que existen en la Biblia y
  **cada cita BSB palabra por palabra**. Si hay errores no guarda nada y ofrece «Copiar los
  errores para Claude».
- «Publicar mes» o «Guardar como borrador» sustituyen los textos de ese mes. Cada día también se
  puede añadir, editar o borrar en el propio calendario.
- Los archivos de cada mes se guardan en `content/daily/` (p. ej. `content/daily/2027-01.md`).
- Hasta el 31/12/2026, un día sin texto subido usa el contenido incluido en la app. Desde el
  1/1/2027 solo cuenta lo subido (D-42): un día vacío sale en rojo en el calendario.
- La app lee los días publicados de `content.daily_texts` y los guarda en el móvil (una semana
  atrás y cinco adelante), así que funciona sin conexión.

## Comandos

```bash
pnpm content:check                # revisa todos los archivos y dice qué falla y en qué línea
pnpm content:build                # construye lo publicado en la app (con las muestras DEMO)
pnpm content:build --production   # lo mismo sin DEMO: para las versiones de las tiendas
pnpm release:prepare              # versión de tienda: construye sin DEMO y ejecuta release:check
```

## Música (`content/music/`)

Cada canción es un archivo `.md` en `content/music/` y su audio (`.m4a`, `.mp3` o `.aac`) en
`content/music/audio/`. El nombre del archivo es su id (`el-senor-es-mi-pastor.md`).

```markdown
---
title: The Lord Is My Shepherd
artist: Echoes of the Psalms
passage: Psalm 23
audio: the-lord-is-my-shepherd.m4a
duration: 5:42
status: published
rights_holder: Echoes of the Psalms
licence_source: Hecha con SUNO Premier (suscripción activa al crearla), que da uso comercial
licence: unverified
# cuando alguien lo compruebe:
# licence: verified
# licence_verified_by: Paul …
# licence_verified_at: 2026-12-20
# carátula (opcional, D-43): shepherd, lamp, tree, hills, waters, stars, harp o rock
# illustration: shepherd
---

[Verse 1]
The Lord is my shepherd,
I shall not want.

[Chorus]
…
```

- La letra son líneas normales; una línea en blanco separa partes y `[Chorus]` arriba de una
  parte le pone nombre. Puede quedar vacía.
- `duration` se comprueba con el audio (si `ffprobe` está instalado).
- Sin `licence: verified` la canción se ve en la vista previa («Licence not checked»), pero
  **nunca entra en la tienda** (`pnpm release:check`).

## Ilustraciones (`content/illustrations/`, D-43)

Ocho acuarelas originales dibujadas para LUMEN en SVG: `shepherd` (Salmo 23), `lamp` (Salmo
119:105), `tree` (Salmo 1), `hills` (Salmo 121), `waters` (Salmo 23:2), `stars` (Salmo 8),
`harp` (Salmo 150) y `rock` (Salmo 62). Los SVG son el original; la app lleva copias en JPEG
(`apps/mobile/assets/illustrations/`). Si se cambia un SVG:

```bash
node tools/illustrations/render.mjs   # usa el Chromium de Playwright del entorno de desarrollo
```

La carátula de cada canción se elige en el panel; si no se elige, la app usa la del salmo que
canta (o una fija según la canción).
