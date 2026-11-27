import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { api, DEMO, type Brand } from "../api";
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
  const [formMarca, setFormMarca] = useState(false);
  const [nomeMarca, setNomeMarca] = useState("");
  const section = location.pathname.split("/")[1] ?? "";

  async function novaMarca() {
    const nome = nomeMarca.trim();
    if (nome.length < 2) return;
    setCriando(true);
    try {
      const brand = await api.post<Brand>("/api/marcas", { nome });
      atualizarMarca(brand);
      selecionarMarca(brand.id);
      setFormMarca(false);
      setNomeMarca("");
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
                id="marca-ativa"
                value={marca?.id ?? ""}
                onChange={(e) => {
                  if (e.target.value === "nova") setFormMarca(true);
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
          ) : !formMarca ? (
            <button className="btn primary" onClick={() => setFormMarca(true)}>
              + Criar primeira marca
            </button>
          ) : null}
          {formMarca ? (
            <form
              className="stack"
              style={{ gap: 6 }}
              onSubmit={(e) => {
                e.preventDefault();
                novaMarca();
              }}
            >
              <input
                id="nova-marca"
                className="input"
                autoFocus
                placeholder="Nome da marca (sua ou de cliente)"
                value={nomeMarca}
                onChange={(e) => setNomeMarca(e.target.value)}
              />
              <div className="row" style={{ gap: 6 }}>
                <button className="btn primary sm" disabled={criando || nomeMarca.trim().length < 2}>
                  Criar
                </button>
                <button type="button" className="btn ghost sm" onClick={() => setFormMarca(false)}>
                  Cancelar
                </button>
              </div>
            </form>
          ) : null}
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
        {DEMO ? (
          <div className="demo-bar">
            <b>Demonstração</b> com dados de exemplo. Navegue à vontade; as ações que usam o Claude (entrevista, gerar estrutura e design) ficam desligadas
            aqui e funcionam na instalação real.
          </div>
        ) : null}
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
