# AgenticOS

Sistema próprio de produção de conteúdo com IA. Você ensina a marca uma vez; o sistema escreve com a voz da marca, cria o design do carrossel, avalia o resultado com uma régua de qualidade e entrega PNG, PDF e legenda prontos.

Uma instalação atende várias marcas (a sua e as dos clientes), cada uma com DNA, kit visual e projetos próprios.

![Estúdio](docs/telas/projeto.png)

## O que já funciona (v0.1)

| Área | O que faz |
|---|---|
| **Login** | Senha criada no primeiro acesso; sessão por cookie assinado. |
| **Marcas** | Várias marcas por instalação, com seletor no menu. |
| **DNA da marca** | Entrevista guiada (uma pergunta por vez), importação de documento, edição manual. |
| **Kit visual** | Cores, fontes (Google Fonts), @, logo, estilo visual e de imagem, com prévia. |
| **Estúdio** | Tema, objetivo, páginas, ghostwriter, referências (prints) e fidelidade baixa/média/alta. |
| **Estrutura em texto** | Copy de cada slide, ideia visual e legenda para aprovar ou editar antes do design. |
| **Design** | HTML/CSS 1080 × 1350 no kit da marca, renderizado em PNG pelo Chromium. |
| **Autocrítica** | Até 3 rodadas: nota de 0 a 10 em 6 critérios; o que ficar abaixo de 8 é corrigido. |
| **Entrega** | Prévia lado a lado e no formato do Instagram, ajuste por instrução, ZIP com PNGs e legenda, PDF. |
| **Ghostwriters** | Automático, Natural, Didático, Storyteller, Especialista, Viral. |

Próximas fases: imagens com Higgsfield, acervo e inspirações, Pauta e Radar, reaproveitamento, calendário e métricas, comercial. Plano completo em [docs/ARQUITETURA.md](docs/ARQUITETURA.md).

## Rodar localmente

Pré-requisitos: Node.js 22.5+ e Chromium do Playwright (`npx playwright-core install chromium` se ainda não tiver).

```bash
npm install
cp .env.example .env   # preencha ANTHROPIC_API_KEY
npm run build
npm start              # abre em http://localhost:4340
```

Desenvolvimento com recarga automática: `npm run dev` (painel em http://localhost:5173).

## Instalar numa VPS (Docker)

```bash
git clone <este repositório> agenticos && cd agenticos
cp .env.example .env   # preencha as chaves
docker compose up -d --build
```

Os dados (banco, marcas, projetos, PNGs) ficam em `./data`. Coloque um proxy com HTTPS (Caddy, Nginx ou Traefik) na frente da porta 4340.

## Estrutura

```
server/            API (Fastify), banco (SQLite), login
  ai/              cliente do Claude, schemas, prompts, ghostwriters
  studio/          pipeline do carrossel, renderização (Playwright), fontes
  routes/          rotas de marcas e projetos
web/               painel (React + Vite)
docs/              arquitetura e telas
data/              (não versionado) banco e arquivos gerados
```

## Configuração (.env)

| Variável | Para quê |
|---|---|
| `ANTHROPIC_API_KEY` | Chave da API do Claude. Sem ela o painel abre, mas não gera. |
| `ANTHROPIC_MODEL` | Modelo (padrão `claude-opus-5-5`). |
| `PORT`, `DATA_DIR` | Porta e pasta de dados. |
| `HIGGSFIELD_API_KEY`, `HIGGSFIELD_API_SECRET` | Imagens geradas (próxima fase). |
| `CHROMIUM_PATH` | Caminho do Chromium, se não estiver no padrão do Playwright. |
