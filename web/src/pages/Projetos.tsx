import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, STATUS_LABEL, type Project } from "../api";
import { NeedBrand } from "../components/Layout";
import { useApp } from "../state";

export function Projetos() {
  const { marca } = useApp();
  const [lista, setLista] = useState<Project[] | null>(null);

  useEffect(() => {
    if (!marca) return;
    setLista(null);
    api.get<Project[]>(`/api/marcas/${marca.id}/projetos`).then(setLista).catch(() => setLista([]));
  }, [marca?.id]);

  if (!marca) return <NeedBrand />;

  return (
    <div className="page">
      <span className="eyebrow">Produção</span>
      <h1 className="title">Projetos</h1>
      <p className="lead">Todos os carrosséis de {marca.name}, do rascunho ao pronto para postar.</p>
      {lista === null ? (
        <div className="muted">Carregando…</div>
      ) : lista.length ? (
        <div className="stack" style={{ gap: 10 }}>
          {lista.map((p) => (
            <Link key={p.id} to={`/estudio/${p.id}`} className="list-item">
              <div className="thumb">{p.pngs[0] ? <img src={p.pngs[0]} alt="" /> : null}</div>
              <div>
                <div style={{ fontWeight: 500 }}>{p.title || p.request.tema}</div>
                <div className="muted small">
                  {p.request.paginas} páginas · atualizado em {new Date(p.updated_at.replace(" ", "T") + "Z").toLocaleString("pt-BR")}
                </div>
              </div>
              <span className={`pill ${p.status === "pronto" ? "ok" : p.status === "erro" ? "err" : "accent"}`}>{STATUS_LABEL[p.status]}</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty">
          Nenhum projeto ainda.{" "}
          <Link to="/estudio" style={{ color: "var(--accent)" }}>
            Criar um carrossel
          </Link>
        </div>
      )}
    </div>
  );
}
