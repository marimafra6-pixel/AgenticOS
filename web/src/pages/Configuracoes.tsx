import { useApp } from "../state";

export function Configuracoes() {
  const { sistema } = useApp();
  if (!sistema) return <div className="page muted">Carregando…</div>;
  const itens = [
    {
      nome: "Claude",
      ok: sistema.claude,
      texto: sistema.claude ? `Conectado · modelo ${sistema.modelo}` : "Defina ANTHROPIC_API_KEY no arquivo .env do servidor e reinicie.",
    },
    {
      nome: "Higgsfield",
      ok: sistema.higgsfield,
      texto: sistema.higgsfield
        ? "Conectado · imagens geradas com os créditos da conta"
        : "Defina HIGGSFIELD_API_KEY e HIGGSFIELD_API_SECRET no .env (fase de imagens).",
    },
    { nome: "Renderização", ok: true, texto: "Playwright + Chromium: HTML → PNG 1080 × 1350 e PDF." },
  ];
  return (
    <div className="page">
      <span className="eyebrow">Sistema</span>
      <h1 className="title">Configurações</h1>
      <p className="lead">Integrações deste servidor. As chaves ficam no arquivo .env da instalação e nunca aparecem no painel.</p>
      <div className="stack" style={{ gap: 10 }}>
        {itens.map((i) => (
          <div key={i.nome} className="card row between">
            <div>
              <b>{i.nome}</b>
              <div className="muted small">{i.texto}</div>
            </div>
            <span className={`pill ${i.ok ? "ok" : "warn"}`}>{i.ok ? "Ativo" : "Pendente"}</span>
          </div>
        ))}
      </div>
      <p className="hint" style={{ marginTop: 18 }}>AgenticOS {sistema.versao}</p>
    </div>
  );
}
