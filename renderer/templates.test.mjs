import { test } from 'node:test';
import assert from 'node:assert/strict';
import Handlebars from 'handlebars';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = join(__dirname, '..', 'templates');

async function allTemplateFiles() {
  const out = [];
  for (const dir of ['carousel', 'single', 'infographic', join('infographic', 'cards')]) {
    for (const f of await readdir(join(TEMPLATES_DIR, dir))) {
      if (f.endsWith('.html')) out.push(join(TEMPLATES_DIR, dir, f));
    }
  }
  return out;
}

test('no hardcoded brand name in any shipped template', async () => {
  for (const file of await allTemplateFiles()) {
    const src = await readFile(file, 'utf8');
    assert.doesNotMatch(src, /inform/i, `${file} contains a hardcoded brand name`);
  }
});

test('every masthead template renders the wordmark from brand_name', async () => {
  const data = {
    brand_name: 'Acme Labs',
    n: 1, total: 5,
    brand_css: 'file:///fake.css',
    frame_css: 'file:///fake-frame.css',
    logo_url: 'file:///logo.png',
    eyebrow: 'Eyebrow', headline: 'Headline', byline: 'Byline', handle: '@acme',
    kicker: 'Kicker', h: 'Heading', body: 'Body', stat: '42%', stat_label: 'Label',
    cta_text: 'Text', cta_label: 'Label', icon: null,
    answers: [{ label: '01', text: 'Answer' }],
    category: 'Category', title: 'Title', subtitle: 'Subtitle', cards: [],
    footer: { save: 'Save', follow: 'Follow', share: 'Share' }
  };
  for (const file of await allTemplateFiles()) {
    if (file.includes(join('infographic', 'cards'))) continue; // card partials have no masthead
    const html = Handlebars.compile(await readFile(file, 'utf8'))(data);
    assert.match(html, /Acme Labs/, `${file} did not render brand_name`);
  }
});
