// Modo demonstração: responde às chamadas da API com dados de exemplo, em memória.
// Usado só no build `--mode demo` (link de demonstração). Nada aqui chama o Claude.
import s1 from "./assets/slide-01.jpg?inline";
import s2 from "./assets/slide-02.jpg?inline";
import s3 from "./assets/slide-03.jpg?inline";
import s4 from "./assets/slide-04.jpg?inline";
import type { Brand, Project, Sistema } from "../api";

const SEM_CLAUDE = "Na demonstração esta ação fica desligada: ela usa o Claude, que só roda na instalação real.";

const sistema: Sistema = {
  versao: "0.1.0 (demonstração)",
  modelo: "claude-opus-5-5",
  claude: false,
  higgsfield: false,
  ghostwriters: [
    { id: "automatico", nome: "Automático", efeito: "A voz acompanha o assunto.", quando_usar: "Quando você sabe o que quer dizer, mas ainda não escolheu o jeito.", como_constroi: "Lê a intenção, escolhe a abordagem mais forte e mantém essa voz até a legenda." },
    { id: "natural", nome: "Natural", efeito: "Uma conversa que dá vontade de continuar.", quando_usar: "Bastidores, opinião, rotina, conexão com quem já segue.", como_constroi: "Fala com uma pessoa, não com uma plateia. Frases curtas, observações concretas." },
    { id: "didatico", nome: "Didático", efeito: "Entender primeiro. Aplicar depois.", quando_usar: "Ensinar um método, um passo a passo, um conceito que confunde.", como_constroi: "Problema claro, explicação em partes, um exemplo, e o que fazer agora." },
    { id: "storyteller", nome: "Storyteller", efeito: "Um acontecimento leva à ideia.", quando_usar: "Casos de cliente, viradas, histórias da marca, antes e depois.", como_constroi: "Cena, tensão, virada, lição. A ideia aparece como consequência da história." },
    { id: "especialista", nome: "Especialista", efeito: "Precisão que sustenta a confiança.", quando_usar: "Autoridade, temas técnicos, desfazer mitos, posts para quem decide comprar.", como_constroi: "Afirmação firme, argumento, evidência ou critério, consequência prática." },
    { id: "viral", nome: "Viral", efeito: "Uma ideia fácil de lembrar e compartilhar.", quando_usar: "Alcance, salvamentos e compartilhamentos; listas, contrastes, frases-síntese.", como_constroi: "Gancho de contraste ou curiosidade, ritmo rápido, frase-síntese que vale um print." },
  ],
  fontes: ["Fraunces", "Instrument Serif", "Playfair Display", "DM Serif Display", "Cormorant Garamond", "Newsreader", "Inter", "DM Sans", "Manrope", "Space Grotesk", "Archivo", "Bricolage Grotesque", "Syne", "JetBrains Mono"].map(
    (nome) => ({ nome, tipo: "" }),
  ),
};

let nextBrandId = 2;
const brands: Brand[] = [
  {
    id: 1,
    slug: "estudio-exemplo",
    name: "Estúdio Exemplo",
    logo_url: null,
    updated_at: "2026-11-27 18:30:00",
    interview: [],
    kit: {
      handle: "@estudioexemplo",
      cores: { fundo: "#F4EFE6", texto: "#1A1714", primaria: "#B5472E", secundaria: "#2F3B2F", destaque: "#E9C46A" },
      fontes: { titulo: "Fraunces", texto: "Inter" },
      estilo_visual: "Editorial, muito respiro, serifa grande, nada de ícones.",
      estilo_imagem: "Fotografia documental, luz natural, tons terrosos.",
      logo: "",
    },
    dna: {
      nome_marca: "Estúdio Exemplo",
      resumo: "Estúdio de estratégia de conteúdo para marcas de serviço.",
      oferta: "Implementação de sistema de conteúdo com IA.",
      publico: {
        quem: "Prestadoras de serviço criativo com agenda cheia",
        dores: ["Sem tempo para postar", "Conteúdo genérico"],
        desejos: ["Constância", "Vender pelo Instagram"],
        objecoes: ["IA deixa tudo com cara de robô"],
      },
      posicionamento: "Conteúdo com IA que não parece IA.",
      diferencial: "Sistema próprio treinado na voz de cada marca.",
      pilares: [
        { nome: "Bastidores", descricao: "Como o trabalho acontece" },
        { nome: "Método", descricao: "Passo a passo aplicável" },
        { nome: "Opinião", descricao: "Mitos do mercado" },
      ],
      voz: {
        personalidade: ["direta", "calorosa", "precisa"],
        tom: "Conversa de mentora experiente",
        palavras_usa: ["sistema", "constância"],
        palavras_evita: ["jornada", "desbloquear"],
        ritmo: "Frases curtas",
        exemplos_frases: ["Constância é processo, não força de vontade."],
      },
      nunca_fazer: ["Prometer resultado rápido", "Usar emojis decorativos"],
      cta_padrao: "Me chama no direct",
      observacoes: "",
    },
  },
];

const projects: Project[] = [
  {
    id: 1,
    brand_id: 1,
    title: "Ideias sem sistema (exemplo)",
    status: "pronto",
    step: null,
    error: null,
    rodando: false,
    pngs: [s1, s2, s3, s4],
    pdf: null,
    referencias_urls: [],
    created_at: "2026-11-27 18:30:00",
    updated_at: "2026-11-27 18:37:00",
    request: {
      tema: "Por que falta sistema, não ideia",
      objetivo: "Levar ao direct",
      paginas: 4,
      ghostwriter: "didatico",
      usar_imagens: false,
      fidelidade: "media",
      referencias: [],
      observacoes: "",
    },
    structure: {
      titulo_interno: "Ideias sem sistema",
      estrategia: "Contraste na capa: o problema não é falta de ideia. Didático, fecha levando ao direct.",
      slides: [
        { numero: 1, papel: "capa", titulo: "Seu conteúdo não precisa de mais ideias.", texto: "Precisa de um sistema que transforme o que você já sabe em post toda semana.", ideia_visual: "Título serifado enorme, destaque em itálico terracota", imagem: { usar: false, prompt: "" } },
        { numero: 2, papel: "conteudo", titulo: "Ideia sem processo vira rascunho esquecido.", texto: "O problema quase nunca é falta de assunto. É não ter um caminho do tema até o post pronto.", ideia_visual: "Número gigante 01 no topo, texto embaixo", imagem: { usar: false, prompt: "" } },
        { numero: 3, papel: "conteudo", titulo: "Um sistema tem três partes.", texto: "Onde as ideias entram. Quem transforma em roteiro. Quando cada post sai.", ideia_visual: "Fundo escuro, lista numerada grande", imagem: { usar: false, prompt: "" } },
        { numero: 4, papel: "fechamento", titulo: "Quer montar o seu?", texto: "Me chama no direct com a palavra SISTEMA.", ideia_visual: "Bloco terracota, chamada grande", imagem: { usar: false, prompt: "" } },
      ],
      legenda:
        "Você não está sem ideias. Você está sem caminho.\n\nQuando cada post começa do zero, a constância vira esforço. Com um sistema, vira rotina.\n\nMe chama no direct com a palavra SISTEMA.",
      hashtags: ["marketingdeconteudo", "estrategiadeconteudo", "socialmedia"],
    },
    critique: [
      {
        rodada: 1,
        media: 8.5,
        aprovado: true,
        critica: {
          notas: { gancho: 9, legibilidade_celular: 8, hierarquia: 9, aderencia_marca: 9, sem_cara_de_ia: 8, coerencia_serie: 8 },
          slides: [],
          resumo:
            "Exemplo ilustrativo. Na instalação real, estas notas vêm da avaliação que o Claude faz dos PNGs renderizados, e o que fica abaixo de 8 é corrigido automaticamente.",
        },
      },
    ],
  },
];

class MockError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function mockRequest(method: string, url: string, body?: unknown): Promise<unknown> {
  await delay(120);
  const path = url.split("?")[0];
  const m = (re: RegExp) => path.match(re);
  let r: RegExpMatchArray | null;

  if (path === "/api/auth/estado") return { configurado: true, logado: true };
  if (path.startsWith("/api/auth/")) return { ok: true };
  if (path === "/api/sistema") return sistema;

  if (path === "/api/marcas" && method === "GET") return brands;
  if (path === "/api/marcas" && method === "POST") {
    const nome = String((body as { nome?: string })?.nome ?? "").trim();
    if (nome.length < 2) throw new MockError("Dê um nome para a marca.");
    const base = brands[0];
    const brand: Brand = {
      ...structuredClone(base),
      id: nextBrandId++,
      name: nome,
      slug: nome.toLowerCase().replace(/\s+/g, "-"),
      dna: null,
      interview: [],
      kit: { ...structuredClone(base.kit), handle: "" },
    };
    brands.push(brand);
    return brand;
  }
  if ((r = m(/^\/api\/marcas\/(\d+)$/))) {
    const brand = brands.find((b) => b.id === Number(r![1]));
    if (!brand) throw new MockError("Marca não encontrada.", 404);
    if (method === "PATCH") {
      const b = body as { kit?: Brand["kit"]; dna?: Brand["dna"]; nome?: string };
      if (b.kit) brand.kit = { ...brand.kit, ...b.kit };
      if (b.dna) brand.dna = b.dna;
      if (b.nome) brand.name = b.nome;
    }
    return brand;
  }
  if ((r = m(/^\/api\/marcas\/(\d+)\/projetos$/))) {
    if (method === "POST") throw new MockError(SEM_CLAUDE);
    return projects.filter((p) => p.brand_id === Number(r![1]));
  }
  if ((r = m(/^\/api\/projetos\/(\d+)$/))) {
    const idx = projects.findIndex((p) => p.id === Number(r![1]));
    if (idx < 0) throw new MockError("Projeto não encontrado.", 404);
    if (method === "DELETE") {
      projects.splice(idx, 1);
      return { ok: true };
    }
    if (method === "PATCH") {
      const b = body as { structure?: Project["structure"] };
      if (b.structure) projects[idx].structure = b.structure;
    }
    return projects[idx];
  }
  throw new MockError(SEM_CLAUDE);
}
