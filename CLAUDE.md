# Asset Studio

Brandable social-asset generator: a deterministic renderer (spec.json →
Handlebars HTML → Playwright PNGs → PDF) plus a `brand/` directory that holds
everything brand-specific. Asset types: `carousel`, `single_image`,
`infographic`.

## The two skills

- **brand-setup** (`.claude/skills/brand-setup/`) — guided brand onboarding.
  Use it whenever the user wants to set up or change their brand.
- **create-asset** (`.claude/skills/create-asset/`) — topic → spec.json →
  rendered asset. Use it whenever the user asks for a carousel, post image,
  or infographic. It contains the full spec contract and template catalog.

## Commands

```sh
cd renderer && npm install && npx playwright install chromium   # once
node renderer/render.mjs <spec.json> <outDir>                   # render
cd renderer && npm test                                         # tests
node renderer/render.mjs examples/sample-spec.json output/smoke # smoke check
```

## Architecture rules

- `brand/` is the ONLY place brand-specific values live. Fixed filenames:
  `styles.css` (canonical), `tokens.json` (raw mirror + `brand.name`),
  `brand-voice.md` (voice + `## Visual direction`, parsed by the renderer),
  `logo.png`, `asset-frame.css`, `icons/`.
- Templates (`templates/`) are pure structure — no inline colors or fonts.
  Their Handlebars variables are a public contract; never rename them.
- CSS variable NAMES in `styles.css` are a public contract consumed by
  `asset-frame.css`; rebrand by changing VALUES.
- `data` in spec.json passes straight to Handlebars. Real Unicode only
  (`{{ }}` escapes HTML entities); `{{{body}}}` fields accept trusted HTML.
- `GEMINI_API_KEY` (env) enables generated hero images for slides with an
  `image_brief`; everything works without it (solid-color fallback). Generated
  images cache in `assets/hero-images/` keyed by brief hash.
- Output goes to `output/<slug>/` (gitignored). Filled HTML is kept in
  `output/<slug>/tmp/` for layout debugging.
