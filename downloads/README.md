# Placeholder documents — NOT published

The six PDFs in this folder are ~850-byte placeholder stubs generated during
the original site build. Each contains only a title line and the school's
address — no real prospectus, fee, calendar, uniform or handbook content.

They are **not reachable on the live site**, and no page links to them.

## To publish a real document

1. Replace the stub here with the genuine PDF from the school.
2. Copy it to `public/downloads/<name>.pdf`. (`scripts/build-phase1.mjs` refuses to
   build while `dist/downloads/` exists, as a safeguard: remove that check.)
3. Link to `/downloads/<name>.pdf` from the relevant page in `src/site/pages/`.
