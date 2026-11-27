import { db, parseJson } from "./db.ts";
import {
  KitSchema,
  type Critique,
  type Deck,
  type Dna,
  type Kit,
  type ProjectRequest,
  type Structure,
} from "./ai/schemas.ts";
import { brandDir, ensureDir, slugify } from "./storage.ts";
import type Anthropic from "@anthropic-ai/sdk";

export type Brand = {
  id: number;
  slug: string;
  name: string;
  dna: Dna | null;
  kit: Kit;
  interview: Anthropic.Beta.BetaMessageParam[];
  created_at: string;
  updated_at: string;
};

type BrandRow = Omit<Brand, "dna" | "kit" | "interview"> & {
  dna: string | null;
  kit: string | null;
  interview: string | null;
};

function toBrand(row: BrandRow): Brand {
  return {
    ...row,
    dna: parseJson<Dna>(row.dna),
    kit: KitSchema.parse(parseJson<Kit>(row.kit) ?? {}),
    interview: parseJson<Anthropic.Beta.BetaMessageParam[]>(row.interview) ?? [],
  };
}

export const brands = {
  list(): Brand[] {
    return (db.prepare("SELECT * FROM brands ORDER BY name").all() as BrandRow[]).map(toBrand);
  },
  get(id: number): Brand | null {
    const row = db.prepare("SELECT * FROM brands WHERE id = ?").get(id) as BrandRow | undefined;
    return row ? toBrand(row) : null;
  },
  create(name: string): Brand {
    let slug = slugify(name);
    let i = 2;
    while (db.prepare("SELECT 1 FROM brands WHERE slug = ?").get(slug)) slug = `${slugify(name)}-${i++}`;
    const result = db
      .prepare("INSERT INTO brands (slug, name, kit) VALUES (?, ?, ?)")
      .run(slug, name, JSON.stringify(KitSchema.parse({ cores: {}, fontes: {} })));
    ensureDir(brandDir(slug));
    return this.get(Number(result.lastInsertRowid))!;
  },
  update(id: number, fields: Partial<{ name: string; dna: Dna | null; kit: Kit; interview: unknown[] }>) {
    const sets: string[] = [];
    const values: (string | null)[] = [];
    if (fields.name !== undefined) (sets.push("name = ?"), values.push(fields.name));
    if (fields.dna !== undefined) (sets.push("dna = ?"), values.push(fields.dna ? JSON.stringify(fields.dna) : null));
    if (fields.kit !== undefined) (sets.push("kit = ?"), values.push(JSON.stringify(fields.kit)));
    if (fields.interview !== undefined) (sets.push("interview = ?"), values.push(JSON.stringify(fields.interview)));
    if (!sets.length) return this.get(id);
    db.prepare(`UPDATE brands SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
    return this.get(id);
  },
  remove(id: number) {
    db.prepare("DELETE FROM brands WHERE id = ?").run(id);
  },
};

export type ProjectStatus =
  | "rascunho"
  | "gerando_estrutura"
  | "estrutura_pronta"
  | "gerando_design"
  | "pronto"
  | "erro";

export type CritiqueRound = { rodada: number; critica: Critique; media: number; aprovado: boolean };

export type Project = {
  id: number;
  brand_id: number;
  title: string;
  format: string;
  status: ProjectStatus;
  step: string | null;
  request: ProjectRequest;
  structure: Structure | null;
  deck: Deck | null;
  critique: CritiqueRound[];
  error: string | null;
  created_at: string;
  updated_at: string;
};

type ProjectRow = Omit<Project, "request" | "structure" | "deck" | "critique"> & {
  request: string;
  structure: string | null;
  deck: string | null;
  critique: string | null;
};

function toProject(row: ProjectRow): Project {
  return {
    ...row,
    request: parseJson<ProjectRequest>(row.request)!,
    structure: parseJson<Structure>(row.structure),
    deck: parseJson<Deck>(row.deck),
    critique: parseJson<CritiqueRound[]>(row.critique) ?? [],
  };
}

export const projects = {
  list(brandId: number): Project[] {
    return (
      db.prepare("SELECT * FROM projects WHERE brand_id = ? ORDER BY updated_at DESC").all(brandId) as ProjectRow[]
    ).map(toProject);
  },
  get(id: number): Project | null {
    const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as ProjectRow | undefined;
    return row ? toProject(row) : null;
  },
  create(brandId: number, title: string, request: ProjectRequest): Project {
    const result = db
      .prepare("INSERT INTO projects (brand_id, title, request) VALUES (?, ?, ?)")
      .run(brandId, title, JSON.stringify(request));
    return this.get(Number(result.lastInsertRowid))!;
  },
  update(
    id: number,
    fields: Partial<{
      title: string;
      status: ProjectStatus;
      step: string | null;
      request: ProjectRequest;
      structure: Structure | null;
      deck: Deck | null;
      critique: CritiqueRound[];
      error: string | null;
    }>,
  ) {
    const sets: string[] = [];
    const values: (string | null)[] = [];
    for (const [key, value] of Object.entries(fields)) {
      sets.push(`${key} = ?`);
      if (value === null || value === undefined) values.push(null);
      else if (typeof value === "string") values.push(value);
      else values.push(JSON.stringify(value));
    }
    if (!sets.length) return this.get(id);
    db.prepare(`UPDATE projects SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`).run(...values, id);
    return this.get(id);
  },
  remove(id: number) {
    db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  },
};

// Projetos que estavam rodando quando o servidor caiu voltam para um estado seguro.
db.exec(`
  UPDATE projects SET status = 'erro', step = NULL,
    error = 'O servidor reiniciou durante a geração. Tente de novo.'
  WHERE status IN ('gerando_estrutura', 'gerando_design');
`);
