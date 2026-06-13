---
name: create-asset
description: Generate a branded social asset (LinkedIn-style carousel, single image, or infographic) from a topic, outline, or draft text. Designs the slides, writes the spec.json, renders it, and iterates with the user.
---

# Create Asset

Turn an idea into a rendered asset. Read `brand/brand-voice.md` FIRST — every
content decision (hooks, tone, CTAs, image briefs) flows from it.

## Process

1. **Clarify the input.** You need: the core idea (topic, outline, or full
   draft), and which `asset_type` fits — `carousel` (narrative, 5–8 slides),
   `single_image` (one bold hook), `infographic` (dense reference sheet).
   If the user didn't say, recommend one and confirm.
2. **Design the slide arc** per the voice doc: hook (cover) → substance
   (one idea per slide) → payoff/CTA. Show the user a one-line-per-slide
   outline before writing the spec.
3. **Write the spec** to `output/<slug>/spec.json` (see contract below).
4. **Render:** `node renderer/render.mjs output/<slug>/spec.json output/<slug>`
5. **Show the result** (open the PNG/PDF) and iterate. Filled HTML is dumped
   to `output/<slug>/tmp/` — open it in a browser when debugging layout.

## spec.json contract

```json
{
  "draft_slug": "kebab-case-slug",
  "asset_type": "carousel | single_image | infographic",
  "dimensions": { "w": 1080, "h": 1350 },
  "slides": [
    { "n": 1, "template": "<name>", "data": { }, "image_brief": null }
  ]
}
```

- `slides[].n` is 1-based and ordered; `template` names a file in
  `templates/<family>/<name>.html`.
- `data` is passed straight to Handlebars — the template's variables are the
  contract (catalog below).
- `image_brief` (string) requests a generated hero image — only on templates
  that support `hero_image` (cover, content-diagram, hook). Requires
  `GEMINI_API_KEY`; without it the renderer falls back to a solid background.
  Write briefs per the "Writing image briefs" section of the voice doc.
- Infographics auto-size to content height; `dimensions.h` is ignored.

### Hard-won formatting rules

- Use real Unicode (curly quotes ' ', em dashes —) in `data` strings.
  Handlebars `{{ }}` escapes HTML, so entities like `&lsquo;` render as
  literal text.
- Fields rendered with `{{{ }}}` accept trusted inline HTML (`<em>`, `<strong>`):
  `body` on content/content-icon/content-stat/content-diagram, and infographic `standard`/`compare` card bodies (`banner` card `body` is HTML-escaped — plain text only). Everything else is plain text.

## Template catalog

**carousel/** (also used for `single_image` dimensions 1080×1350)

| Template | data fields |
|---|---|
| `cover` | `eyebrow`, `headline`, `byline` (+ optional `image_brief`) |
| `content` | `kicker`, `h`, `body` (HTML ok), `byline` |
| `content-icon` | `kicker`, `h`, `body` (HTML ok), `byline`, `icon` (name from `brand/icons/`, e.g. `target` — the renderer resolves it and injects the markup as `icon_svg`, which is what you'll see in tmp/ HTML) |
| `content-stat` | `kicker`, `stat`, `stat_label`, `body` (HTML ok), `byline` |
| `content-diagram` | `kicker`, `h`, `body` (HTML ok), `byline` (+ optional `image_brief`) |
| `answers` | `kicker`, `h`, `answers[]` of `{label, text}`, `byline` |
| `cta` | `eyebrow`, `h`, `cta_text`, `cta_label`, `byline` |

**single/**

| Template | data fields |
|---|---|
| `hook` | `eyebrow`, `headline`, `byline`, `handle` (+ optional `image_brief`; note: when a hero image renders, the template's hero layout omits `byline`) |

**infographic/**

| Template | data fields |
|---|---|
| `resource_sheet` | `eyebrow`, `category`, `title`, `subtitle`, `cards[]`, `footer` `{save, follow, share}` |

`cards[]` entries dispatch on `kind`:
- `banner`: `title`, `body`
- `standard`: `kicker`, `title`, `body`, optional `callout`, optional `bullets[]`
- `compare`: `left_title`, `left_items[]`, `right_title`, `right_items[]` — items are `{title, body, tag?}`

Working examples of all three asset types live in `examples/`.
