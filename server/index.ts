import fs from "node:fs";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import { config } from "./config.ts";
import { registerAuth, sessionSecret } from "./auth.ts";
import { registerBrandRoutes } from "./routes/brands.ts";
import { registerProjectRoutes } from "./routes/projects.ts";
import { ClaudeError } from "./ai/client.ts";
import { GHOSTWRITERS } from "./ai/ghostwriters.ts";
import { FONT_CATALOG } from "./studio/fonts.ts";
import { closeBrowser } from "./studio/render.ts";

const app = Fastify({ logger: { level: process.env.LOG_LEVEL || "info" }, bodyLimit: 5 * 1024 * 1024 });

await app.register(cookie, { secret: sessionSecret() });
await app.register(multipart, { limits: { fileSize: 15 * 1024 * 1024, files: 12 } });

registerAuth(app);

app.setErrorHandler((error, _req, reply) => {
  const err = error as Error & { statusCode?: number };
  const status = err instanceof ClaudeError ? 502 : err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
  if (status >= 500) app.log.error(error);
  reply.code(status).send({ erro: err.message || "Erro inesperado." });
});

app.get("/api/sistema", async () => ({
  versao: "0.1.0",
  modelo: config.model,
  claude: config.hasClaudeKey,
  higgsfield: Boolean(config.higgsfield.key && config.higgsfield.secret),
  ghostwriters: GHOSTWRITERS,
  fontes: Object.entries(FONT_CATALOG).map(([nome, f]) => ({ nome, tipo: f.tipo })),
}));

registerBrandRoutes(app);
registerProjectRoutes(app);

// Arquivos gerados (protegidos por login, ver auth.ts).
await app.register(fastifyStatic, {
  root: config.dataDir,
  prefix: "/arquivos/",
  decorateReply: false,
  index: false,
});

// Painel (build do Vite).
if (fs.existsSync(config.webDist)) {
  await app.register(fastifyStatic, { root: config.webDist, prefix: "/", wildcard: false });
  app.setNotFoundHandler((req, reply) => {
    if (req.url.startsWith("/api/") || req.url.startsWith("/arquivos/")) {
      return reply.code(404).send({ erro: "Não encontrado." });
    }
    return reply.sendFile("index.html", config.webDist);
  });
}

const shutdown = async () => {
  await closeBrowser();
  await app.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

await app.listen({ port: config.port, host: config.host });
if (!config.hasClaudeKey) app.log.warn("ANTHROPIC_API_KEY não configurada: o painel abre, mas a geração fica desativada.");
