# Brand Voice — Your Brand

This file is read by the create-asset skill when designing slides, and the
`## Visual direction` section is injected into every image-generation prompt.
Run `/brand-setup` to replace it with your brand — or edit it by hand,
keeping the section headings.

## Identity

One paragraph: who you are, who you serve, and the single thing you want a
reader to remember. (Placeholder: a B2B advisory brand that turns expertise
into clear, useful content.)

## Voice rules

- Plain language. Short sentences. No filler.
- Specific beats clever: numbers, examples, named failure modes.
- Confident but never condescending — write like a peer, not a guru.
- One idea per slide. If a slide needs two sentences of setup, cut it.

## Hook archetypes (cover slides)

- The costly mistake: "X is quietly costing you Y."
- The counterintuitive claim: "Everything you've heard about X is backwards."
- The numbered list: "N signs your X is broken."
- The hard question: "Could you answer this about your own X?"

## CTA library (final slides)

- Soft ask: "Save this for your next planning session."
- Conversation: "Disagree? Tell me where this breaks."
- Follow: "Follow for more field notes on X."

## Visual direction (prefix for every image-generation call)

Calm editorial illustration on a warm paper-white background. Flat shapes
with subtle dimension: soft shadows, rounded corners, restrained palette of
deep slate blue and terracotta on off-white. Recognizable subjects rendered
simply — no people's faces, no text, no logos, no watermarks. Composition
leaves generous negative space.

## Writing image briefs (how to prompt the image model)

- Describe the subject and composition, not the style — the visual direction
  above supplies the style.
- Name concrete objects ("a desk with a single open ledger"), not abstractions
  ("success").
- Always end with: no text, no logos, no watermarks.
