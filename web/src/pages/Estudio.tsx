import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, ApiError, DEMO, type Project, type ProjectRequest } from "../api";
import { NeedBrand } from "../components/Layout";
import { StudioOptions } from "../components/StudioOptions";
import { useApp } from "../state";

const SUGESTOES = [
  "O erro mais comum do meu cliente antes de me contratar",
  "Mito do mercado que eu quero desmontar",
  "Bastidor de um projeto recente e o que aprendi",
  "Passo a passo do meu método em 5 etapas",
];

export function Estudio() {
  const { marca, sistema } = useApp();
  const navigate = useNavigate();
  const [req, setReq] = useState<ProjectRequest>({
    tema: "",
    objetivo: "",
    paginas: 6,
    ghostwriter: "automatico",
    usar_imagens: false,
    fidelidade: "media",
    referencias: [],
    observacoes: "",
  });
  const [refs, setRefs] = useState<{ caminho: string; url: string }[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!marca) return <NeedBrand />;

  async function criar(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const p = await api.post<Project>(`/api/marcas/${marca!.id}/projetos`, req);
      navigate(`/estudio/${p.id}`);
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Erro ao criar.");
      setEnviando(false);
    }
  }

  return (
    <div className="page wide">
      <form className="studio" onSubmit={criar}>
        <div className="stack" style={{ gap: 20 }}>
          <div>
            <span className="eyebrow">Estúdio · Carrossel</span>
            <h1 className="title">
              O que vamos <em>publicar?</em>
            </h1>
            <p className="lead" style={{ marginBottom: 0 }}>
              Primeiro vem a estrutura em texto: copy de cada slide, ideia visual e legenda. Você aprova, e só então o design é criado.
            </p>
          </div>

          {DEMO ? (
            <div className="alert warn">
              Na demonstração, o botão de gerar fica desligado. Para ver um carrossel pronto, abra Projetos → "Ideias sem sistema".
            </div>
          ) : !sistema?.claude ? (
            <div className="alert warn">
              O Claude ainda não está conectado neste servidor. Configure a chave em Configurações para gerar conteúdo.
            </div>
          ) : null}
          {!marca.dna ? (
            <div className="alert warn">
              A marca ainda não tem DNA. Dá para criar assim, mas o texto vai sair genérico. Vale fazer a entrevista antes.
            </div>
          ) : null}

          <div className="card stack" style={{ gap: 16 }}>
            <label className="field">
              <span>Tema</span>
              <textarea
                className="input"
                style={{ fontFamily: "var(--serif)", fontSize: 22, lineHeight: 1.25, minHeight: 110 }}
                placeholder="Ex.: Por que seu Instagram não vende mesmo postando todo dia"
                value={req.tema}
                onChange={(e) => setReq({ ...req, tema: e.target.value })}
                autoFocus
              />
            </label>
            <div className="row" style={{ gap: 6 }}>
              {SUGESTOES.map((s) => (
                <button type="button" key={s} className="btn sm ghost" style={{ border: "1px solid var(--line)" }} onClick={() => setReq({ ...req, tema: s })}>
                  {s}
                </button>
              ))}
            </div>
            {marca.dna?.pilares.length ? (
              <div className="row" style={{ gap: 6 }}>
                <span className="hint">Pilares:</span>
                {marca.dna.pilares.map((p) => (
                  <span key={p.nome} className="chip">
                    {p.nome}
                  </span>
                ))}
              </div>
            ) : null}
            <label className="field">
              <span>Objetivo do post (opcional)</span>
              <input
                className="input"
                placeholder="Ex.: gerar salvamentos; levar para o direct; anunciar a turma nova"
                value={req.objetivo}
                onChange={(e) => setReq({ ...req, objetivo: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Observações (opcional)</span>
              <textarea
                className="input"
                placeholder="Algo que precisa estar no carrossel, um dado, um exemplo, um tom específico…"
                value={req.observacoes}
                onChange={(e) => setReq({ ...req, observacoes: e.target.value })}
              />
            </label>
          </div>
          {erro ? <div className="alert err">{erro}</div> : null}
        </div>

        <aside className="options card stack" style={{ gap: 18 }}>
          <StudioOptions value={req} onChange={setReq} refs={refs} onRefs={setRefs} />
          <button className="btn primary" disabled={enviando || req.tema.trim().length < 3 || !sistema?.claude} style={{ justifyContent: "center" }}>
            {enviando ? "Criando…" : "Escrever a estrutura"}
          </button>
          <span className="hint" style={{ textAlign: "center" }}>
            Nenhuma imagem é gerada até você aprovar a estrutura.
          </span>
        </aside>
      </form>
    </div>
  );
}
