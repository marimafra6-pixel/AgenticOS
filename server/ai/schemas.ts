import { z } from "zod";

// ---------- Marca ----------

export const DnaSchema = z.object({
  nome_marca: z.string().describe("Nome da marca como aparece para o público"),
  resumo: z.string().describe("Quem é a marca em um parágrafo curto"),
  oferta: z.string().describe("O que vende: produtos/serviços principais e a oferta carro-chefe"),
  publico: z.object({
    quem: z.string().describe("Descrição da persona/cliente ideal"),
    dores: z.array(z.string()),
    desejos: z.array(z.string()),
    objecoes: z.array(z.string()),
  }),
  posicionamento: z.string().describe("Como a marca quer ser percebida e em que lugar do mercado"),
  diferencial: z.string(),
  pilares: z
    .array(z.object({ nome: z.string(), descricao: z.string() }))
    .describe("Pilares/linhas editoriais de conteúdo"),
  voz: z.object({
    personalidade: z.array(z.string()).describe("Adjetivos da personalidade da marca"),
    tom: z.string().describe("Como a marca soa ao escrever"),
    palavras_usa: z.array(z.string()),
    palavras_evita: z.array(z.string()),
    ritmo: z.string().describe("Tamanho de frase, pontuação, uso de perguntas, humor etc."),
    exemplos_frases: z.array(z.string()).describe("Frases reais ou fiéis ao jeito da marca falar"),
  }),
  nunca_fazer: z.array(z.string()).describe("Regras do que a marca nunca faz/diz no conteúdo"),
  cta_padrao: z.string().describe("Chamada para ação mais usada"),
  observacoes: z.string().describe("Qualquer outra informação útil; vazio se não houver"),
});
export type Dna = z.infer<typeof DnaSchema>;

export const KitSchema = z.object({
  handle: z.string().default(""), // @ do Instagram
  cores: z.object({
    fundo: z.string().default("#F4EFE6"),
    texto: z.string().default("#1A1714"),
    primaria: z.string().default("#B5472E"),
    secundaria: z.string().default("#2F3B2F"),
    destaque: z.string().default("#E9C46A"),
  }),
  fontes: z.object({
    titulo: z.string().default("Fraunces"),
    texto: z.string().default("Inter"),
  }),
  estilo_visual: z.string().default(""),
  estilo_imagem: z.string().default(""),
  logo: z.string().default(""), // caminho relativo do arquivo do logo
});
export type Kit = z.infer<typeof KitSchema>;

// ---------- Estúdio ----------

export const FidelitySchema = z.enum(["baixa", "media", "alta"]);
export type Fidelity = z.infer<typeof FidelitySchema>;

export const ProjectRequestSchema = z.object({
  tema: z.string().min(3),
  objetivo: z.string().default(""),
  paginas: z.number().int().min(1).max(12).default(6),
  ghostwriter: z.string().default("automatico"),
  usar_imagens: z.boolean().default(false),
  fidelidade: FidelitySchema.default("media"),
  referencias: z.array(z.string()).default([]), // caminhos relativos de imagens de referência
  observacoes: z.string().default(""),
});
export type ProjectRequest = z.infer<typeof ProjectRequestSchema>;

export const StructureSchema = z.object({
  titulo_interno: z.string().describe("Nome curto do projeto para organização"),
  estrategia: z
    .string()
    .describe("Em 2-3 frases: o ângulo escolhido, por que prende e qual ação queremos do leitor"),
  slides: z.array(
    z.object({
      numero: z.number().int(),
      papel: z.enum(["capa", "conteudo", "fechamento"]),
      titulo: z.string().describe("Texto principal do slide, exatamente como vai aparecer"),
      texto: z.string().describe("Texto de apoio, exatamente como vai aparecer; vazio se não houver"),
      ideia_visual: z
        .string()
        .describe("Como o slide deve parecer: composição, destaque, recurso gráfico ou imagem"),
      imagem: z.object({
        usar: z.boolean(),
        prompt: z
          .string()
          .describe("Se usar imagem: descrição fotográfica detalhada em inglês; senão vazio"),
      }),
    }),
  ),
  legenda: z.string().describe("Legenda do post, pronta para colar, com a voz da marca"),
  hashtags: z.array(z.string()),
});
export type Structure = z.infer<typeof StructureSchema>;

export const DeckSchema = z.object({
  css: z
    .string()
    .describe("CSS compartilhado por todos os slides. Use as variáveis --cor-* e --fonte-*"),
  slides: z.array(
    z.object({
      numero: z.number().int(),
      html: z.string().describe("Conteúdo interno do slide (sem <html>, <head> ou <body>)"),
    }),
  ),
});
export type Deck = z.infer<typeof DeckSchema>;

export const CRITERIOS = [
  "gancho",
  "legibilidade_celular",
  "hierarquia",
  "aderencia_marca",
  "sem_cara_de_ia",
  "coerencia_serie",
] as const;

export const CritiqueSchema = z.object({
  notas: z.object({
    gancho: z.number().describe("0-10: a capa faz parar o scroll?"),
    legibilidade_celular: z.number().describe("0-10: dá para ler tudo num celular?"),
    hierarquia: z.number().describe("0-10: o olho sabe por onde começar em cada slide?"),
    aderencia_marca: z.number().describe("0-10: cores, fontes e voz são da marca?"),
    sem_cara_de_ia: z.number().describe("0-10: parece feito por designer, não genérico de IA?"),
    coerencia_serie: z.number().describe("0-10: os slides parecem uma série única?"),
  }),
  slides: z.array(
    z.object({
      numero: z.number().int(),
      nota: z.number().describe("0-10 para este slide"),
      problemas: z.array(z.string()),
      correcao: z.string().describe("Instrução objetiva de correção; vazio se não precisa"),
    }),
  ),
  resumo: z.string(),
});
export type Critique = z.infer<typeof CritiqueSchema>;

export const ReviseSchema = z.object({
  css: z.string().describe("CSS completo atualizado (ou o mesmo, se não mudou)"),
  slides: z.array(z.object({ numero: z.number().int(), html: z.string() })),
});
