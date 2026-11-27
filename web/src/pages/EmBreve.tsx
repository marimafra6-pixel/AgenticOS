export function EmBreve({ titulo, fase, texto }: { titulo: string; fase: string; texto: string }) {
  return (
    <div className="page">
      <span className="eyebrow">{fase} do plano</span>
      <h1 className="title">
        {titulo} <em>em breve</em>
      </h1>
      <p className="lead">{texto}</p>
      <div className="empty">Esta área entra numa das próximas fases de construção do AgenticOS.</div>
    </div>
  );
}
