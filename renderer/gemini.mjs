// Gemini image wrapper with a centralized, indexed hero-image library.
//
// All generated hero images live in a single directory shared across
// all carousels:  assets/hero-images/<hash>.png
//
// An index.json sits alongside, mapping every hash to its source brief
// + which carousel slugs have used it. Reuse is exact-hash match
// (same brief + same visual direction → same hash → no API call).
// No vision-based analysis of existing images.
//
// In stub mode (no GEMINI_API_KEY) cache hits still return; only
// new generations are skipped. Lets you re-render without spending.

import { createHash } from 'node:crypto';
import { writeFile, mkdir, readFile, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const AGENT_ROOT = resolve(__dirname, '..');
const ASSETS_DIR = join(AGENT_ROOT, 'assets', 'hero-images');
const INDEX_PATH = join(ASSETS_DIR, 'index.json');

// Default model: gemini-3.1-flash-image-preview (fast, lower cost).
// Other available image models on Gemini API: gemini-2.5-flash-image
// (previous generation, GA) and gemini-3-pro-image-preview
// (~2x cost, higher quality).
// Web heroes that need crisp geometry / clean figures should pass
// model = 'gemini-3-pro-image-preview' — it holds hard edges and
// figures far better than the flash model.
const DEFAULT_MODEL = 'gemini-3.1-flash-image-preview';
const endpointFor = (model) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

export function briefHash(brief, visualDirection, aspectRatio = '4:5', model = DEFAULT_MODEL) {
  return createHash('sha256')
    .update(`${model}\n---\n${visualDirection}\n---\n${aspectRatio}\n---\n${brief}`)
    .digest('hex')
    .slice(0, 16);
}

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

async function loadIndex() {
  try { return JSON.parse(await readFile(INDEX_PATH, 'utf8')); }
  catch { return {}; }
}

async function saveIndex(index) {
  await mkdir(ASSETS_DIR, { recursive: true });
  await writeFile(INDEX_PATH, JSON.stringify(index, null, 2) + '\n');
}

function recordUsage(entry, slug) {
  if (!slug) return entry;
  const used = new Set(entry.used_in || []);
  used.add(slug);
  entry.used_in = Array.from(used).sort();
  entry.last_used_at = new Date().toISOString();
  return entry;
}

/**
 * Returns the path to a hero image for the given brief, generating it
 * via the Gemini image API if not already in the library.
 *
 * @param {object} args
 * @param {string} args.brief             - the per-slide image brief
 * @param {string} args.visualDirection   - the brand visual direction (prefix)
 * @param {string} [args.usedInSlug]      - draft slug for index attribution
 * @returns {Promise<string|null>} absolute path, or null if generation
 *   was needed but no API key was available.
 */
export async function getOrGenerateHero({ brief, visualDirection, usedInSlug, aspectRatio = '4:5', model = DEFAULT_MODEL }) {
  const hash = briefHash(brief, visualDirection, aspectRatio, model);
  const outPath = join(ASSETS_DIR, `${hash}.png`);
  const index = await loadIndex();

  if (await exists(outPath)) {
    console.log(`[gemini] reuse: ${hash}`);
    // Backfill index if the file exists but isn't recorded (e.g. file
    // was placed there manually or by a previous version of the code).
    if (!index[hash]) {
      index[hash] = {
        brief,
        model,
        generated_at: null,
        backfilled_at: new Date().toISOString()
      };
    }
    recordUsage(index[hash], usedInSlug);
    await saveIndex(index);
    return outPath;
  }

  if (!process.env.GEMINI_API_KEY) {
    console.warn(`[gemini] GEMINI_API_KEY not set — skipping image gen for: "${brief.slice(0, 60)}..."`);
    return null;
  }

  await mkdir(ASSETS_DIR, { recursive: true });

  const prompt = `${visualDirection}\n\nSubject: ${brief}\n\nAspect ratio: ${aspectRatio}. No text, letters, numerals, logos, or signage anywhere in the image.`;

  const res = await fetch(`${endpointFor(model)}?key=${process.env.GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['IMAGE'],
        imageConfig: { aspectRatio }
      }
    })
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini ${res.status}: ${text.slice(0, 400)}`);
  }

  const data = await res.json();
  const imagePart = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
  if (!imagePart) {
    throw new Error(`Gemini returned no image. Response: ${JSON.stringify(data).slice(0, 400)}`);
  }

  const png = Buffer.from(imagePart.inlineData.data, 'base64');
  await writeFile(outPath, png);

  const now = new Date().toISOString();
  index[hash] = recordUsage({
    brief,
    model,
    generated_at: now,
    bytes: png.length
  }, usedInSlug);
  await saveIndex(index);

  console.log(`[gemini] generated: ${hash} (${png.length} bytes)`);
  return outPath;
}
