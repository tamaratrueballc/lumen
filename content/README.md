# Contenido de estudio — guía para autores y revisores

Aquí viven las **explicaciones**, **introducciones a libros** y **devocionales** de LUMEN.
Pueden escribirlos personas o redactarse como **borrador con ayuda de IA** (Claude, durante el
desarrollo; `drafted_with: ai`). En los dos casos **una persona los revisa y aprueba** antes de
publicarse: hoy, **Paul** (D-25). La app nunca usa IA.

## Cómo revisa Paul

1. Los borradores están en `status: in_review`. Se ven en la vista previa marcados «DRAFT» y con
   el aviso «Draft waiting for review»; **nunca** entran en la versión de las tiendas.
2. Paul lee cada texto en la vista previa (o aquí, en GitHub) y dice qué cambiar.
3. Cuando lo aprueba: `status: published`, `reviewed_at: <fecha>` y `review: approved` (lo
   aprobó tal cual) o `review: edited` (lo modificó antes de aprobarlo).
4. Debajo de cada texto la app muestra una firma que siempre dice lo que pasó:
   «Waiting for Paul’s review» → «Reviewed and approved by Paul · fecha» o «Edited and approved by
   Paul · fecha». En los borradores de IA añade «First draft prepared with AI assistance».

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
reviewer: Otra Persona # obligatorio para publicar; distinto del autor
drafted_with: person # person | ai (borrador redactado con ayuda de IA)
review: approved # approved | edited (lo que hizo el revisor al aprobarlo)
reviewed_at: 2026-12-12 # obligatorio para publicar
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
- En la versión de las tiendas solo entra lo `published`, con revisor (otra persona) y fecha de
  revisión. La vista previa de desarrollo también muestra lo que está `in_review`, marcado.
- Un borrador con `drafted_with: ai` debe nombrar desde el principio a quien lo revisará.
- Un devocional con `date` se muestra ese día; los que no tienen fecha se turnan, uno por día.

## Recorrido de los Salmos (D-34)

`content/journeys/psalms/psalm-001.md` … `psalm-150.md`: un archivo por día (el día N es el
Salmo N). Se revisan igual que el resto: `status: in_review` → `published` con `reviewed_at`.

```markdown
---
journey: psalms
day: 23
title: The Lord is my shepherd
prompt: Which part of the shepherd’s care do you most need today?
author: Claude (AI)
drafted_with: ai
reviewer: Paul
status: in_review
---

Una introducción breve (uno o dos párrafos). Sin citas `>`: el lector abre el salmo entero.
```

## Versículo del día (D-36)

`content/verses/verse-of-the-day.md`: 366 líneas, una referencia por día del año (la línea 60
es el 29 de febrero). Solo referencias, nunca el texto: la app lo toma de su Biblia. Paul la
revisa como el resto (`status: published` + `reviewed_at`). Se admiten rangos de hasta 4
versículos del mismo capítulo (`Philippians 4:6-7`).

## Revisar desde el panel (D-39)

Paul puede aprobar cualquier archivo `in_review` en la sección **Revisar** del panel. Cada hora
una tarea de GitHub pone `status: published` y `reviewed_at` en los archivos aprobados, si su
texto no ha cambiado desde la aprobación. Revisar a mano en el archivo sigue funcionando.

## Comandos

```bash
pnpm content:check                # revisa todos los archivos y dice qué falla y en qué línea
pnpm content:build                # construye lo publicado en la app (con las muestras DEMO)
pnpm content:build --production   # lo mismo sin DEMO: para las versiones de las tiendas
pnpm release:check                # falla si la app lleva DEMO o licencias sin verificar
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
