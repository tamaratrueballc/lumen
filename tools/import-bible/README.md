# @lumen/import-bible

Imports BSB, WEB and KJV **unmodified** from the official eBible.org USFM archives into
`content.bible_*`, records licence evidence in `content.content_licenses`, and verifies the
result word for word against eBible.org's own plain-text (VPL) export.

```bash
pnpm bible:import import --translation all            # download (or reuse) + parse + write
pnpm bible:import import --translation BSB --dry-run  # parse and validate only
pnpm bible:import verify-text --translation all       # compare stored text with eBible's VPL
pnpm bible:import status                              # counts, licence state, publication
pnpm bible:import verify-license --translation BSB --reviewer "Full Name" [--publish]
pnpm bible:bundle [--allow-unverified]                # text shipped inside the app (BSB, WEB)
```

`bible:bundle` writes one JSON file per book to `apps/mobile/assets/bible/<code>/` plus
`manifest.json`, and regenerates `apps/mobile/src/features/bible/bundled.ts`. It reads licence
states from the database and refuses unverified licences unless `--allow-unverified` is given
(development only). KJV is never bundled (UK Crown rights; see `docs/DECISIONS.md` D-23).

`DATABASE_URL` defaults to the local Supabase stack (`127.0.0.1:54322`). Non-local hosts are
refused unless `--allow-remote` is passed.

## Sources (put them here if the download is blocked)

Files are cached in `tools/import-bible/sources/` (git-ignored). With `--offline`, nothing is
downloaded and these exact file names must be present:

| Translation | USFM archive                                                           | Cross-check export | Licence page (evidence)                                       |
| ----------- | ---------------------------------------------------------------------- | ------------------ | ------------------------------------------------------------- |
| BSB         | `engbsb_usfm.zip` from https://ebible.org/Scriptures/engbsb_usfm.zip   | `engbsb_vpl.zip`   | `bsb-license.html` ← https://berean.bible/terms.htm           |
| WEB         | `eng-web_usfm.zip` from https://ebible.org/Scriptures/eng-web_usfm.zip | `eng-web_vpl.zip`  | `web-license.html` ← https://ebible.org/eng-web/copyright.htm |
| KJV         | `eng-kjv_usfm.zip` from https://ebible.org/Scriptures/eng-kjv_usfm.zip | `eng-kjv_vpl.zip`  | `kjv-license.html` ← https://ebible.org/kjv/copr.htm          |

## What "unmodified" means here

Kept exactly: every word and punctuation mark of the verse text, verse numbers, verse bridges,
words of Jesus (`\wj`), translator additions (`\add`), divine name (`\nd`) as spans, paragraph
and poetry breaks, section headings and psalm superscriptions (`\d`).
Dropped (not Bible text): footnotes and cross references (`\f \x \fe`), Strong's numbers and
other word-level attributes, alternative verse numbers (`\va \vp`), parallel-passage
references (`\r`). Whitespace is normalised. Footnotes may be imported in a later phase.

Speaker labels (`\sp`) printed inside a verse (WEB Song of Songs 1:4, 5:1, 6:13, 8:5) stay in
place, as eBible.org prints them, marked with the `speaker` span; between verses they become the
heading of the next verse. `verify-text` reports BSB, WEB and KJV as 100 % identical.

KJV includes the 1611 Apocrypha (80 books). Its "Rest of Esther" is numbered 10–16, which the
`chapterRanges` setting in `src/sources.ts` allows.

## Publication rule

A translation is imported with `is_active = false`. The database refuses to activate it until
its licence row is `verified`, which needs a named person (`--reviewer`) who has read the
licence. Only then does `--publish` make it visible to the app.
