export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export const DEMO = import.meta.env.VITE_DEMO === "1";

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  if (DEMO) {
    const { mockRequest } = await import("./demo/mockApi");
    try {
      return (await mockRequest(method, url, body)) as T;
    } catch (e) {
      const err = e as Error & { status?: number };
      throw new ApiError(err.message, err.status ?? 400);
    }
  }
  const init: RequestInit = { method, credentials: "same-origin", headers: {} };
  if (body instanceof FormData) {
    init.body = body;
  } else if (body !== undefined) {
    (init.headers as Record<string, string>)["content-type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith("/api/auth/")) window.dispatchEvent(new Event("agenticos:logout"));
    throw new ApiError(data.erro || `Erro ${res.status}`, res.status);
  }
  return data as T;
}

export const api = {
  get: <T>(url: string) => request<T>("GET", url),
  post: <T>(url: string, body?: unknown) => request<T>("POST", url, body ?? {}),
  patch: <T>(url: string, body: unknown) => request<T>("PATCH", url, body),
  del: <T>(url: string) => request<T>("DELETE", url),
  upload: <T>(url: string, form: FormData) => request<T>("POST", url, form),
};

// ---------- Tipos compartilhados com o servidor ----------

export type Dna = {
  nome_marca: string;
  resumo: string;
  oferta: string;
  publico: { quem: string; dores: string[]; desejos: string[]; objecoes: string[] };
  posicionamento: string;
  diferencial: string;
  pilares: { nome: string; descricao: string }[];
  voz: {
    personalidade: string[];
    tom: string;
    palavras_usa: string[];
    palavras_evita: string[];
    ritmo: string;
    exemplos_frases: string[];
  };
  nunca_fazer: string[];
  cta_padrao: string;
  observacoes: string;
};

export type Kit = {
  handle: string;
  cores: { fundo: string; texto: string; primaria: string; secundaria: string; destaque: string };
  fontes: { titulo: string; texto: string };
  estilo_visual: string;
  estilo_imagem: string;
  logo: string;
};

export type Msg = { role: "user" | "assistant"; content: string };

export type Brand = {
  id: number;
  slug: string;
  name: string;
  dna: Dna | null;
  kit: Kit;
  interview: Msg[];
  logo_url: string | null;
  updated_at: string;
};

export type Ghostwriter = {
  id: string;
  nome: string;
  efeito: string;
  quando_usar: string;
  como_constroi: string;
};

export type Sistema = {
  versao: string;
  modelo: string;
  claude: boolean;
  higgsfield: boolean;
  ghostwriters: Ghostwriter[];
  fontes: { nome: string; tipo: string }[];
};

export type Fidelity = "baixa" | "media" | "alta";

export type ProjectRequest = {
  tema: string;
  objetivo: string;
  paginas: number;
  ghostwriter: string;
  usar_imagens: boolean;
  fidelidade: Fidelity;
  referencias: string[];
  observacoes: string;
};

export type Slide = {
  numero: number;
  papel: "capa" | "conteudo" | "fechamento";
  titulo: string;
  texto: string;
  ideia_visual: string;
  imagem: { usar: boolean; prompt: string };
};

export type Structure = {
  titulo_interno: string;
  estrategia: string;
  slides: Slide[];
  legenda: string;
  hashtags: string[];
};

export type CritiqueRound = {
  rodada: number;
  media: number;
  aprovado: boolean;
  critica: {
    notas: Record<string, number>;
    slides: { numero: number; nota: number; problemas: string[]; correcao: string }[];
    resumo: string;
  };
};

export type ProjectStatus =
  | "rascunho"
  | "gerando_estrutura"
  | "estrutura_pronta"
  | "gerando_design"
  | "pronto"
  | "erro";

export type Project = {
  id: number;
  brand_id: number;
  title: string;
  status: ProjectStatus;
  step: string | null;
  request: ProjectRequest;
  structure: Structure | null;
  critique: CritiqueRound[];
  error: string | null;
  rodando: boolean;
  pngs: string[];
  pdf: string | null;
  referencias_urls: string[];
  created_at: string;
  updated_at: string;
};

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  rascunho: "Rascunho",
  gerando_estrutura: "Escrevendo",
  estrutura_pronta: "Estrutura para aprovar",
  gerando_design: "Criando o design",
  pronto: "Pronto",
  erro: "Erro",
};
