# AgenticOS — instruções para o Claude Code

Sistema de produção de conteúdo com IA (estratégia + estúdio de carrosséis). Plano e fases em `docs/ARQUITETURA.md`.

## Stack
- Servidor: Node 22 + TypeScript rodando direto com `tsx` (sem build), Fastify 5, SQLite nativo (`node:sqlite`).
- Painel: React 19 + Vite, CSS próprio em `web/src/styles.css` (tokens no `:root`).
- IA: `@anthropic-ai/sdk`, Messages API (beta) com streaming, saídas estruturadas (zod) e refusal fallback. Modelo padrão `claude-opus-5-5`.
- Renderização: `playwright-core` (versão fixa igual à imagem Docker) → PNG 1080 × 1350; `pdf-lib` para o PDF.

## Comandos
- `npm run typecheck` — checa servidor e painel.
- `npm run build` — gera `web/dist` (servido pelo Fastify).
- `npm run dev` — API (4340) + Vite (5173).

## Regras
- Textos de interface e prompts em português do Brasil.
- Código 100% próprio: não copiar código de MazyOS/MazyUI, ValarOS/ValarUI nem de sistemas de terceiros.
- Dados de marcas e projetos só em `DATA_DIR` (`marcas/<slug>/...`). Nada de dados de cliente no repositório.
- Slides referenciam arquivos com o prefixo `asset:` (resolvido em `studio/render.ts`).
- Etapas longas do Claude rodam como tarefa em segundo plano (`studio/pipeline.ts`); o painel consulta o status do projeto.
- Ao mudar a versão do `playwright-core`, mude também a imagem no `Dockerfile`.
