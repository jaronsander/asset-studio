#!/usr/bin/env node
// Deterministic carousel / single-image / infographic renderer.
//
//   node render.mjs <spec.json> <outDir>
//
// Given a spec.json (see ../sample-spec.json or ../sample-infographic-spec.json
// for shape), produces:
//   <outDir>/slides/NN-<template>.png   (all asset types)
//   <outDir>/carousel.pdf               (asset_type === "carousel")
//   <outDir>/image.png                  (asset_type === "single_image")
//   <outDir>/infographic.png            (asset_type === "infographic")
//   <outDir>/tmp/                       intermediate HTML files
//
// Templates live in ../templates/<dir>/<template>.html and are
// Handlebars-filled. Card partials for infographics auto-register from
// ../templates/infographic/cards/. Brand CSS loads via absolute
// file:// URL so it works regardless of CWD.

import { chromium } from 'playwright';
import Handlebars from 'handlebars';
import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { getOrGenerateHero } from './gemini.mjs';
import { composePDF } from './compose.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const AGENT_ROOT = resolve(__dirname, '..');
const TEMPLATES_DIR = join(AGENT_ROOT, 'templates');
const BRAND_DIR = join(AGENT_ROOT, 'brand');
const ICONS_DIR = join(BRAND_DIR, 'icons');
const BRAND_CSS_URL = pathToFileURL(join(BRAND_DIR, 'styles.css')).href;
const FRAME_CSS_URL = pathToFileURL(join(BRAND_DIR, 'asset-frame.css')).href;
const LOGO_URL = pathToFileURL(join(BRAND_DIR, 'logo.png')).href;
const TOKENS = JSON.parse(await readFile(join(BRAND_DIR, 'tokens.json'), 'utf8'));

// asset_type → templates/<dir>/
const TEMPLATE_DIRS = {
  carousel:     'carousel',
  single_image: 'single',
  infographic:  'infographic'
};

async function loadIconSvg(name) {
  if (!name) return null;
  if (!/^[a-z0-9-]+$/.test(name)) return null;
  try {
    return await readFile(join(ICONS_DIR, `${name}.svg`), 'utf8');
  } catch {
    return null;
  }
}

const pad = (n) => String(n).padStart(2, '0');

async function loadVisualDirection() {
  try {
    const md = await readFile(join(BRAND_DIR, 'brand-voice.md'), 'utf8');
    const lines = md.split('\n');
    const startIdx = lines.findIndex(l => /^#+\s+visual direction/i.test(l));
    if (startIdx === -1) return '';
    const rest = lines.slice(startIdx + 1);
    const endIdx = rest.findIndex(l => /^#+\s/.test(l));
    const section = (endIdx === -1 ? rest : rest.slice(0, endIdx)).join('\n').trim();
    return section.replace(/^>\s?/gm, '').trim();
  } catch {
    return '';
  }
}

async function registerInfographicPartials() {
  // Card partials live in templates/infographic/cards/<kind>.html and
  // are dispatched dynamically from the main template via
  // `{{> (lookup . 'kind')}}`. Partial name = filename without extension.
  const cardsDir = join(TEMPLATES_DIR, 'infographic', 'cards');
  try {
    const files = await readdir(cardsDir);
    for (const file of files) {
      if (!file.endsWith('.html')) continue;
      const name = file.replace(/\.html$/, '');
      const src = await readFile(join(cardsDir, file), 'utf8');
      Handlebars.registerPartial(name, src);
    }
  } catch {
    // dir may not exist yet — fine, infographic spec just won't render
  }
}

async function renderSlide({ page, spec, slide, outDir, visualDirection }) {
  // 1. Resolve hero image from centralized library (generate if missing)
  let heroPath = null;
  if (slide.image_brief) {
    heroPath = await getOrGenerateHero({
      brief: slide.image_brief,
      visualDirection,
      usedInSlug: spec.draft_slug,
      aspectRatio: slide.aspect_ratio ?? '4:5',
      model: slide.model ?? spec.model
    });
  }

  // 2. Resolve icon SVG if the slide names one (content-icon template)
  const iconSvg = await loadIconSvg(slide.data?.icon);

  // 3. Compile and fill template
  const templateDir = TEMPLATE_DIRS[spec.asset_type];
  if (!templateDir) throw new Error(`Unknown asset_type: ${spec.asset_type}`);
  const templateName = slide.template.startsWith(templateDir + '/')
    ? slide.template.slice(templateDir.length + 1)
    : slide.template;
  const templatePath = join(TEMPLATES_DIR, templateDir, `${templateName}.html`);
  const templateSrc = await readFile(templatePath, 'utf8');
  const tpl = Handlebars.compile(templateSrc, { noEscape: false });
  const html = tpl({
    ...slide.data,
    n: slide.n,
    total: spec.slides.length,
    hero_image: heroPath ? pathToFileURL(heroPath).href : null,
    icon_svg: iconSvg,
    brand_css: BRAND_CSS_URL,
    frame_css: FRAME_CSS_URL,
    logo_url: LOGO_URL,
    brand_name: TOKENS.brand?.name ?? '' // always from tokens.json; spec data cannot override
  });

  // 4. Render with Playwright. Write to a tmp file and navigate to it so
  // file:// stylesheets/images load without cross-origin grief (which
  // happens if you setContent on about:blank).
  const tmpHtmlPath = join(outDir, 'tmp', `${pad(slide.n)}-${slide.template}.html`);
  await mkdir(dirname(tmpHtmlPath), { recursive: true });
  await writeFile(tmpHtmlPath, html);

  await page.setViewportSize({ width: spec.dimensions.w, height: spec.dimensions.h });
  await page.goto(pathToFileURL(tmpHtmlPath).href, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts && document.fonts.ready);

  // Infographics auto-size to actual content height. dimensions.h is
  // ignored. Carousels and single_image are clipped to dimensions.h.
  let captureH = spec.dimensions.h;
  if (spec.asset_type === 'infographic') {
    captureH = await page.evaluate(() => {
      const el = document.querySelector('.frame');
      return el ? Math.ceil(el.getBoundingClientRect().height) : document.body.scrollHeight;
    });
    await page.setViewportSize({ width: spec.dimensions.w, height: captureH });
    // Let layout settle on the resized viewport
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  }

  const slidePath = join(outDir, 'slides', `${pad(slide.n)}-${slide.template}.png`);
  await mkdir(dirname(slidePath), { recursive: true });
  await page.screenshot({ path: slidePath, fullPage: false, clip: { x: 0, y: 0, width: spec.dimensions.w, height: captureH } });
  console.log(`[render] slide ${slide.n} (${slide.template}) -> ${slidePath} (${spec.dimensions.w}x${captureH})`);
  return { slidePath, heroPath };
}

async function main() {
  const [, , specPath, outDirArg] = process.argv;
  if (!specPath || !outDirArg) {
    console.error('Usage: node render.mjs <spec.json> <outDir>');
    process.exit(1);
  }

  const spec = JSON.parse(await readFile(specPath, 'utf8'));
  const outDir = resolve(outDirArg);
  await mkdir(outDir, { recursive: true });
  // Wipe slides/ and tmp/ so stale PNGs from prior runs don't bleed into the PDF.
  await rm(join(outDir, 'slides'), { recursive: true, force: true });
  await rm(join(outDir, 'tmp'),    { recursive: true, force: true });

  // Visual direction precedence: spec.visual_direction (inline literal) >
  // spec.visual_direction_file (path under the repo root, '#' lines stripped) >
  // the "## Visual direction" section of brand/brand-voice.md. The override
  // lets a single asset opt into a different look without changing the
  // global default.
  const visualDirection = spec.visual_direction
    ?? (spec.visual_direction_file
        ? (await readFile(join(AGENT_ROOT, spec.visual_direction_file), 'utf8'))
            .split('\n').filter(l => !l.trimStart().startsWith('#')).join('\n').trim()
        : await loadVisualDirection());
  await registerInfographicPartials();

  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const renderResults = [];
  try {
    for (const slide of spec.slides) {
      renderResults.push(await renderSlide({ page, spec, slide, outDir, visualDirection }));
    }
  } finally {
    await browser.close();
  }

  // Post-processing per asset type
  if (spec.asset_type === 'carousel') {
    await composePDF({
      slidesDir: join(outDir, 'slides'),
      outPath: join(outDir, 'carousel.pdf'),
      width: spec.dimensions.w,
      height: spec.dimensions.h
    });
  } else if (spec.asset_type === 'single_image' && spec.slides.length === 1) {
    const slide = spec.slides[0];
    const slidePath = join(outDir, 'slides', `${pad(slide.n)}-${slide.template}.png`);
    const dest = join(outDir, 'image.png');
    await writeFile(dest, await readFile(slidePath));
    console.log(`[render] single image -> ${dest}`);
  } else if (spec.asset_type === 'infographic' && spec.slides.length === 1) {
    const slide = spec.slides[0];
    const slidePath = join(outDir, 'slides', `${pad(slide.n)}-${slide.template}.png`);
    const dest = join(outDir, 'infographic.png');
    await writeFile(dest, await readFile(slidePath));
    console.log(`[render] infographic -> ${dest}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
