import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, ApiError, type Brand, type Dna, type Kit, type Msg } from "../api";
import { NeedBrand, useToast } from "../components/Layout";
import { useApp } from "../state";

export function Marca() {
  const { marca } = useApp();
  const [params, setParams] = useSearchParams();
  const aba = params.get("aba") === "kit" ? "kit" : "dna";
  if (!marca) return <NeedBrand />;

  return (
    <div className="page">
      <span className="eyebrow">Marca</span>
      <h1 className="title">{marca.name}</h1>
      <p className="lead">
        Ensine a marca uma vez. Tudo o que o sistema escreve e desenha parte daqui: voz, público, posicionamento e identidade visual.
      </p>
      <div className="tabs">
        <button className={aba === "dna" ? "on" : ""} onClick={() => setParams({})}>
          <span className="n">01</span>DNA
        </button>
        <button className={aba === "kit" ? "on" : ""} onClick={() => setParams({ aba: "kit" })}>
          <span className="n">02</span>Kit visual
        </button>
      </div>
      {aba === "dna" ? <DnaTab key={marca.id} marca={marca} /> : <KitTab key={marca.id} marca={marca} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// DNA
// ---------------------------------------------------------------------------

function DnaTab({ marca }: { marca: Brand }) {
  const [modo, setModo] = useState<"entrevista" | "importar" | "ver">(marca.dna ? "ver" : "entrevista");
  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="row between">
        <div className="segmented">
          <button className={modo === "entrevista" ? "on" : ""} onClick={() => setModo("entrevista")}>
            Entrevista guiada
          </button>
          <button className={modo === "importar" ? "on" : ""} onClick={() => setModo("importar")}>
            Importar documento
          </button>
          <button className={modo === "ver" ? "on" : ""} onClick={() => setModo("ver")}>
            DNA atual
          </button>
        </div>
        {marca.dna ? <span className="pill ok">DNA preenchido</span> : <span className="pill warn">DNA pendente</span>}
      </div>
      {modo === "entrevista" ? <Entrevista marca={marca} onDone={() => setModo("ver")} /> : null}
      {modo === "importar" ? <Importar marca={marca} onDone={() => setModo("ver")} /> : null}
      {modo === "ver" ? <DnaView marca={marca} /> : null}
    </div>
  );
}

function Entrevista({ marca, onDone }: { marca: Brand; onDone: () => void }) {
  const { atualizarMarca } = useApp();
  const [historico, setHistorico] = useState<Msg[]>(marca.interview ?? []);
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState<null | "pergunta" | "consolidar">(null);
  const [erro, setErro] = useState<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => fim.current?.scrollIntoView({ behavior: "smooth" }), [historico.length, ocupado]);

  // A primeira mensagem do histórico é o "pode começar" automático.
  const visiveis = historico.filter((m, i) => !(i === 0 && m.role === "user" && m.content.startsWith("Quero montar o DNA")));

  async function enviar(body: { mensagem?: string; reiniciar?: boolean }) {
    setOcupado("pergunta");
    setErro(null);
    try {
      const r = await api.post<{ historico: Msg[] }>(`/api/marcas/${marca.id}/dna/entrevista`, body);
      setHistorico(r.historico);
      atualizarMarca({ ...marca, interview: r.historico });
      setTexto("");
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Erro ao falar com o Claude.");
    } finally {
      setOcupado(null);
    }
  }

  async function consolidar() {
    setOcupado("consolidar");
    setErro(null);
    try {
      const brand = await api.post<Brand>(`/api/marcas/${marca.id}/dna/consolidar`, {});
      atualizarMarca(brand);
      onDone();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Erro ao consolidar.");
    } finally {
      setOcupado(null);
    }
  }

  const respostas = historico.filter((m) => m.role === "user").length - 1;

  return (
    <div className="card">
      {!historico.length ? (
        <div className="empty">
          <p style={{ marginTop: 0 }}>
            Uma pergunta por vez, sobre o que a marca vende, para quem, como fala e o que nunca faria. Leva uns 15 minutos.
          </p>
          <button className="btn primary" onClick={() => enviar({})} disabled={ocupado !== null}>
            {ocupado ? "Preparando…" : "Começar entrevista"}
          </button>
        </div>
      ) : (
        <>
          <div className="chat">
            {visiveis.map((m, i) => (
              <div key={i} className={`bubble ${m.role}`}>
                {m.content}
              </div>
            ))}
            {ocupado === "pergunta" ? (
              <div className="bubble assistant muted">
                <span className="pill accent">
                  <span className="live" /> pensando
                </span>
              </div>
            ) : null}
            <div ref={fim} />
          </div>
          <hr className="sep" />
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (texto.trim()) enviar({ mensagem: texto });
            }}
          >
            <textarea
              className="input"
              placeholder="Sua resposta… (Ctrl+Enter para enviar)"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && texto.trim()) enviar({ mensagem: texto });
              }}
            />
            <div className="row">
              <button className="btn primary" disabled={!texto.trim() || ocupado !== null}>
                Responder
              </button>
              <span className="spacer" />
              <span className="hint">{Math.max(respostas, 0)} respostas</span>
              <button
                type="button"
                className="btn ghost"
                onClick={() => window.confirm("Recomeçar a entrevista do zero?") && enviar({ reiniciar: true })}
                disabled={ocupado !== null}
              >
                Recomeçar
              </button>
              <button type="button" className="btn" onClick={consolidar} disabled={ocupado !== null || respostas < 3}>
                {ocupado === "consolidar" ? "Consolidando…" : "Consolidar DNA"}
              </button>
            </div>
          </form>
        </>
      )}
      {erro ? <div className="alert err" style={{ marginTop: 12 }}>{erro}</div> : null}
    </div>
  );
}

function Importar({ marca, onDone }: { marca: Brand; onDone: () => void }) {
  const { atualizarMarca } = useApp();
  const [texto, setTexto] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function importar() {
    setOcupado(true);
    setErro(null);
    try {
      const brand = await api.post<Brand>(`/api/marcas/${marca.id}/dna/consolidar`, { texto });
      atualizarMarca(brand);
      onDone();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Erro ao importar.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="card stack">
      <p className="muted" style={{ margin: 0 }}>
        Cole aqui a estratégia de marca, o briefing, o manual de voz ou anotações soltas. O Claude organiza tudo no formato do DNA e marca com
        "(a confirmar)" o que precisou deduzir.
        {marca.dna ? " Como já existe um DNA, o material novo será somado a ele." : ""}
      </p>
      <textarea className="input" style={{ minHeight: 280 }} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Cole o texto aqui…" />
      <div className="row">
        <button className="btn primary" onClick={importar} disabled={ocupado || texto.trim().length < 80}>
          {ocupado ? "Organizando…" : "Gerar DNA a partir do texto"}
        </button>
        <span className="hint">{texto.length} caracteres</span>
      </div>
      {erro ? <div className="alert err">{erro}</div> : null}
    </div>
  );
}

// Campos editáveis do DNA: texto simples ou lista (um item por linha).
type FieldDef = { path: string; label: string; list?: boolean; hint?: string };
const DNA_FIELDS: { titulo: string; campos: FieldDef[] }[] = [
  {
    titulo: "Essência",
    campos: [
      { path: "nome_marca", label: "Nome" },
      { path: "resumo", label: "Quem é" },
      { path: "oferta", label: "Oferta" },
      { path: "posicionamento", label: "Posicionamento" },
      { path: "diferencial", label: "Diferencial" },
    ],
  },
  {
    titulo: "Público",
    campos: [
      { path: "publico.quem", label: "Cliente ideal" },
      { path: "publico.dores", label: "Dores", list: true },
      { path: "publico.desejos", label: "Desejos", list: true },
      { path: "publico.objecoes", label: "Objeções", list: true },
    ],
  },
  {
    titulo: "Voz",
    campos: [
      { path: "voz.personalidade", label: "Personalidade", list: true },
      { path: "voz.tom", label: "Tom" },
      { path: "voz.ritmo", label: "Ritmo" },
      { path: "voz.palavras_usa", label: "Palavras que usa", list: true },
      { path: "voz.palavras_evita", label: "Palavras que evita", list: true },
      { path: "voz.exemplos_frases", label: "Frases da marca", list: true },
    ],
  },
  {
    titulo: "Regras",
    campos: [
      { path: "nunca_fazer", label: "Nunca fazer", list: true },
      { path: "cta_padrao", label: "Chamada para ação padrão" },
      { path: "observacoes", label: "Observações" },
    ],
  },
];

function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], obj);
}
function setPath<T>(obj: T, path: string, value: unknown): T {
  const clone = structuredClone(obj) as Record<string, unknown>;
  const keys = path.split(".");
  let cur = clone;
  keys.slice(0, -1).forEach((k) => (cur = cur[k] as Record<string, unknown>));
  cur[keys[keys.length - 1]] = value;
  return clone as T;
}

function DnaView({ marca }: { marca: Brand }) {
  const { atualizarMarca } = useApp();
  const [edit, setEdit] = useState<Dna | null>(null);
  const [salvando, setSalvando] = useState(false);
  const toast = useToast();
  const dna = marca.dna;

  if (!dna) return <div className="empty">Ainda não há DNA. Use a entrevista guiada ou importe um documento.</div>;

  async function salvar() {
    if (!edit) return;
    setSalvando(true);
    try {
      const brand = await api.patch<Brand>(`/api/marcas/${marca.id}`, { dna: edit });
      atualizarMarca(brand);
      setEdit(null);
      toast.show("DNA salvo.");
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  const fonte = edit ?? dna;

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row">
        {edit ? (
          <>
            <button className="btn primary" onClick={salvar} disabled={salvando}>
              Salvar DNA
            </button>
            <button className="btn ghost" onClick={() => setEdit(null)}>
              Cancelar
            </button>
          </>
        ) : (
          <button className="btn" onClick={() => setEdit(structuredClone(dna))}>
            Editar
          </button>
        )}
      </div>
      <div className="grid c2">
        {DNA_FIELDS.map((grupo) => (
          <div key={grupo.titulo} className="card">
            <h2 className="section">{grupo.titulo}</h2>
            {grupo.campos.map((f) => {
              const value = getPath(fonte, f.path);
              return (
                <div key={f.path} className="dna-block">
                  <div className="eyebrow" style={{ marginBottom: 6 }}>
                    {f.label}
                  </div>
                  {edit ? (
                    <textarea
                      className="input"
                      style={{ minHeight: f.list ? 90 : 60 }}
                      value={f.list ? ((value as string[]) ?? []).join("\n") : ((value as string) ?? "")}
                      onChange={(e) =>
                        setEdit(
                          setPath(edit, f.path, f.list ? e.target.value.split("\n").filter((l) => l.trim()) : e.target.value),
                        )
                      }
                    />
                  ) : f.list ? (
                    <div className="chips">
                      {((value as string[]) ?? []).map((v, i) => (
                        <span key={i} className={`chip ${f.path.includes("evita") || f.path === "nunca_fazer" ? "no" : ""}`}>
                          {v}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div>{(value as string) || <span className="muted">—</span>}</div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <h2 className="section">Pilares de conteúdo</h2>
          {edit ? (
            <textarea
              className="input"
              style={{ minHeight: 140 }}
              value={edit.pilares.map((p) => `${p.nome}: ${p.descricao}`).join("\n")}
              onChange={(e) =>
                setEdit({
                  ...edit,
                  pilares: e.target.value
                    .split("\n")
                    .filter((l) => l.trim())
                    .map((l) => {
                      const [nome, ...rest] = l.split(":");
                      return { nome: nome.trim(), descricao: rest.join(":").trim() };
                    }),
                })
              }
            />
          ) : (
            <div className="grid c3">
              {dna.pilares.map((p, i) => (
                <div key={i} className="card flat">
                  <span className="eyebrow">Pilar {String(i + 1).padStart(2, "0")}</span>
                  <h3 style={{ marginTop: 6 }}>{p.nome}</h3>
                  <div className="muted small">{p.descricao}</div>
                </div>
              ))}
            </div>
          )}
          {edit ? <div className="hint" style={{ marginTop: 6 }}>Um pilar por linha, no formato "Nome: descrição".</div> : null}
        </div>
      </div>
      {toast.node}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Kit visual
// ---------------------------------------------------------------------------

const COR_LABEL: Record<keyof Kit["cores"], string> = {
  fundo: "Fundo",
  texto: "Texto",
  primaria: "Primária",
  secundaria: "Secundária",
  destaque: "Destaque",
};

function loadFont(name: string) {
  const id = `gf-${name.replace(/\s/g, "-")}`;
  if (!name || document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, "+")}&display=swap`;
  document.head.appendChild(link);
}

function KitTab({ marca }: { marca: Brand }) {
  const { sistema, atualizarMarca } = useApp();
  const [kit, setKit] = useState<Kit>(marca.kit);
  const [salvando, setSalvando] = useState(false);
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const alterado = JSON.stringify(kit) !== JSON.stringify(marca.kit);

  useEffect(() => {
    loadFont(kit.fontes.titulo);
    loadFont(kit.fontes.texto);
  }, [kit.fontes.titulo, kit.fontes.texto]);

  async function salvar() {
    setSalvando(true);
    try {
      const brand = await api.patch<Brand>(`/api/marcas/${marca.id}`, { kit });
      atualizarMarca(brand);
      toast.show("Kit visual salvo.");
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : "Erro ao salvar.");
    } finally {
      setSalvando(false);
    }
  }

  async function enviarLogo(file: File) {
    const form = new FormData();
    form.append("logo", file);
    try {
      const brand = await api.upload<Brand>(`/api/marcas/${marca.id}/logo`, form);
      atualizarMarca(brand);
      setKit((k) => ({ ...k, logo: brand.kit.logo }));
      toast.show("Logo atualizado.");
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : "Erro ao enviar o logo.");
    }
  }

  const fontes = sistema?.fontes ?? [];

  return (
    <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 340px", alignItems: "start", gap: 24 }}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="card stack">
          <h2 className="section" style={{ marginBottom: 0 }}>
            Cores
          </h2>
          <div className="grid c3">
            {(Object.keys(COR_LABEL) as (keyof Kit["cores"])[]).map((k) => (
              <label key={k} className="swatch">
                <input type="color" value={kit.cores[k]} onChange={(e) => setKit({ ...kit, cores: { ...kit.cores, [k]: e.target.value } })} />
                <div>
                  <div>{COR_LABEL[k]}</div>
                  <input
                    className="input"
                    style={{ padding: "3px 6px", width: 96, fontSize: 12 }}
                    value={kit.cores[k]}
                    onChange={(e) => setKit({ ...kit, cores: { ...kit.cores, [k]: e.target.value } })}
                  />
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="card stack">
          <h2 className="section" style={{ marginBottom: 0 }}>
            Tipografia
          </h2>
          <div className="grid c2">
            {(["titulo", "texto"] as const).map((k) => (
              <label key={k} className="field">
                <span>{k === "titulo" ? "Títulos" : "Textos"}</span>
                <input
                  className="input"
                  list="fontes-lista"
                  value={kit.fontes[k]}
                  onChange={(e) => setKit({ ...kit, fontes: { ...kit.fontes, [k]: e.target.value } })}
                />
              </label>
            ))}
          </div>
          <datalist id="fontes-lista">
            {fontes.map((f) => (
              <option key={f.nome} value={f.nome}>
                {f.tipo}
              </option>
            ))}
          </datalist>
          <span className="hint">Qualquer fonte do Google Fonts funciona. As da lista já foram testadas com todos os pesos.</span>
        </div>

        <div className="card stack">
          <h2 className="section" style={{ marginBottom: 0 }}>
            Identidade
          </h2>
          <div className="row" style={{ alignItems: "flex-start", gap: 16 }}>
            <div className="logo-box" onClick={() => fileRef.current?.click()} style={{ cursor: "pointer" }} title="Enviar logo">
              {marca.logo_url ? <img src={marca.logo_url} alt="logo" /> : <span className="hint">Logo</span>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && enviarLogo(e.target.files[0])} />
            <label className="field spacer">
              <span>@ no Instagram</span>
              <input className="input" placeholder="@suamarca" value={kit.handle} onChange={(e) => setKit({ ...kit, handle: e.target.value })} />
            </label>
          </div>
          <label className="field">
            <span>Estilo visual</span>
            <textarea
              className="input"
              placeholder="Ex.: editorial, muito respiro, serifa grande, fotos em luz natural, nada de ícones."
              value={kit.estilo_visual}
              onChange={(e) => setKit({ ...kit, estilo_visual: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Estilo das imagens</span>
            <textarea
              className="input"
              placeholder="Ex.: fotografia documental, 35mm, grão leve, tons terrosos, pessoas reais sem pose."
              value={kit.estilo_imagem}
              onChange={(e) => setKit({ ...kit, estilo_imagem: e.target.value })}
            />
          </label>
        </div>

        <div className="row">
          <button className="btn primary" onClick={salvar} disabled={!alterado || salvando}>
            Salvar kit visual
          </button>
          {alterado ? <span className="hint">Alterações não salvas</span> : null}
        </div>
      </div>

      <div className="options stack">
        <span className="eyebrow">Prévia</span>
        <div className="kit-preview" style={{ background: kit.cores.fundo, color: kit.cores.texto, fontFamily: `"${kit.fontes.texto}"` }}>
          <div className="kp-top">
            <span>{kit.handle || "@suamarca"}</span>
            <span>01/06</span>
          </div>
          <div className="kp-title" style={{ fontFamily: `"${kit.fontes.titulo}"` }}>
            O título que faz <span style={{ color: kit.cores.primaria, fontStyle: "italic" }}>parar o scroll.</span>
          </div>
          <div className="kp-text">Texto de apoio com a fonte de leitura, no tamanho que funciona no celular.</div>
          <div className="row" style={{ gap: 6 }}>
            <div className="kp-bar" style={{ background: kit.cores.primaria }} />
            <div className="kp-bar" style={{ background: kit.cores.secundaria, width: "18%" }} />
            <div className="kp-bar" style={{ background: kit.cores.destaque, width: "10%" }} />
          </div>
        </div>
        <span className="hint">A prévia mostra cores e fontes. O layout real de cada carrossel é criado pelo Estúdio.</span>
      </div>
      {toast.node}
    </div>
  );
}
