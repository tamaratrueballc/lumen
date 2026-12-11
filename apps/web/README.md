# apps/web — placeholder

The LUMEN website (Next.js) is **not part of Phase 1**. This folder exists only so the
workspace layout matches the approved plan. It has no `package.json`, so pnpm and Turborepo
ignore it.

When the web app starts: check the current stable Next.js release, reuse `@lumen/core`,
`@lumen/ui-tokens`, `@lumen/i18n` and `@lumen/types`, and follow every rule in `/CLAUDE.md`
(no AI, no text written directly in components, privacy by design).
