import fs from "node:fs";
import path from "node:path";
import type Anthropic from "@anthropic-ai/sdk";
import { generateStructured, pngBlock, systemBlocks, type ImageBlock } from "../ai/client.ts";
import { getGhostwriter } from "../ai/ghostwriters.ts";
import {
  brandContext,
  CRITIQUE_SYSTEM,
  DESIGN_SYSTEM,
  designRequest,
  REVISE_SYSTEM,
  STRUCTURE_SYSTEM,
  structureRequest,
} from "../ai/prompts.ts";
import {
  CRITERIOS,
  CritiqueSchema,
  DeckSchema,
  ReviseSchema,
  StructureSchema,
  type Deck,
} from "../ai/schemas.ts";
import { brands, projects, type Brand, type CritiqueRound, type Project } from "../repo.ts";
import { absFromData, brandDir, ensureDir, projectDir } from "../storage.ts";
import { buildPdf, renderDeck } from "./render.ts";

export const MAX_CRITIQUE_ROUNDS = 3;
export const APPROVAL_SCORE = 8;

const running = new Set<number>();

export function isRunning(projectId: number) {
  return running.has(projectId);
}

function run(projectId: number, job: () => Promise<void>) {
  if (running.has(projectId)) throw new Error("Este projeto já está sendo gerado.");
  running.add(projectId);
  job()
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[projeto ${projectId}]`, error);
      projects.update(projectId, { status: "erro", step: null, error: message });
    })
    .finally(() => running.delete(projectId));
}

function load(projectId: number): { project: Project; brand: Brand } {
  const project = projects.get(projectId);
  if (!project) throw new Error("Projeto não encontrado.");
  const brand = brands.get(project.brand_id);
  if (!brand) throw new Error("Marca não encontrada.");
  return { project, brand };
}

function step(projectId: number, text: string) {
  projects.update(projectId, { step: text });
}

function imageFromFile(abs: string): ImageBlock {
  const ext = path.extname(abs).toLowerCase();
  const media = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".webp" ? "image/webp" : "image/png";
  return pngBlock(fs.readFileSync(abs), media);
}

function brandSystem(stepSystem: string, brand: Brand) {
  return systemBlocks([stepSystem, brandContext(brand.name, brand.dna, brand.kit)]);
}

// ---------------------------------------------------------------------------
// 1. Estrutura (copy + ideia visual + legenda). Nenhum crédito de imagem é gasto.
// ---------------------------------------------------------------------------

export function startStructure(projectId: number, ajuste?: string) {
  projects.update(projectId, { status: "gerando_estrutura", step: "Escrevendo a estrutura", error: null });
  run(projectId, async () => {
    const { project, brand } = load(projectId);
    const req = project.request;
    const structure = await generateStructured({
      schema: StructureSchema,
      system: brandSystem(STRUCTURE_SYSTEM, brand),
      effort: "high",
      maxTokens: 32000,
      messages: [
        {
          role: "user",
          content: structureRequest({
            tema: req.tema,
            objetivo: req.objetivo,
            paginas: req.paginas,
            ghostwriter: getGhostwriter(req.ghostwriter),
            usarImagens: req.usar_imagens,
            observacoes: req.observacoes,
            ajuste,
            estruturaAnterior: ajuste && project.structure ? JSON.stringify(project.structure, null, 2) : undefined,
          }),
        },
      ],
    });
    structure.slides.sort((a, b) => a.numero - b.numero);
    projects.update(projectId, {
      title: project.title || structure.titulo_interno,
      structure,
      status: "estrutura_pronta",
      step: null,
    });
  });
}

// ---------------------------------------------------------------------------
// 2. Design: HTML → PNG → autocrítica → revisão (até 3 rodadas) → PDF
// ---------------------------------------------------------------------------

function referenceBlocks(project: Project): ImageBlock[] {
  return project.request.referencias
    .map((rel) => {
      try {
        return imageFromFile(absFromData(rel));
      } catch {
        return null;
      }
    })
    .filter((b): b is ImageBlock => b !== null);
}

async function critique(brand: Brand, project: Project, pngs: string[]) {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  pngs.forEach((png, i) => {
    content.push({ type: "text", text: `Slide ${i + 1}` });
    content.push(imageFromFile(png));
  });
  content.push({
    type: "text",
    text: `Estrutura aprovada (o texto deve estar exatamente assim):\n${JSON.stringify(project.structure?.slides ?? [], null, 2)}\n\nAvalie o carrossel.`,
  });
  return generateStructured({
    schema: CritiqueSchema,
    system: brandSystem(CRITIQUE_SYSTEM, brand),
    effort: "high",
    maxTokens: 16000,
    messages: [{ role: "user", content }],
  });
}

function approved(c: CritiqueRound["critica"]) {
  const notas = CRITERIOS.map((k) => c.notas[k]);
  return notas.every((n) => n >= APPROVAL_SCORE) && c.slides.every((s) => s.nota >= APPROVAL_SCORE);
}

function average(c: CritiqueRound["critica"]) {
  const notas = CRITERIOS.map((k) => c.notas[k]);
  return Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 10) / 10;
}

function mergeDeck(base: Deck, revised: { css: string; slides: Deck["slides"] }): Deck {
  const byNumber = new Map(base.slides.map((s) => [s.numero, s]));
  for (const s of revised.slides) byNumber.set(s.numero, s);
  return { css: revised.css || base.css, slides: [...byNumber.values()].sort((a, b) => a.numero - b.numero) };
}

async function revise(brand: Brand, project: Project, deck: Deck, instructions: string, pngs: string[]) {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  pngs.forEach((png, i) => {
    content.push({ type: "text", text: `Render atual do slide ${i + 1}` });
    content.push(imageFromFile(png));
  });
  content.push({
    type: "text",
    text: [
      `<estrutura_aprovada>\n${JSON.stringify(project.structure, null, 2)}\n</estrutura_aprovada>`,
      `<deck_atual>\n${JSON.stringify(deck, null, 2)}\n</deck_atual>`,
      `<correcoes>\n${instructions}\n</correcoes>`,
      `Aplique as correções e devolva o CSS completo e todos os slides.`,
    ].join("\n"),
  });
  const revised = await generateStructured({
    schema: ReviseSchema,
    system: brandSystem(REVISE_SYSTEM, brand),
    effort: "high",
    messages: [{ role: "user", content }],
  });
  return mergeDeck(deck, revised);
}

async function finish(projectId: number, brand: Brand, pngs: string[]) {
  const dir = projectDir(brand.slug, projectId);
  await buildPdf(pngs, path.join(dir, "carrossel.pdf"));
}

export function startDesign(projectId: number) {
  projects.update(projectId, { status: "gerando_design", step: "Criando o design", error: null, critique: [] });
  run(projectId, async () => {
    const { project, brand } = load(projectId);
    if (!project.structure) throw new Error("Aprove a estrutura antes de gerar o design.");
    const projectAbs = ensureDir(projectDir(brand.slug, projectId));
    const brandAbs = brandDir(brand.slug);

    // Fase 3: imagens geradas (Higgsfield) entram aqui. Por enquanto, design sem fotos.
    const imagens: Record<number, string> = {};
    if (brand.kit.logo) imagens[0] = "asset:kit/" + path.basename(brand.kit.logo);

    const refs = referenceBlocks(project);
    const content: Anthropic.Beta.BetaContentBlockParam[] = [...refs];
    content.push({
      type: "text",
      text: designRequest({
        structureJson: JSON.stringify(project.structure, null, 2),
        imagens,
        fidelidade: project.request.fidelidade,
        temReferencias: refs.length > 0,
      }).replace("slide 0:", "logo da marca (use pequeno, se combinar):"),
    });

    let deck = await generateStructured({
      schema: DeckSchema,
      system: brandSystem(DESIGN_SYSTEM, brand),
      effort: "high",
      messages: [{ role: "user", content }],
    });
    projects.update(projectId, { deck });

    const rounds: CritiqueRound[] = [];
    let pngs: string[] = [];
    for (let round = 1; round <= MAX_CRITIQUE_ROUNDS; round++) {
      step(projectId, `Renderizando (rodada ${round})`);
      pngs = await renderDeck({ projectAbs, brandAbs, kit: brand.kit, deck, round });

      step(projectId, `Avaliando o resultado (rodada ${round})`);
      const fresh = projects.get(projectId)!;
      const c = await critique(brand, fresh, pngs);
      const ok = approved(c);
      rounds.push({ rodada: round, critica: c, media: average(c), aprovado: ok });
      projects.update(projectId, { critique: rounds });
      if (ok || round === MAX_CRITIQUE_ROUNDS) break;

      step(projectId, `Corrigindo o que ficou abaixo de ${APPROVAL_SCORE} (rodada ${round})`);
      const instructions = c.slides
        .filter((s) => s.nota < APPROVAL_SCORE || s.problemas.length)
        .map((s) => `Slide ${s.numero} (nota ${s.nota}): ${s.problemas.join("; ")}\nCorreção: ${s.correcao}`)
        .join("\n\n");
      deck = await revise(brand, fresh, deck, `${c.resumo}\n\n${instructions}`, pngs);
      projects.update(projectId, { deck });
    }

    step(projectId, "Gerando o PDF");
    await finish(projectId, brand, pngs);
    projects.update(projectId, { status: "pronto", step: null });
  });
}

// ---------------------------------------------------------------------------
// 3. Ajuste manual por instrução ("troca a fonte da capa", "slide 3 mais limpo")
// ---------------------------------------------------------------------------

export function startAdjust(projectId: number, instrucao: string) {
  projects.update(projectId, { status: "gerando_design", step: "Aplicando o ajuste", error: null });
  run(projectId, async () => {
    const { project, brand } = load(projectId);
    if (!project.deck) throw new Error("Ainda não há design para ajustar.");
    const projectAbs = ensureDir(projectDir(brand.slug, projectId));
    const brandAbs = brandDir(brand.slug);
    const currentPngs = project.deck.slides.map((s) =>
      path.join(projectAbs, "png", `slide-${String(s.numero).padStart(2, "0")}.png`),
    ).filter((p) => fs.existsSync(p));

    const deck = await revise(brand, project, project.deck, instrucao, currentPngs);
    projects.update(projectId, { deck });
    step(projectId, "Renderizando");
    const pngs = await renderDeck({ projectAbs, brandAbs, kit: brand.kit, deck });
    step(projectId, "Gerando o PDF");
    await finish(projectId, brand, pngs);
    projects.update(projectId, { status: "pronto", step: null });
  });
}

/** Só renderiza de novo (ex.: depois de mudar o kit da marca). */
export function startRerender(projectId: number) {
  projects.update(projectId, { status: "gerando_design", step: "Renderizando", error: null });
  run(projectId, async () => {
    const { project, brand } = load(projectId);
    if (!project.deck) throw new Error("Ainda não há design para renderizar.");
    const projectAbs = ensureDir(projectDir(brand.slug, projectId));
    const pngs = await renderDeck({ projectAbs, brandAbs: brandDir(brand.slug), kit: brand.kit, deck: project.deck });
    await finish(projectId, brand, pngs);
    projects.update(projectId, { status: "pronto", step: null });
  });
}
