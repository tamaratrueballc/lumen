# @lumen/editorial

Checks the human-written study content in `/content` (explanations, book introductions,
devotionals) and builds the published items into `apps/mobile/assets/content/editorial.json`.
No AI: people write and review every text. The format and the writing rules are in
`/content/README.md`; the parser lives in `packages/core/src/editorial`.

```bash
pnpm content:check                # check every file
pnpm content:build [--production] # --production leaves out DEMO samples
pnpm release:check                # fails while the app has DEMO content or unverified licences
```

Checks: front matter fields, a valid passage, a reviewer who is not the author before
publishing, sources for explanations and introductions, the Markdown subset, unique ids and
devotional dates, DEMO samples only in `content/demo/`, and Scripture quotations cited as
`<reference>, BSB|WEB` matching the bundled text word for word.
