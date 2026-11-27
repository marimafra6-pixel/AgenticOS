import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, ApiError, DEMO, STATUS_LABEL, type Project, type Structure } from "../api";
import { useToast } from "../components/Layout";
import { useApp } from "../state";

const CRITERIO_LABEL: Record<string, string> = {
  gancho: "Gancho",
  legibilidade_celular: "Leitura no celular",
  hierarquia: "Hierarquia",
  aderencia_marca: "Cara da marca",
  sem_cara_de_ia: "Sem cara de IA",
  coerencia_serie: "Série coerente",
};

const PAPEL_LABEL = { capa: "Capa", conteudo: "Conteúdo", fechamento: "Fechamento" } as const;

export function Projeto() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { marca, sistema } = useApp();
  const [p, setP] = useState<Project | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [estrutura, setEstrutura] = useState<Structure | null>(null);
  const [sujo, setSujo] = useState(false);
  const [ajuste, setAjuste] = useState("");
  const toast = useToast();

  const carregar = useCallback(async () => {
    try {
      const data = await api.get<Project>(`/api/projetos/${id}`);
      setP(data);
      setErro(null);
      return data;
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Erro ao carregar.");
      return null;
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  // Enquanto gera, consulta a cada 2,5 s.
  const gerando = p?.status === "gerando_estrutura" || p?.status === "gerando_design";
  useEffect(() => {
    if (!gerando) return;
    const t = window.setInterval(carregar, 2500);
    return () => window.clearInterval(t);
  }, [gerando, carregar]);

  // Copia local editável da estrutura (só quando não há edição pendente).
  useEffect(() => {
    if (p?.structure && !sujo) setEstrutura(p.structure);
  }, [p?.structure, p?.updated_at]); // eslint-disable-line react-hooks/exhaustive-deps

  if (erro && !p) return <div className="page"><div className="alert err">{erro}</div></div>;
  if (!p) return <div className="page muted">Carregando…</div>;

  async function acao(url: string, body?: unknown, msg?: string) {
    try {
      const data = await api.post<Project>(url, body);
      setP(data);
      if (msg) toast.show(msg);
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : "Erro.");
    }
  }

  async function salvarEstrutura() {
    if (!estrutura) return null;
    const data = await api.patch<Project>(`/api/projetos/${p!.id}`, { structure: estrutura });
    setP(data);
    setSujo(false);
    return data;
  }

  async function aprovar() {
    try {
      if (sujo) await salvarEstrutura();
      await acao(`/api/projetos/${p!.id}/design`);
    } catch (e) {
      toast.show(e instanceof ApiError ? e.message : "Erro ao salvar a estrutura.");
    }
  }

  async function excluir() {
    if (!window.confirm("Excluir este projeto e todos os arquivos?")) return;
    await api.del(`/api/projetos/${p!.id}`);
    navigate("/projetos");
  }

  function editSlide(i: number, campo: "titulo" | "texto", valor: string) {
    if (!estrutura) return;
    const slides = estrutura.slides.map((s, j) => (j === i ? { ...s, [campo]: valor } : s));
    setEstrutura({ ...estrutura, slides });
    setSujo(true);
  }

  const ultimaCritica = p.critique[p.critique.length - 1];
  const temDesign = p.pngs.length > 0;
  const fase: "estrutura" | "design" = p.status === "pronto" || p.status === "gerando_design" || temDesign ? "design" : "estrutura";

  return (
    <div className="page wide">
      <div className="row between" style={{ marginBottom: 6 }}>
        <span className="eyebrow">
          <Link to="/projetos" style={{ textDecoration: "none" }}>
            Projetos
          </Link>{" "}
          / #{p.id}
        </span>
        <div className="row">
          <span className={`pill ${p.status === "pronto" ? "ok" : p.status === "erro" ? "err" : "accent"}`}>
            {gerando ? <span className="live" /> : null}
            {STATUS_LABEL[p.status]}
          </span>
          <button className="btn ghost sm danger" onClick={excluir} disabled={gerando}>
            Excluir
          </button>
        </div>
      </div>
      <h1 className="title">{p.title || p.request.tema}</h1>
      <p className="lead">
        {p.request.paginas} páginas · ghostwriter {sistema?.ghostwriters.find((g) => g.id === p.request.ghostwriter)?.nome ?? p.request.ghostwriter}
        {p.request.referencias.length ? ` · ${p.request.referencias.length} referência(s), fidelidade ${p.request.fidelidade}` : ""}
        {marca ? ` · ${marca.name}` : ""}
      </p>

      {gerando ? (
        <div className="progress" style={{ marginBottom: 24 }}>
          <span className="spinner" />
          <div>
            <b>{p.step ?? "Trabalhando"}…</b>
            <div className="muted small">
              {p.status === "gerando_estrutura"
                ? "Escrevendo a copy de cada slide com a voz da marca. Costuma levar menos de um minuto."
                : "Criando o design, renderizando e avaliando com a régua de qualidade. Pode levar alguns minutos."}
            </div>
          </div>
        </div>
      ) : null}

      {p.status === "erro" && p.error ? (
        <div className="alert err" style={{ marginBottom: 24 }}>
          <b>Algo deu errado:</b> {p.error}
          <div className="row" style={{ marginTop: 10 }}>
            {p.structure ? (
              <button className="btn sm" onClick={aprovar}>
                Tentar o design de novo
              </button>
            ) : (
              <button className="btn sm" onClick={() => acao(`/api/projetos/${p.id}/estrutura`, {})}>
                Tentar a estrutura de novo
              </button>
            )}
          </div>
        </div>
      ) : null}

      {/* ---------------- Resultado ---------------- */}
      {fase === "design" && temDesign ? (
        <Resultado
          p={p}
          onAjuste={(instrucao) => acao(`/api/projetos/${p.id}/ajuste`, { instrucao }, "Ajuste em andamento.")}
          gerando={gerando}
          avisar={toast.show}
        />
      ) : null}

      {/* ---------------- Estrutura ---------------- */}
      {estrutura ? (
        <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) 360px", gap: 24, alignItems: "start", marginTop: fase === "design" ? 32 : 0 }}>
          <div className="card">
            <div className="row between" style={{ marginBottom: 8 }}>
              <h2 className="section" style={{ margin: 0 }}>
                Estrutura
              </h2>
              {sujo ? <span className="pill warn">Editado, não salvo</span> : null}
            </div>
            <p className="muted small" style={{ marginTop: 0 }}>
              {estrutura.estrategia}
            </p>
            {estrutura.slides.map((s, i) => (
              <div key={s.numero} className="slide-edit">
                <div>
                  <div className="num">{String(s.numero).padStart(2, "0")}</div>
                  <div className="role">{PAPEL_LABEL[s.papel]}</div>
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  <textarea
                    className="input titulo"
                    rows={2}
                    value={s.titulo}
                    onChange={(e) => editSlide(i, "titulo", e.target.value)}
                    disabled={gerando}
                  />
                  <textarea className="input" rows={2} value={s.texto} onChange={(e) => editSlide(i, "texto", e.target.value)} disabled={gerando} />
                  <div className="visual-note">
                    <b>Visual:</b> {s.ideia_visual}
                    {s.imagem.usar ? <div className="hint">Imagem: {s.imagem.prompt}</div> : null}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="options stack">
            <div className="card stack">
              <h3>{fase === "design" ? "Refazer a partir da estrutura" : "Aprovar"}</h3>
              <p className="muted small" style={{ margin: 0 }}>
                {fase === "design"
                  ? "Mudou o texto? Gere o design de novo com a estrutura atual."
                  : "Revise e edite os textos à vontade. Ao aprovar, o design é criado, avaliado e corrigido automaticamente."}
              </p>
              <button className="btn primary" onClick={aprovar} disabled={gerando} style={{ justifyContent: "center" }}>
                {fase === "design" ? "Gerar o design de novo" : "Aprovar e criar o design"}
              </button>
              {sujo ? (
                <button className="btn sm" onClick={() => salvarEstrutura().then(() => toast.show("Estrutura salva."))}>
                  Só salvar as edições
                </button>
              ) : null}
            </div>
            <div className="card stack">
              <h3>Pedir outra versão</h3>
              <textarea
                className="input"
                placeholder="Ex.: capa mais provocativa; menos texto no slide 3; feche pedindo para comentar"
                value={ajuste}
                onChange={(e) => setAjuste(e.target.value)}
                disabled={gerando}
              />
              <button
                className="btn"
                disabled={gerando}
                onClick={() => {
                  setSujo(false);
                  acao(`/api/projetos/${p.id}/estrutura`, { ajuste }, "Reescrevendo a estrutura.");
                  setAjuste("");
                }}
              >
                {ajuste.trim() ? "Reescrever com o ajuste" : "Reescrever do zero"}
              </button>
            </div>
            <div className="card stack">
              <h3>Legenda</h3>
              <div className="small" style={{ whiteSpace: "pre-wrap" }}>
                {estrutura.legenda}
              </div>
              <div className="small muted">{estrutura.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}</div>
              <button
                className="btn sm"
                onClick={() => {
                  navigator.clipboard
                    .writeText(`${estrutura.legenda}\n\n${estrutura.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ")}`)
                    .then(() => toast.show("Legenda copiada."));
                }}
              >
                Copiar legenda
              </button>
            </div>
            {p.referencias_urls.length ? (
              <div className="card stack">
                <h3>Referências</h3>
                <div className="refs">
                  {p.referencias_urls.map((u) => (
                    <div key={u} className="ref">
                      <img src={u} alt="" />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        </div>
      ) : !gerando && p.status !== "erro" ? (
        <div className="empty">Sem estrutura ainda.</div>
      ) : null}

      {ultimaCritica && fase === "design" ? <Critica rodadas={p.critique} /> : null}
      {toast.node}
    </div>
  );
}

function Resultado({
  p,
  onAjuste,
  gerando,
  avisar,
}: {
  p: Project;
  onAjuste: (instrucao: string) => void;
  gerando: boolean;
  avisar: (msg: string) => void;
}) {
  const { marca } = useApp();
  const [vista, setVista] = useState<"instagram" | "lado">("lado");
  const [atual, setAtual] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const [instrucao, setInstrucao] = useState("");
  const total = p.pngs.length;

  return (
    <div className="card" style={{ marginBottom: 8 }}>
      <div className="row between" style={{ marginBottom: 16 }}>
        <div className="row">
          <h2 className="section" style={{ margin: 0 }}>
            Carrossel
          </h2>
          <div className="segmented">
            <button className={vista === "lado" ? "on" : ""} onClick={() => setVista("lado")}>
              Lado a lado
            </button>
            <button className={vista === "instagram" ? "on" : ""} onClick={() => setVista("instagram")}>
              Instagram
            </button>
          </div>
        </div>
        {DEMO ? (
          <div className="row">
            <button className="btn primary" onClick={() => avisar("Na instalação real, baixa um .zip com os PNGs e a legenda.")}>
              Baixar PNG
            </button>
            <button className="btn" onClick={() => avisar("Na instalação real, baixa o carrossel em PDF.")}>
              PDF
            </button>
          </div>
        ) : (
          <div className="row">
            <a className="btn primary" href={`/api/projetos/${p.id}/png.zip`}>
              Baixar PNG
            </a>
            {p.pdf ? (
              <a className="btn" href={p.pdf} download>
                PDF
              </a>
            ) : null}
          </div>
        )}
      </div>

      {vista === "lado" ? (
        <div className="strip">
          {p.pngs.map((src, i) => (
            <figure key={src}>
              <img src={src} alt={`Slide ${i + 1}`} onClick={() => setZoom(src)} />
              <figcaption>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span>{i === 0 ? "Capa" : i === total - 1 ? "Fechamento" : `Página ${i + 1}`}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="phone">
          <div className="ig-head">
            <span className="av">{marca?.logo_url ? <img src={marca.logo_url} alt="" /> : null}</span>
            <b>{(marca?.kit.handle || marca?.name || "").replace(/^@/, "")}</b>
          </div>
          <div className="ig-frame">
            <img src={p.pngs[atual]} alt="" />
            <span className="ig-count">
              {atual + 1}/{total}
            </span>
            {atual > 0 ? (
              <button className="ig-arrow l" onClick={() => setAtual(atual - 1)} aria-label="Anterior">
                ‹
              </button>
            ) : null}
            {atual < total - 1 ? (
              <button className="ig-arrow r" onClick={() => setAtual(atual + 1)} aria-label="Próximo">
                ›
              </button>
            ) : null}
          </div>
          <div className="dots">
            {p.pngs.map((_, i) => (
              <i key={i} className={i === atual ? "on" : ""} />
            ))}
          </div>
          <div className="caption">
            <b>{(marca?.kit.handle || "").replace(/^@/, "")}</b> {p.structure?.legenda}
          </div>
        </div>
      )}

      <hr className="sep" />
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!instrucao.trim()) return;
          onAjuste(instrucao);
          setInstrucao("");
        }}
      >
        <input
          className="input spacer"
          placeholder="Peça um ajuste: “capa com título maior”, “slide 4 mais limpo”, “use a cor de destaque no fechamento”…"
          value={instrucao}
          onChange={(e) => setInstrucao(e.target.value)}
          disabled={gerando}
          style={{ minWidth: 280 }}
        />
        <button className="btn" disabled={gerando || !instrucao.trim()}>
          Ajustar
        </button>
      </form>
      {zoom ? (
        <div className="lightbox" onClick={() => setZoom(null)}>
          <img src={zoom} alt="" />
        </div>
      ) : null}
    </div>
  );
}

function Critica({ rodadas }: { rodadas: Project["critique"] }) {
  const ultima = rodadas[rodadas.length - 1];
  return (
    <div className="card" style={{ marginTop: 24 }}>
      <div className="row between" style={{ marginBottom: 14 }}>
        <h2 className="section" style={{ margin: 0 }}>
          Autocrítica
        </h2>
        <span className={`pill ${ultima.aprovado ? "ok" : "warn"}`}>
          {rodadas.length} rodada(s) · {ultima.aprovado ? "aprovado, todas as notas em 8 ou mais" : `média ${ultima.media}`}
        </span>
      </div>
      <div className="score">
        {Object.entries(ultima.critica.notas).map(([k, v]) => (
          <div key={k} className={v < 8 ? "low" : ""}>
            <b>{v}</b>
            <span>{CRITERIO_LABEL[k] ?? k}</span>
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginBottom: 0 }}>
        {ultima.critica.resumo}
      </p>
      {rodadas.length > 1 ? (
        <div className="hint" style={{ marginTop: 8 }}>
          Evolução da média: {rodadas.map((r) => r.media).join(" → ")}
        </div>
      ) : null}
    </div>
  );
}
