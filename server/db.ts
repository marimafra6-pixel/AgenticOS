import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { config } from "./config.ts";

export const db = new DatabaseSync(path.join(config.dataDir, "agenticos.db"));

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    dna TEXT,            -- JSON (DnaSchema)
    kit TEXT,            -- JSON (KitSchema)
    interview TEXT,      -- JSON: histórico da entrevista do DNA
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    format TEXT NOT NULL DEFAULT 'carrossel',
    status TEXT NOT NULL DEFAULT 'rascunho',
    -- rascunho | gerando_estrutura | estrutura_pronta | gerando_design | pronto | erro
    step TEXT,           -- descrição curta do que está acontecendo agora
    request TEXT NOT NULL,   -- JSON (pedido + opções)
    structure TEXT,          -- JSON (StructureSchema)
    deck TEXT,               -- JSON (DeckSchema)
    critique TEXT,           -- JSON (lista de rodadas)
    error TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS projects_brand ON projects(brand_id, updated_at DESC);
`);

export function getSetting(key: string): string | undefined {
  const row = db.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

export function setSetting(key: string, value: string) {
  db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  ).run(key, value);
}

export function parseJson<T>(value: unknown): T | null {
  if (typeof value !== "string" || !value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}
