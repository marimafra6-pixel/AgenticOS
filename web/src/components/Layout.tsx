import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, type Brand } from "../api";
import { useApp } from "../state";

const NAV = [
  {
    label: "Espaço",
    items: [
      { to: "/", label: "Visão geral", end: true },
      { to: "/marca", label: "Marca" },
    ],
  },
  {
    label: "Estratégia",
    items: [
      { to: "/radar", label: "Radar", tag: "em breve" },
      { to: "/pauta", label: "Pauta", tag: "em breve" },
      { to: "/calendario", label: "Calendário", tag: "em breve" },
    ],
  },
  {
    label: "Produção",
    items: [
      { to: "/estudio", label: "Estúdio" },
      { to: "/projetos", label: "Projetos" },
      { to: "/ghostwriters", label: "Ghostwriters" },
      { to: "/acervo", label: "Acervo", tag: "em breve" },
    ],
  },
];

const TITLES: Record<string, string> = {
  "": "Visão geral",
  marca: "Marca",
  estudio: "Estúdio",
  projetos: "Projetos",
  ghostwriters: "Ghostwriters",
  radar: "Radar",
  pauta: "Pauta",
  calendario: "Calendário",
  acervo: "Acervo",
  configuracoes: "Configurações",
};

export function Layout({ onLogout }: { onLogout: () => void }) {
  const { marcas, marca, selecionarMarca, atualizarMarca } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [criando, setCriando] = useState(false);
  const section = location.pathname.split("/")[1] ?? "";

  async function novaMarca() {
    const nome = window.prompt("Nome da nova marca (sua ou de um cliente):");
    if (!nome?.trim()) return;
    setCriando(true);
    try {
      const brand = await api.post<Brand>("/api/marcas", { nome });
      atualizarMarca(brand);
      selecionarMarca(brand.id);
      navigate("/marca");
    } finally {
      setCriando(false);
    }
  }

  async function sair() {
    await api.post("/api/auth/sair");
    onLogout();
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div>
          <div className="logo">
            <b>Agentic</b>
            <i>OS</i>
          </div>
          <small className="logo-sub" style={{ display: "block", color: "var(--faint)", fontSize: 10.5, letterSpacing: "0.14em", textTransform: "uppercase", paddingLeft: 8 }}>
            Estúdio de conteúdo
          </small>
        </div>

        <div className="stack" style={{ gap: 6 }}>
          <span className="nav-label">Marca ativa</span>
          {marcas.length ? (
            <div className="brand-switch">
              <span className="dot" style={{ background: marca?.kit.cores.primaria ?? "var(--accent)" }} />
              <select
                value={marca?.id ?? ""}
                onChange={(e) => {
                  if (e.target.value === "nova") novaMarca();
                  else selecionarMarca(Number(e.target.value));
                }}
              >
                {marcas.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
                <option value="nova">+ Nova marca</option>
              </select>
            </div>
          ) : (
            <button className="btn primary" onClick={novaMarca} disabled={criando}>
              + Criar primeira marca
            </button>
          )}
        </div>

        {NAV.map((group) => (
          <nav className="nav nav-group" key={group.label}>
            <span className="nav-label">{group.label}</span>
            {group.items.map((item) => (
              <NavLink key={item.to} to={item.to} end={"end" in item ? item.end : false}>
                <span>{item.label}</span>
                {"tag" in item && item.tag ? <span className="tag">{item.tag}</span> : null}
              </NavLink>
            ))}
          </nav>
        ))}

        <div className="sidebar-foot nav">
          <NavLink to="/configuracoes">Configurações</NavLink>
          <button className="btn ghost sm" onClick={sair} style={{ justifyContent: "flex-start" }}>
            Sair
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="crumb">
            {marca ? <>{marca.name} / </> : null}
            <b>{TITLES[section] ?? ""}</b>
          </div>
          <div className="row">
            {section !== "estudio" && marca ? (
              <button className="btn primary sm" onClick={() => navigate("/estudio")}>
                Novo carrossel
              </button>
            ) : null}
          </div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = (text: string) => {
    setMsg(text);
    window.setTimeout(() => setMsg(null), 2600);
  };
  const node = msg ? <div className="toast">{msg}</div> : null;
  return { show, node };
}

export function NeedBrand() {
  return (
    <div className="page">
      <h1 className="title">
        Comece pela <em>marca</em>
      </h1>
      <p className="lead">Crie a primeira marca no menu ao lado. Pode ser a sua ou a de um cliente: cada marca tem DNA, kit visual e projetos próprios.</p>
    </div>
  );
}
