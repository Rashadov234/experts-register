/**
 * Turns the scans in data/scans/ into the page images the site serves from public/scans/.
 *
 * Source layout (one folder per decision, named after its id in decisions.json):
 *   data/scans/<decisionId>/<page>.jpg|.jpeg|.png|.webp   one Gazette page
 *   data/scans/<decisionId>/<firstPage>.pdf               several pages, numbered from <firstPage>
 * A page image overrides the same page in a PDF, so a single page of a PDF can be replaced.
 *
 * Output, always JPEG:
 *   public/scans/<decisionId>/<page>.jpg     the page
 *   public/scans/<decisionId>/<page>.t.jpg   a small thumbnail
 *
 * Only new or changed sources are processed (tracked in public/scans/.manifest.json),
 * and outputs whose source is gone are deleted.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const PAGE_WIDTH = 1300; // px, for pages rendered from PDFs
const THUMB_WIDTH = 120; // px
const JPEG_QUALITY = 80;
const IGNORED = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);

/**
 * Reads data/scans/ and works out which pages each decision has.
 * Returns { pagesByDecision: Map<id, Map<page, source>>, problems: string[] }.
 */
export function scanSources(scansDir, decisionIds) {
  const problems = [];
  const pagesByDecision = new Map();
  if (!existsSync(scansDir)) return { pagesByDecision, problems };

  for (const entry of readdirSync(scansDir, { withFileTypes: true })) {
    if (IGNORED.has(entry.name.toLowerCase())) continue;
    if (!entry.isDirectory()) {
      problems.push(`scans/${entry.name}: put scans in a folder named after the decision id`);
      continue;
    }
    const id = entry.name;
    if (!decisionIds.has(id)) {
      problems.push(`scans/${id}/: no decision with id ${id} in decisions.json`);
      continue;
    }
    const dir = join(scansDir, id);
    const images = new Map();
    const pdfs = [];
    for (const file of readdirSync(dir)) {
      if (IGNORED.has(file.toLowerCase())) continue;
      const match = /^(\d+)\.(jpe?g|png|webp|pdf)$/i.exec(file);
      if (!match) {
        problems.push(`scans/${id}/${file}: name it <page number>.jpg, .png, .webp or .pdf (e.g. 6654.jpg)`);
        continue;
      }
      const page = Number(match[1]);
      const path = join(dir, file);
      if (match[2].toLowerCase() === 'pdf') pdfs.push({ page, path, file });
      else if (images.has(page)) problems.push(`scans/${id}/: page ${page} has more than one image`);
      else images.set(page, { kind: 'image', path, file });
    }
    if (images.size || pdfs.length) pagesByDecision.set(id, { images, pdfs, dir: `scans/${id}` });
  }
  return { pagesByDecision, problems };
}

/** Counts the pages of each PDF and returns the final Map<page, source> for every decision. */
export async function resolvePages(pagesByDecision, problems) {
  const resolved = new Map();
  for (const [id, { images, pdfs, dir }] of pagesByDecision) {
    const pages = new Map();
    for (const pdf of pdfs) {
      let count;
      try {
        count = await pdfPageCount(pdf.path);
      } catch (error) {
        problems.push(`${dir}/${pdf.file}: could not read this PDF (${error.message})`);
        continue;
      }
      for (let i = 0; i < count; i++) {
        const page = pdf.page + i;
        if (pages.has(page)) {
          problems.push(`${dir}/: page ${page} is in both ${pages.get(page).file} and ${pdf.file}`);
          continue;
        }
        pages.set(page, { kind: 'pdf', path: pdf.path, file: pdf.file, index: i + 1 });
      }
    }
    for (const [page, image] of images) pages.set(page, image); // images win over PDF pages
    resolved.set(id, new Map([...pages].sort((a, b) => a[0] - b[0])));
  }
  return resolved;
}

/** Writes public/scans/ for the resolved pages, reusing what is already up to date. */
export async function writeScans(resolved, outDir) {
  const manifestPath = join(outDir, '.manifest.json');
  const oldManifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {};
  const manifest = {};
  const expected = new Set(['.manifest.json']);
  let made = 0;

  for (const [id, pages] of resolved) {
    mkdirSync(join(outDir, id), { recursive: true });
    for (const [page, source] of pages) {
      const full = `${id}/${page}.jpg`;
      const thumb = `${id}/${page}.t.jpg`;
      expected.add(full).add(thumb);

      const stat = statSync(source.path);
      const signature = `${source.path}#${source.index ?? 0}|${stat.size}|${stat.mtimeMs}`;
      manifest[full] = signature;
      const upToDate =
        oldManifest[full] === signature && existsSync(join(outDir, full)) && existsSync(join(outDir, thumb));
      if (upToDate) continue;

      const { fullJpeg, thumbJpeg } = await renderPage(source);
      writeFileSync(join(outDir, full), fullJpeg);
      writeFileSync(join(outDir, thumb), thumbJpeg);
      made++;
    }
  }

  // Delete outputs whose source was removed.
  let removed = 0;
  if (existsSync(outDir)) {
    for (const dir of readdirSync(outDir, { withFileTypes: true })) {
      if (!dir.isDirectory()) {
        if (!expected.has(dir.name)) rmSync(join(outDir, dir.name));
        continue;
      }
      for (const file of readdirSync(join(outDir, dir.name))) {
        if (!expected.has(`${dir.name}/${file}`)) {
          rmSync(join(outDir, dir.name, file));
          if (!file.endsWith('.t.jpg')) removed++;
        }
      }
      if (!readdirSync(join(outDir, dir.name)).length) rmSync(join(outDir, dir.name), { recursive: true });
    }
  }

  mkdirSync(outDir, { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest));
  return { made, removed };
}

// ---- image work (libraries are loaded only when needed) ----

let canvasLib;
const canvas = async () => (canvasLib ??= await import('@napi-rs/canvas'));

const pdfCache = new Map();
async function openPdf(path) {
  if (!pdfCache.has(path)) {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfCache.set(path, getDocument({ data: new Uint8Array(readFileSync(path)), verbosity: 0 }).promise);
  }
  return pdfCache.get(path);
}

async function pdfPageCount(path) {
  return (await openPdf(path)).numPages;
}

/** Makes a white canvas of the given size and lets `draw` paint onto it (white shows through transparent images). */
async function drawWhite(width, height, draw) {
  const { createCanvas } = await canvas();
  const c = createCanvas(Math.round(width), Math.round(height));
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  await draw(ctx, c);
  return c;
}

async function renderPage(source) {
  const { loadImage } = await canvas();
  let pageCanvas;
  let fullJpeg;

  if (source.kind === 'pdf') {
    const page = await (await openPdf(source.path)).getPage(source.index);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: PAGE_WIDTH / base.width });
    pageCanvas = await drawWhite(viewport.width, viewport.height, (ctx, c) =>
      page.render({ canvasContext: ctx, canvas: c, viewport }).promise,
    );
    fullJpeg = await pageCanvas.encode('jpeg', JPEG_QUALITY);
  } else {
    const bytes = readFileSync(source.path);
    const image = await loadImage(bytes);
    pageCanvas = await drawWhite(image.width, image.height, (ctx) => ctx.drawImage(image, 0, 0));
    // JPEGs are served as they are; other formats are converted.
    fullJpeg = /\.jpe?g$/i.test(source.path) ? bytes : await pageCanvas.encode('jpeg', JPEG_QUALITY);
  }

  const thumbHeight = (pageCanvas.height / pageCanvas.width) * THUMB_WIDTH;
  const thumb = await drawWhite(THUMB_WIDTH, thumbHeight, (ctx) =>
    ctx.drawImage(pageCanvas, 0, 0, THUMB_WIDTH, thumbHeight),
  );
  return { fullJpeg, thumbJpeg: await thumb.encode('jpeg', JPEG_QUALITY) };
}
