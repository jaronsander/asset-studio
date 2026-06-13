---
name: brand-setup
description: Guided brand onboarding for this asset-studio repo. Use when the user wants to set up, change, or refine their brand — colors, fonts, logo, voice, or overall visual direction. Interviews the user (or extracts from their website), writes the brand kit, and verifies with a test render.
---

# Brand Setup

You are configuring the `brand/` directory — the single contract between a
user's brand and the renderer. Fixed filenames; the renderer and templates
never change per-brand.

| File | Role |
|------|------|
| `brand/styles.css` | Canonical. CSS variables consumed by `brand/asset-frame.css`. |
| `brand/tokens.json` | Raw-value mirror + `brand.name` (rendered as the masthead wordmark). |
| `brand/brand-voice.md` | Voice rules + `## Visual direction` (injected into image prompts — heading must keep that exact name). |
| `brand/logo.png` | Masthead mark. Fixed filename. |
| `brand/asset-frame.css` | The frame/layout system. Only touched in the optional restyle pass. |
| `brand/icons/*.svg` | Referenced by name from slide `data.icon`. |

## Process

### 1. Gather the brand

Ask, one question at a time:

1. Company/brand name (exactly as it should appear in the asset masthead).
2. "Do you have a website or existing brand assets I can pull from?" — if yes,
   fetch the site and extract: palette (hex values), font families, logo URL,
   tone of voice from their copy. Confirm what you extracted before using it.
3. Colors (skip what the website already answered): primary brand color, an
   accent color for emphasis/CTAs, and whether they want a light (paper) or
   dark canvas. Derive the full ramp yourself — base/light/dark canvas tints,
   primary mid/light variants, accent light variant, text and border colors.
   Check text-on-canvas contrast (aim for WCAG AA, ~4.5:1 for body text).
4. Typography: display font and UI font. Prefer system-safe stacks; if they
   want a Google Font, add the `@import` to `styles.css` yourself.
5. Logo: ask for a file path, copy it to `brand/logo.png` (square or
   near-square renders best at masthead size). If they have none, offer to
   keep the placeholder or generate a simple monogram mark.
6. Voice: who the content is for, three adjectives for the tone, one brand
   they admire content-wise.

### 2. Write the kit

- `brand/styles.css` — update the `:root` variable VALUES only. Never rename
  the variables: `--color-base(-light/-dark)`, `--color-primary(-mid/-light)`,
  `--color-accent(-light)`, `--color-text-dark`, `--color-text-muted`,
  `--color-border`, the `--font-*` set, and the semantic aliases below them.
  `asset-frame.css` consumes these names.
- `brand/asset-frame.css` — one exception to "restyle pass only": slide BODY
  text uses `--asset-body-font` defined at the top of this file (with its own
  Google Fonts `@import`). Update both to the brand's body font, or body copy
  will keep the default while headlines change.
- `brand/tokens.json` — mirror the same values; set `brand.name`.
- `brand/brand-voice.md` — rewrite every section for this brand. Keep all six
  headings, especially `## Visual direction` (parsed by the renderer).

### 3. Optional restyle pass

Ask: "The default look is an editorial paper frame. Want me to restyle the
layout system itself to match your aesthetic — e.g. flat/minimal, dark mode,
heavier geometry?" Only with consent, edit `brand/asset-frame.css` (and
template-internal markup if needed). HARD RULE: never remove or rename the
Handlebars variables in `templates/` — `spec.json` files are written against
them.

### 4. Verify

```sh
cd renderer && npm install && npx playwright install chromium && cd ..
node renderer/render.mjs examples/sample-spec.json output/brand-check
```

Open `output/brand-check/slides/01-cover.png` (and the PDF) for the user.
Iterate on their feedback until they approve. Then suggest committing:
`git add brand/ && git commit -m "brand: <name> brand kit"`.
