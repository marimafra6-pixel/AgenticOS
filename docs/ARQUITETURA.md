# AgenticOS — Arquitetura

> Sistema próprio de produção de conteúdo com IA. Estratégia (o que postar e por quê)
> + produção (o post pronto, em PNG). Roda numa VPS, com painel no navegador,
> uma instalação por marca/empresa.

Versão 0.1 · rascunho para aprovação

---

## 1. Visão em uma frase

Você ensina a marca uma vez; o sistema pesquisa, sugere pautas, escreve com a voz
da marca, gera as imagens e entrega o carrossel pronto. Você revisa, aprova e publica.

## 2. As duas camadas

| Camada | Pergunta | Áreas |
|---|---|---|
| **Estratégia** | O que postar e por quê | Marca (DNA), Radar, Pauta, Calendário, Métricas, Comercial |
| **Produção** | Como o post fica pronto e bonito | Estúdio, Ghostwriters, Acervo, Mídias, Kits de marca |

A camada de estratégia recria em sistema o que o Claude Content ensina a montar à mão.
A camada de produção segue o modelo do estúdio de carrosséis do Agentic OS do Filipe,
**apenas estático** (PNG/PDF), sem animação.

## 3. Áreas do painel

Seletor de **marca** no topo (a sua, cliente A, cliente B…). Tudo abaixo pertence à marca ativa.

### 3.1 Marca (DNA)
- Entrevista guiada, uma pergunta por vez → gera o DNA.
- Conteúdo do DNA: quem é, oferta, persona, dores e desejos, posicionamento, diferencial,
  pilares de conteúdo, **voz** (palavras que usa / evita, ritmo, exemplos reais),
  regras do que nunca fazer.
- **Kit visual**: logo, paleta, fontes, estilo de imagem, exemplos de posts aprovados.
- Importa material pronto (documento de estratégia de marca, skills FEM, ValarOS).
- Versão para cliente: link de formulário que o cliente preenche sozinho.

### 3.2 Radar (pesquisa)
- Concorrentes e referências cadastrados por marca.
- Busca de tendências e assuntos quentes do nicho.
- Saída: lista de oportunidades com "por que agora" e ângulo sugerido para a marca.

### 3.3 Pauta
- Linha editorial (pilares × formatos × objetivo: atrair, nutrir, vender).
- Sugestão de posts do mês a partir de DNA + Radar + calendário comercial.
- Você aprova / descarta / pede outra. Pauta aprovada vai para o Estúdio.

### 3.4 Estúdio (o coração)
Fluxo de criação de um carrossel:

1. **Pedido**: tema (ou pauta aprovada) + referências opcionais (print/imagem/link).
2. **Opções**: ghostwriter, kit de marca, nº de páginas, usar Higgsfield,
   fidelidade à referência, só texto.
3. **Estrutura em texto** (etapa "Só texto"): copy de cada slide + ideia visual de cada
   slide + legenda. Você aprova ou ajusta. **Nenhum crédito de imagem é gasto antes disso.**
4. **Imagens**: geradas no Higgsfield a partir da ideia visual de cada slide.
5. **Montagem**: cada slide vira uma página HTML (1080×1350) com o kit da marca.
6. **Autocrítica**: o sistema avalia o resultado em uma régua (gancho, legibilidade no
   celular, hierarquia, aderência à marca, "cara de IA", coerência entre slides…) e refaz
   o que tiver nota < 8. Até 3 rodadas. Relatório salvo no projeto.
7. **Entrega**: prévia "como aparece no Instagram" e "lado a lado", **Baixar PNG**, **PDF**,
   legenda pronta.
8. **Ajustes por chat**: "troca o slide 3", "fonte maior na capa", etc.
9. **Salvar**: modelo, layout, adicionar ao acervo.

Também no Estúdio (texto): roteiro de Reels, sequência de Stories, post único.

### 3.5 Ghostwriters
Seis formas de construir o texto, sempre **com a voz da marca** por cima:
Automático · Natural · Didático · Storyteller · Especialista · Viral.
Cada um tem: quando usar, como constrói o texto, exemplo. Vale para geração, revisão e legenda.

### 3.6 Fidelidade à referência
| Nível | Regra |
|---|---|
| **Baixa** | Padrão da marca; da referência entram 2–3 empréstimos nomeados (uma grade, um recurso, a técnica da imagem). |
| **Média** | Estrutura da referência, pele da marca: grade, espaçamento, hierarquia, ritmo dos fundos e jeito das imagens vêm da referência; fontes, cores, textura e rodapé vêm do kit. |
| **Alta** | Mesma família visual: as dimensões de layout e a ficha da imagem (técnica, lente, luz, grão, cor, enquadramento) seguem a referência; conteúdo, palavras, cenas e rosto são da marca. Nunca replica artes, composição exata ou elementos autorais do designer de origem. |

Referências entram por **print/imagem** (caminho garantido) ou **link do Instagram**
(tentativa de leitura; pode falhar porque o Instagram bloqueia leitura automática).

### 3.7 Acervo
- **Inspirações**: carrosséis que você gostou (seus ou de outros). O sistema estuda o que
  eles têm em comum e usa isso como gosto padrão da marca.
- **Modelos**: carrosséis salvos para reaproveitar a estrutura.
- **Layouts**: layouts de slide salvos (capa, lista, comparação, citação, fechamento…).
- **Mídias**: imagens geradas, fotos da marca, logos.

### 3.8 Reaproveitar
Um conteúdo aprovado vira: carrossel, roteiro de Reels, Stories, legenda curta, e-mail.

### 3.9 Calendário e métricas
- Calendário editorial: ideia → produção → aprovado → publicado.
- Métricas: entrada manual/CSV no início; integração com Instagram depois.

### 3.10 Comercial
Calendário comercial, CTAs por fase, social selling, páginas de venda.
Integra com o fluxo Proposta que Fecha.

### 3.11 Assistente
Chat lateral que conhece a marca, o acervo e os projetos. Pode executar ações do sistema.

## 4. Arquitetura técnica

```
Navegador (painel)
      │  HTTPS + login
      ▼
Servidor AgenticOS (Node.js)  ──►  API REST própria (para o painel e para automações)
      │
      ├── Motor de IA: Claude (Agent SDK), com as skills do sistema
      ├── Imagens: Higgsfield API (provedor plugável)
      ├── Renderização: Playwright (HTML → PNG / PDF)
      ├── Banco: SQLite (marcas, projetos, pautas, calendário)
      └── Arquivos: /dados/marcas/<marca>/ (DNA, kit, acervo, projetos, PNGs)
```

Decisões:
- **Node.js**: mesma base dos seus outros sistemas; roda fácil em VPS.
- **Claude por chave de API** no servidor; cada cliente usa a própria chave.
- **Provedor de imagem plugável**: Higgsfield primeiro; dá para trocar ou somar outros.
- **Arquivos legíveis** (Markdown/JSON) para DNA e acervo: dá para editar à mão e versionar.
- **API própria + webhooks**: suas automações (n8n, etc.) podem pedir "gera a pauta da semana"
  ou "produz o post X" sem abrir o painel.
- **Instalação por Docker** na VPS do cliente: um comando sobe tudo.
- **Código 100% próprio**: nada copiado de MazyUI/ValarUI nem do sistema do Filipe,
  para você poder vender a implementação sem problema de licença.

## 5. Estrutura de pastas por marca

```
dados/marcas/<marca>/
  dna.md               voz, persona, posicionamento, pilares
  kit/                 logo, fontes, paleta.json, exemplos
  acervo/              inspirações, modelos, layouts
  midias/              imagens geradas e fotos
  projetos/<projeto>/  pedido, estrutura.md, slides/*.html, png/, critica.md, legenda.md
```

## 6. Ordem de construção

| Fase | Entrega | Resultado visível |
|---|---|---|
| **0. Fundação** | Servidor, login, painel, seletor de marca | Painel abrindo com a sua marca |
| **1. Marca** | Entrevista de DNA + kit visual + importação | DNA da sua marca no sistema |
| **2. Estúdio v1** | Pedido → estrutura em texto → slides HTML → PNG/PDF; ghostwriters; nº de páginas | **Primeiro carrossel pronto** |
| **3. Imagens** | Higgsfield + autocrítica | Carrossel com imagens geradas |
| **4. Referências e Acervo** | Prints/links, fidelidade, inspirações, modelos, layouts | Sistema copiando estilo e aprendendo seu gosto |
| **5. Pauta e Radar** | Linha editorial, sugestões do mês, pesquisa | Pauta do mês sugerida |
| **6. Reaproveitar** | Reels, Stories, multiformato | Um conteúdo vira vários |
| **7. Operação** | Calendário, métricas, comercial, assistente | Empresa rodando no sistema |
| **8. Produto** | Docker, instalador, guia de implementação para cliente | Pronto para vender |

## 7. Pré-requisitos

- Repositório `AgenticOS` no GitHub.
- Conta de **desenvolvedor** no Higgsfield (open.higgsfield.ai). A API é cobrada à parte
  do plano do app, por uso.
- Chave de API do Claude (console da Anthropic) para o servidor.
- VPS (para a fase 8; até lá testamos no ambiente de desenvolvimento).

## 8. Pontos em aberto

- Nome comercial: "Agentic OS" é o nome do sistema do Filipe; para vender, vale um nome próprio.
- Integração com ValarOS/ValarUI (seu sistema maior): via API do AgenticOS.
- Publicação automática no Instagram (Meta Graph API): fase posterior.
