import fs from "node:fs";
import path from "node:path";
import type { FastifyInstance } from "fastify";
import { zipSync } from "fflate";
import { ProjectRequestSchema, StructureSchema } from "../ai/schemas.ts";
import { brands, projects, type Project } from "../repo.ts";
import { ensureDir, fileUrl, pad, projectDir, relToData } from "../storage.ts";
import { isRunning, startAdjust, startDesign, startRerender, startStructure } from "../studio/pipeline.ts";

const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg", ".webp"]);

function view(project: Project) {
  const brand = brands.get(project.brand_id)!;
  const dir = projectDir(brand.slug, project.id);
  const pngs = (project.deck?.slides ?? [])
    .map((s) => path.join(dir, "png", `slide-${pad(s.numero)}.png`))
    .filter((p) => fs.existsSync(p));
  const version = new Date(project.updated_at.replace(" ", "T") + "Z").getTime();
  const pdf = path.join(dir, "carrossel.pdf");
  return {
    ...project,
    rodando: isRunning(project.id),
    pngs: pngs.map((p) => `${fileUrl(relToData(p))}?v=${version}`),
    pdf: fs.existsSync(pdf) ? `${fileUrl(relToData(pdf))}?v=${version}` : null,
    referencias_urls: project.request.referencias.map((r) => fileUrl(r)),
  };
}

function getOr404(id: string) {
  const project = projects.get(Number(id));
  if (!project) throw Object.assign(new Error("Projeto não encontrado."), { statusCode: 404 });
  return project;
}

function assertIdle(project: Project) {
  if (isRunning(project.id)) {
    throw Object.assign(new Error("Aguarde: este projeto ainda está sendo gerado."), { statusCode: 409 });
  }
}

export function registerProjectRoutes(app: FastifyInstance) {
  app.get<{ Params: { id: string } }>("/api/marcas/:id/projetos", async (req) =>
    projects.list(Number(req.params.id)).map(view),
  );

  // Cria o projeto e já começa a escrever a estrutura.
  app.post<{ Params: { id: string }; Body: unknown }>("/api/marcas/:id/projetos", async (req, reply) => {
    const brand = brands.get(Number(req.params.id));
    if (!brand) return reply.code(404).send({ erro: "Marca não encontrada." });
    const parsed = ProjectRequestSchema.safeParse(req.body);
    if (!parsed.success) return reply.code(400).send({ erro: "Pedido inválido.", detalhes: parsed.error.issues });
    const project = projects.create(brand.id, "", parsed.data);
    startStructure(project.id);
    return view(projects.get(project.id)!);
  });

  app.get<{ Params: { id: string } }>("/api/projetos/:id", async (req) => view(getOr404(req.params.id)));

  app.delete<{ Params: { id: string } }>("/api/projetos/:id", async (req) => {
    const project = getOr404(req.params.id);
    assertIdle(project);
    const brand = brands.get(project.brand_id)!;
    fs.rmSync(projectDir(brand.slug, project.id), { recursive: true, force: true });
    projects.remove(project.id);
    return { ok: true };
  });

  // Atualiza opções do pedido (antes de gerar de novo).
  app.patch<{ Params: { id: string }; Body: { request?: unknown; title?: string; structure?: unknown } }>(
    "/api/projetos/:id",
    async (req, reply) => {
      const project = getOr404(req.params.id);
      assertIdle(project);
      const fields: Parameters<typeof projects.update>[1] = {};
      if (typeof req.body.title === "string") fields.title = req.body.title;
      if (req.body.request !== undefined) {
        const parsed = ProjectRequestSchema.safeParse({ ...project.request, ...(req.body.request as object) });
        if (!parsed.success) return reply.code(400).send({ erro: "Pedido inválido." });
        fields.request = parsed.data;
      }
      if (req.body.structure !== undefined) {
        const parsed = StructureSchema.safeParse(req.body.structure);
        if (!parsed.success) return reply.code(400).send({ erro: "Estrutura inválida." });
        fields.structure = parsed.data;
      }
      projects.update(project.id, fields);
      return view(projects.get(project.id)!);
    },
  );

  // Reescreve a estrutura (com ou sem instrução de ajuste).
  app.post<{ Params: { id: string }; Body: { ajuste?: string } }>("/api/projetos/:id/estrutura", async (req) => {
    const project = getOr404(req.params.id);
    assertIdle(project);
    startStructure(project.id, req.body?.ajuste?.trim() || undefined);
    return view(projects.get(project.id)!);
  });

  // Aprova a estrutura e gera o design completo (com autocrítica).
  app.post<{ Params: { id: string } }>("/api/projetos/:id/design", async (req, reply) => {
    const project = getOr404(req.params.id);
    assertIdle(project);
    if (!project.structure) return reply.code(400).send({ erro: "Gere a estrutura primeiro." });
    startDesign(project.id);
    return view(projects.get(project.id)!);
  });

  app.post<{ Params: { id: string }; Body: { instrucao?: string } }>(
    "/api/projetos/:id/ajuste",
    async (req, reply) => {
      const project = getOr404(req.params.id);
      assertIdle(project);
      const instrucao = req.body?.instrucao?.trim();
      if (!instrucao) return reply.code(400).send({ erro: "Descreva o ajuste." });
      startAdjust(project.id, instrucao);
      return view(projects.get(project.id)!);
    },
  );

  app.post<{ Params: { id: string } }>("/api/projetos/:id/renderizar", async (req) => {
    const project = getOr404(req.params.id);
    assertIdle(project);
    startRerender(project.id);
    return view(projects.get(project.id)!);
  });

  // Referências visuais (prints de carrosséis).
  app.post<{ Params: { id: string } }>("/api/marcas/:id/referencias", async (req, reply) => {
    const brand = brands.get(Number(req.params.id));
    if (!brand) return reply.code(404).send({ erro: "Marca não encontrada." });
    const dir = ensureDir(path.join(projectDir(brand.slug, 0), "..", "..", "referencias"));
    const saved: string[] = [];
    for await (const part of req.files()) {
      const ext = path.extname(part.filename).toLowerCase();
      if (!IMAGE_EXT.has(ext)) continue;
      const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
      const abs = path.join(dir, name);
      fs.writeFileSync(abs, await part.toBuffer());
      saved.push(relToData(abs));
    }
    if (!saved.length) return reply.code(400).send({ erro: "Envie imagens PNG, JPG ou WEBP." });
    return { referencias: saved.map((rel) => ({ caminho: rel, url: fileUrl(rel) })) };
  });

  // Download: todos os PNGs num .zip.
  app.get<{ Params: { id: string } }>("/api/projetos/:id/png.zip", async (req, reply) => {
    const project = getOr404(req.params.id);
    const brand = brands.get(project.brand_id)!;
    const dir = path.join(projectDir(brand.slug, project.id), "png");
    if (!fs.existsSync(dir)) return reply.code(404).send({ erro: "Ainda não há PNGs." });
    const files: Record<string, Uint8Array> = {};
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort()) {
      files[f] = fs.readFileSync(path.join(dir, f));
    }
    const legenda = project.structure
      ? `${project.structure.legenda}\n\n${project.structure.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}\n`
      : "";
    if (legenda) files["legenda.txt"] = new TextEncoder().encode(legenda);
    const zip = zipSync(files, { level: 0 });
    const name = `${brand.slug}-${project.id}.zip`;
    return reply
      .header("content-type", "application/zip")
      .header("content-disposition", `attachment; filename="${name}"`)
      .send(Buffer.from(zip));
  });
}
