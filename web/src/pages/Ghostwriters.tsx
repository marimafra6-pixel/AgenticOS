import { useState } from "react";
import { useApp } from "../state";

export function Ghostwriters() {
  const { sistema, marca } = useApp();
  const lista = sistema?.ghostwriters ?? [];
  const [sel, setSel] = useState("automatico");
  const g = lista.find((x) => x.id === sel) ?? lista[0];

  return (
    <div className="page">
      <span className="eyebrow">Produção</span>
      <h1 className="title">Ghostwriters</h1>
      <p className="lead">
        Seis maneiras de construir uma ideia. O ghostwriter decide a forma; o DNA {marca ? `de ${marca.name}` : "da marca"} decide as palavras, o ritmo e o que
        nunca dizer. Escolha pelo efeito que você quer no leitor.
      </p>
      {g ? (
        <div className="gw-page">
          <div className="gw-list stack" style={{ gap: 4 }}>
            {lista.map((x) => (
              <button key={x.id} className={x.id === sel ? "on" : ""} onClick={() => setSel(x.id)}>
                <b>{x.nome}</b>
                <span>{x.efeito}</span>
              </button>
            ))}
          </div>
          <div className="card">
            <h2 className="title" style={{ fontSize: 38 }}>
              {g.nome}
            </h2>
            <p style={{ fontSize: 16, marginTop: 0 }}>{g.efeito}</p>
            <hr className="sep" />
            <div className="grid c2">
              <div>
                <div className="eyebrow">Funciona bem para</div>
                <p>{g.quando_usar}</p>
              </div>
              <div>
                <div className="eyebrow">Como constrói o texto</div>
                <p>{g.como_constroi}</p>
              </div>
            </div>
            <div className="alert" style={{ marginTop: 8 }}>
              O estilo escolhido no Estúdio vale para a estrutura, a revisão e a legenda.
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
