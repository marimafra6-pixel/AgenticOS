import fs from "node:fs";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import type Anthropic from "@anthropic-ai/sdk";
import { generateStructured, generateText, systemBlocks } from "../ai/client.ts";
import { DNA_EXTRACT_SYSTEM, DNA_INTERVIEW_SYSTEM } from "../ai/prompts.ts";
import { DnaSchema, KitSchema } from "../ai/schemas.ts";
import { brands } from "../repo.ts";
import { brandDir, ensureDir, fileUrl, relToData } from "../storage.ts";

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);

function publicBrand(id: number) {
  const brand = brands.get(id);
  if (!brand) return null;
  return { ...brand, logo_url: brand.kit.logo ? fileUrl(brand.kit.logo) : null };
}

function interviewText(history: Anthropic.Beta.BetaMessageParam[]) {
  return history
    .map((m) => `${m.role === "user" ? "MARCA" : "ENTREVISTADORA"}: ${typeof m.content === "string" ? m.content : ""}`)
    .join("\n\n");
}

export function registerBrandRoutes(app: FastifyInstance) {
  app.get("/api/marcas", async () => brands.list().map((b) => publicBrand(b.id)));

  app.post<{ Body: { nome?: string } }>("/api/marcas", async (req, reply) => {
    const nome = (req.body?.nome ?? "").trim();
    if (nome.length < 2) return reply.code(400).send({ erro: "Dê um nome para a marca." });
    return publicBrand(brands.create(nome).id);
  });

  app.get<{ Params: { id: string } }>("/api/marcas/:id", async (req, reply) => {
    const brand = publicBrand(Number(req.params.id));
    return brand ?? reply.code(404).send({ erro: "Marca não encontrada." });
  });

  app.patch<{ Params: { id: string }; Body: { nome?: string; dna?: unknown; kit?: unknown } }>(
    "/api/marcas/:id",
    async (req, reply) => {
      const id = Number(req.params.id);
      const brand = brands.get(id);
      if (!brand) return reply.code(404).send({ erro: "Marca não encontrada." });
      const fields: Parameters<typeof brands.update>[1] = {};
      if (typeof req.body.nome === "string" && req.body.nome.trim()) fields.name = req.body.nome.trim();
      if (req.body.dna !== undefined) {
        const parsed = DnaSchema.safeParse(req.body.dna);
        if (!parsed.success) return reply.code(400).send({ erro: "DNA inválido.", detalhes: parsed.error.issues });
        fields.dna = parsed.data;
      }
      if (req.body.kit !== undefined) {
        const parsed = KitSchema.safeParse({ ...brand.kit, ...(req.body.kit as object) });
        if (!parsed.success) return reply.code(400).send({ erro: "Kit inválido.", detalhes: parsed.error.issues });
        fields.kit = parsed.data;
      }
      brands.update(id, fields);
      return publicBrand(id);
    },
  );

  app.delete<{ Params: { id: string } }>("/api/marcas/:id", async (req) => {
    brands.remove(Number(req.params.id));
    return { ok: true };
  });

  // ---------- Logo ----------
  app.post<{ Params: { id: string } }>("/api/marcas/:id/logo", async (req, reply) => {
    const brand = brands.get(Number(req.params.id));
    if (!brand) return reply.code(404).send({ erro: "Marca não encontrada." });
    const file = await req.file();
    if (!file) return reply.code(400).send({ erro: "Envie um arquivo." });
    const ext = path.extname(file.filename).toLowerCase();
    if (!IMAGE_EXT.has(ext)) return reply.code(400).send({ erro: "Use PNG, JPG, WEBP ou SVG." });
    const dir = ensureDir(path.join(brandDir(brand.slug), "kit"));
    for (const old of fs.readdirSync(dir).filter((f) => f.startsWith("logo."))) fs.rmSync(path.join(dir, old));
    const abs = path.join(dir, `logo${ext}`);
    fs.writeFileSync(abs, await file.toBuffer());
    brands.update(brand.id, { kit: { ...brand.kit, logo: relToData(abs) } });
    return publicBrand(brand.id);
  });

  // ---------- DNA: entrevista ----------
  app.post<{ Params: { id: string }; Body: { mensagem?: string; reiniciar?: boolean } }>(
    "/api/marcas/:id/dna/entrevista",
    async (req, reply) => {
      const brand = brands.get(Number(req.params.id));
      if (!brand) return reply.code(404).send({ erro: "Marca não encontrada." });
      let history = req.body?.reiniciar ? [] : brand.interview;
      const mensagem = (req.body?.mensagem ?? "").trim();
      if (!history.length && !mensagem) {
        history = [{ role: "user", content: `Quero montar o DNA da marca "${brand.name}". Pode começar.` }];
      } else if (mensagem) {
        history = [...history, { role: "user", content: mensagem }];
      } else {
        return { historico: history };
      }
      const resposta = await generateText({
        system: systemBlocks([DNA_INTERVIEW_SYSTEM]),
        messages: history,
        effort: "medium",
        maxTokens: 4000,
      });
      history = [...history, { role: "assistant", content: resposta }];
      brands.update(brand.id, { interview: history });
      return { historico: history };
    },
  );

  app.post<{ Params: { id: string }; Body: { texto?: string } }>(
    "/api/marcas/:id/dna/consolidar",
    async (req, reply) => {
      const brand = brands.get(Number(req.params.id));
      if (!brand) return reply.code(404).send({ erro: "Marca não encontrada." });
      const material = (req.body?.texto ?? "").trim() || interviewText(brand.interview);
      if (material.length < 80) {
        return reply.code(400).send({ erro: "Responda mais perguntas ou cole um texto maior sobre a marca." });
      }
      const dna = await generateStructured({
        schema: DnaSchema,
        system: systemBlocks([DNA_EXTRACT_SYSTEM]),
        effort: "high",
        maxTokens: 16000,
        messages: [
          {
            role: "user",
            content: `Marca: ${brand.name}\n${brand.dna ? `\n<dna_atual>\n${JSON.stringify(brand.dna, null, 2)}\n</dna_atual>\nAtualize o DNA atual com o material novo, sem perder o que continua válido.\n` : ""}\n<material>\n${material}\n</material>`,
          },
        ],
      });
      brands.update(brand.id, { dna });
      return publicBrand(brand.id);
    },
  );
}
