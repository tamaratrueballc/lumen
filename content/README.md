# Contenido de estudio — guía para autores y revisores

Aquí viven las **explicaciones**, **introducciones a libros** y **devocionales** de LUMEN.
Los escriben personas y los revisa una segunda persona antes de publicarse. **No se usa IA**
para escribir, resumir ni traducir este contenido (ver `/CLAUDE.md`).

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
- Solo lo que está en `published` entra en la app; para publicar hacen falta revisor (otra
  persona) y fecha de revisión.
- Un devocional con `date` se muestra ese día; los que no tienen fecha se turnan, uno por día.

## Comandos

```bash
pnpm content:check                # revisa todos los archivos y dice qué falla y en qué línea
pnpm content:build                # construye lo publicado en la app (con las muestras DEMO)
pnpm content:build --production   # lo mismo sin DEMO: para las versiones de las tiendas
pnpm release:check                # falla si la app lleva DEMO o licencias sin verificar
```
