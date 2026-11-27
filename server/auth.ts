import "@fastify/cookie";
import crypto from "node:crypto";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { getSetting, setSetting } from "./db.ts";

const COOKIE = "agenticos_sessao";
const SESSION_DAYS = 30;

export function sessionSecret(): string {
  let secret = getSetting("session_secret");
  if (!secret) {
    secret = crypto.randomBytes(32).toString("hex");
    setSetting("session_secret", secret);
  }
  return secret;
}

function hashPassword(password: string, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return expected.length === candidate.length && crypto.timingSafeEqual(candidate, expected);
}

function isConfigured() {
  return Boolean(getSetting("admin_password"));
}

function isLogged(req: FastifyRequest) {
  const raw = req.cookies[COOKIE];
  if (!raw) return false;
  const unsigned = req.unsignCookie(raw);
  if (!unsigned.valid || !unsigned.value) return false;
  const expires = Number(unsigned.value);
  return Number.isFinite(expires) && expires > Date.now();
}

function startSession(reply: FastifyReply) {
  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  reply.setCookie(COOKIE, String(expires), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    signed: true,
    secure: "auto",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export function registerAuth(app: FastifyInstance) {
  app.get("/api/auth/estado", async (req) => ({
    configurado: isConfigured(),
    logado: isLogged(req),
  }));

  app.post<{ Body: { senha?: string } }>("/api/auth/configurar", async (req, reply) => {
    if (isConfigured()) return reply.code(409).send({ erro: "Senha já configurada." });
    const senha = req.body?.senha ?? "";
    if (senha.length < 8) return reply.code(400).send({ erro: "Use pelo menos 8 caracteres." });
    setSetting("admin_password", hashPassword(senha));
    startSession(reply);
    return { ok: true };
  });

  app.post<{ Body: { senha?: string } }>("/api/auth/entrar", async (req, reply) => {
    const stored = getSetting("admin_password");
    if (!stored || !verifyPassword(req.body?.senha ?? "", stored)) {
      return reply.code(401).send({ erro: "Senha incorreta." });
    }
    startSession(reply);
    return { ok: true };
  });

  app.post("/api/auth/sair", async (_req, reply) => {
    reply.clearCookie(COOKIE, { path: "/" });
    return { ok: true };
  });

  // Protege toda a API (menos as rotas de login) e os arquivos de dados.
  app.addHook("onRequest", async (req, reply) => {
    const url = req.url;
    const needsAuth =
      (url.startsWith("/api/") && !url.startsWith("/api/auth/")) || url.startsWith("/arquivos/");
    if (needsAuth && !isLogged(req)) {
      return reply.code(401).send({ erro: "Faça login." });
    }
  });
}
