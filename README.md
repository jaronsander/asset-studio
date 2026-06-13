# Asset Studio

Generate on-brand social assets — LinkedIn-style **carousels**, **single-image
posts**, and **infographics** — from a JSON spec, with [Claude Code](https://claude.com/claude-code)
doing the writing and the branding for you.

| In production (Inform Growth) | Fresh clone (placeholder brand) |
|---|---|
| ![Inform Growth cover](examples/screenshots/showcase-cover.png) | ![Placeholder cover](examples/screenshots/placeholder-cover.png) |

Built and used in production by [Inform Growth](https://informgrowth.com).

## How it works

1. **`brand/`** holds everything brand-specific: colors, fonts, logo, voice.
2. **`templates/`** are brand-agnostic Handlebars layouts.
3. **`renderer/`** fills a template per slide, screenshots it with Playwright
   at exact pixel dimensions, and assembles a PDF for carousels.

Deterministic by design: same spec + same brand = same pixels. Optional
AI-generated hero imagery via Gemini if you set `GEMINI_API_KEY`.

## Quickstart

Click **Use this template** → clone your copy, then:

```sh
cd renderer && npm install && npx playwright install chromium && cd ..
node renderer/render.mjs examples/sample-spec.json output/hello
open output/hello/carousel.pdf   # macOS — use xdg-open on Linux
```

That renders the placeholder brand. Now make it yours:

### With Claude Code (recommended)

```sh
claude
> /brand-setup        # interview → writes your brand kit → test render
> /create-asset       # "make me a carousel about ..." → spec → render
```

### By hand

1. Edit `brand/styles.css` variable values (names are the contract — keep them).
2. Mirror the values in `brand/tokens.json` and set `brand.name`.
3. Replace `brand/logo.png` (square works best) and rewrite `brand/brand-voice.md`.
4. Write a spec (copy one from `examples/`) and render it.

## spec.json

```json
{
  "draft_slug": "my-post",
  "asset_type": "carousel",
  "dimensions": { "w": 1080, "h": 1350 },
  "slides": [
    { "n": 1, "template": "cover",
      "data": { "eyebrow": "Field Notes", "headline": "Your hook here.", "byline": "Your Brand" },
      "image_brief": null }
  ]
}
```

The full template catalog (all slide types and their data fields) is in
[`.claude/skills/create-asset/SKILL.md`](.claude/skills/create-asset/SKILL.md).
Working examples for all three asset types are in [`examples/`](examples/).

## Environment

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | No | AI hero images for slides with an `image_brief`. Falls back to solid color. |

## License

MIT
