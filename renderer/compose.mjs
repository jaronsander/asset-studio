// Composes a directory of slide PNGs into one multi-page PDF.
// Page size matches the source PNG dimensions exactly (no scaling).

import { PDFDocument } from 'pdf-lib';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export async function composePDF({ slidesDir, outPath, width, height }) {
  const files = (await readdir(slidesDir))
    .filter(f => f.endsWith('.png'))
    .sort();

  if (files.length === 0) {
    throw new Error(`No PNG slides found in ${slidesDir}`);
  }

  const pdf = await PDFDocument.create();

  for (const file of files) {
    const bytes = await readFile(join(slidesDir, file));
    const png = await pdf.embedPng(bytes);
    const page = pdf.addPage([width, height]);
    page.drawImage(png, { x: 0, y: 0, width, height });
  }

  await writeFile(outPath, await pdf.save());
  console.log(`[compose] wrote ${outPath} (${files.length} pages)`);
  return outPath;
}
