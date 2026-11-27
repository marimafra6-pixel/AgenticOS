import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, STATUS_LABEL, type Project } from "../api";
import { NeedBrand } from "../components/Layout";
import { useApp } from "../state";

export function VisaoGeral() {
  const { marca, sistema } = useApp();
  const [projetos, setProjetos] = useState<Project[]>([]);

  useEffect(() => {
    if (!marca) return;
    api.get<Project[]>(`/api/marcas/${marca.id}/projetos`).then(setProjetos).catch(() => {});
  }, [marca?.id]);

  if (!marca) return <NeedBrand />;

  const prontos = projetos.filter((p) => p.status === "pronto").length;
  const passos = [
    { feito: Boolean(sistema?.claude), titulo: "Conectar o Claude", texto: "Chave da API configurada no servidor.", link: "/configuracoes" },
    { feito: Boolean(marca.dna), titulo: "Montar o DNA da marca", texto: "Entrevista guiada ou importação de um documento.", link: "/marca" },
    {
      feito: Boolean(marca.kit.handle || marca.kit.logo),
      titulo: "Ajustar o kit visual",
      texto: "Cores, fontes, @ e logo. É o que dá a cara da marca aos slides.",
      link: "/marca?aba=kit",
    },
    { feito: prontos > 0, titulo: "Criar o primeiro carrossel", texto: "Tema, opções, aprovação da estrutura e PNG pronto.", link: "/estudio" },
  ];

  return (
    <div className="page">
      <span className="eyebrow">Visão geral</span>
      <h1 className="title">
        {marca.name}, <em>bom te ver.</em>
      </h1>
      <p className="lead">
        Do DNA da marca ao post pronto: o AgenticOS escreve com a voz da marca, monta o design, avalia o resultado e só te entrega o que passou na régua.
      </p>

      <div className="grid c4" style={{ marginBottom: 24 }}>
        <div className="card stat">
          <span className="eyebrow">Carrosséis prontos</span>
          <b>{prontos}</b>
        </div>
        <div className="card stat">
          <span className="eyebrow">Em andamento</span>
          <b>{projetos.length - prontos}</b>
        </div>
        <div className="card stat">
          <span className="eyebrow">DNA</span>
          <b>{marca.dna ? "Pronto" : "Pendente"}</b>
        </div>
        <div className="card stat">
          <span className="eyebrow">Pilares de conteúdo</span>
          <b>{marca.dna?.pilares.length ?? 0}</b>
        </div>
      </div>

      <div className="grid c2">
        <div className="card">
          <h2 className="section">Primeiros passos</h2>
          {passos.map((p) => (
            <div key={p.titulo} className={`check ${p.feito ? "done" : ""}`}>
              <span className="mark">{p.feito ? "✓" : ""}</span>
              <div className="spacer">
                <Link to={p.link} style={{ textDecoration: "none", fontWeight: 500 }}>
                  {p.titulo}
                </Link>
                <div className="muted small">{p.texto}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="row between" style={{ marginBottom: 10 }}>
            <h2 className="section" style={{ margin: 0 }}>
              Recentes
            </h2>
            <Link to="/projetos" className="btn ghost sm">
              Ver todos
            </Link>
          </div>
          {projetos.length ? (
            <div className="stack" style={{ gap: 8 }}>
              {projetos.slice(0, 4).map((p) => (
                <Link key={p.id} to={`/estudio/${p.id}`} className="list-item">
                  <div className="thumb">{p.pngs[0] ? <img src={p.pngs[0]} alt="" /> : null}</div>
                  <div>
                    <div style={{ fontWeight: 500 }}>{p.title || p.request.tema}</div>
                    <div className="muted small">{p.request.paginas} páginas</div>
                  </div>
                  <span className={`pill ${p.status === "pronto" ? "ok" : p.status === "erro" ? "err" : "accent"}`}>
                    {STATUS_LABEL[p.status]}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty">
              Nenhum carrossel ainda.{" "}
              <Link to="/estudio" style={{ color: "var(--accent)" }}>
                Criar o primeiro
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
