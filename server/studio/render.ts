import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Browser } from "playwright-core";
import { PDFDocument } from "pdf-lib";
import { config } from "../config.ts";
import type { Deck, Kit } from "../ai/schemas.ts";
import { ensureDir, pad } from "../storage.ts";
import { googleFontsHref } from "./fonts.ts";

export const SLIDE_W = 1080;
export const SLIDE_H = 1350;

let browserPromise: Promise<Browser> | null = null;

function browser() {
  if (!browserPromise) {
    browserPromise = chromium
      .launch({
        executablePath: config.chromiumPath,
        args: ["--no-sandbox", "--font-render-hinting=none"],
      })
      .catch((error) => {
        browserPromise = null;
        throw error;
      });
  }
  return browserPromise;
}

export async function closeBrowser() {
  if (browserPromise) (await browserPromise).close().catch(() => {});
  browserPromise = null;
}

/**
 * Os slides referenciam arquivos com o prefixo "asset:" (ex.: asset:imagens/slide-02.png).
 * Na renderização viram file:// absolutos; na prévia do painel viram /arquivos/...
 */
export function resolveAssets(html: string, resolver: (rel: string) => string) {
  return html.replace(/asset:([A-Za-z0-9_\-./]+)/g, (_m, rel: string) => resolver(rel));
}

export function slideDocument(opts: { kit: Kit; css: string; html: string; numero: number }) {
  const { kit } = opts;
  const fontsHref = googleFontsHref([kit.fontes.titulo, kit.fontes.texto]);
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontsHref}">
<style>
:root {
  --cor-fundo: ${kit.cores.fundo};
  --cor-texto: ${kit.cores.texto};
  --cor-primaria: ${kit.cores.primaria};
  --cor-secundaria: ${kit.cores.secundaria};
  --cor-destaque: ${kit.cores.destaque};
  --fonte-titulo: "${kit.fontes.titulo}", Georgia, serif;
  --fonte-texto: "${kit.fontes.texto}", system-ui, sans-serif;
}
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #111; }
.slide {
  width: ${SLIDE_W}px; height: ${SLIDE_H}px; position: relative; overflow: hidden;
  background: var(--cor-fundo); color: var(--cor-texto);
  font-family: var(--fonte-texto);
  -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision;
}
.slide img { display: block; max-width: none; }
</style>
<style>
${opts.css}
</style>
</head>
<body>
<div class="slide" data-numero="${opts.numero}">
${opts.html}
</div>
</body>
</html>`;
}

/** Renderiza todos os slides em PNG. Devolve os caminhos absolutos dos PNGs. */
export async function renderDeck(opts: {
  projectAbs: string;
  brandAbs: string;
  kit: Kit;
  deck: Deck;
  round?: number;
}): Promise<string[]> {
  const renderDir = ensureDir(path.join(opts.projectAbs, "render"));
  const pngDir = ensureDir(path.join(opts.projectAbs, "png"));
  const toFile = (rel: string) => {
    const base = rel.startsWith("kit/") ? opts.brandAbs : opts.projectAbs;
    return pathToFileURL(path.join(base, rel)).href;
  };

  const b = await browser();
  const context = await b.newContext({
    viewport: { width: SLIDE_W, height: SLIDE_H },
    deviceScaleFactor: 1,
  });
  const outputs: string[] = [];
  try {
    const page = await context.newPage();
    for (const slide of [...opts.deck.slides].sort((a, b) => a.numero - b.numero)) {
      const htmlPath = path.join(renderDir, `slide-${pad(slide.numero)}.html`);
      const doc = slideDocument({
        kit: opts.kit,
        css: resolveAssets(opts.deck.css, toFile),
        html: resolveAssets(slide.html, toFile),
        numero: slide.numero,
      });
      fs.writeFileSync(htmlPath, doc);
      await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load", timeout: 30000 }).catch(() => {});
      await page
        .evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((img) =>
              img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }),
            ),
          );
        })
        .catch(() => {});
      const pngPath = path.join(pngDir, `slide-${pad(slide.numero)}.png`);
      await page.locator(".slide").screenshot({ path: pngPath, animations: "disabled" });
      outputs.push(pngPath);
    }
  } finally {
    await context.close();
  }

  // Guarda uma cópia da rodada para comparar depois.
  if (opts.round != null) {
    const roundDir = ensureDir(path.join(opts.projectAbs, "rodadas", `rodada-${opts.round}`));
    for (const png of outputs) fs.copyFileSync(png, path.join(roundDir, path.basename(png)));
  }
  return outputs;
}

/** Junta os PNGs num PDF (uma página por slide, 1080 × 1350). */
export async function buildPdf(pngPaths: string[], outPath: string) {
  const pdf = await PDFDocument.create();
  for (const png of pngPaths) {
    const image = await pdf.embedPng(fs.readFileSync(png));
    const page = pdf.addPage([SLIDE_W, SLIDE_H]);
    page.drawImage(image, { x: 0, y: 0, width: SLIDE_W, height: SLIDE_H });
  }
  fs.writeFileSync(outPath, await pdf.save());
  return outPath;
}
