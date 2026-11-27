import fs from "node:fs";
import path from "node:path";
import { config } from "./config.ts";

export function brandDir(slug: string) {
  return path.join(config.dataDir, "marcas", slug);
}

export function projectDir(slug: string, projectId: number) {
  return path.join(brandDir(slug), "projetos", String(projectId));
}

export function ensureDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Caminho relativo ao DATA_DIR (é o que vai para o banco e para a URL /arquivos). */
export function relToData(abs: string) {
  return path.relative(config.dataDir, abs).split(path.sep).join("/");
}

export function absFromData(rel: string) {
  const abs = path.resolve(config.dataDir, rel);
  if (!abs.startsWith(config.dataDir + path.sep)) throw new Error("Caminho inválido.");
  return abs;
}

export function fileUrl(rel: string) {
  return `/arquivos/${rel}`;
}

export function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "marca"
  );
}

export const pad = (n: number) => String(n).padStart(2, "0");
