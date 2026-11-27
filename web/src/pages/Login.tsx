import { useState, type FormEvent } from "react";
import { api, ApiError } from "../api";

export function Login({ configurado, onDone }: { configurado: boolean; onDone: () => void }) {
  const [senha, setSenha] = useState("");
  const [confirma, setConfirma] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!configurado && senha !== confirma) return setErro("As senhas não conferem.");
    setEnviando(true);
    try {
      await api.post(configurado ? "/api/auth/entrar" : "/api/auth/configurar", { senha });
      onDone();
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="login">
      <form className="box stack" onSubmit={submit} style={{ gap: 18 }}>
        <div>
          <h1>
            Agentic<i>OS</i>
          </h1>
          <p className="muted" style={{ margin: "4px 0 0" }}>
            {configurado ? "Entre para continuar." : "Primeiro acesso: crie a senha do painel."}
          </p>
        </div>
        <label className="field">
          <span>Senha</span>
          <input className="input" type="password" autoFocus value={senha} onChange={(e) => setSenha(e.target.value)} />
        </label>
        {!configurado ? (
          <label className="field">
            <span>Confirme a senha</span>
            <input className="input" type="password" value={confirma} onChange={(e) => setConfirma(e.target.value)} />
            <span className="hint">Mínimo de 8 caracteres.</span>
          </label>
        ) : null}
        {erro ? <div className="alert err">{erro}</div> : null}
        <button className="btn primary" disabled={enviando || !senha} style={{ justifyContent: "center" }}>
          {configurado ? "Entrar" : "Criar senha e entrar"}
        </button>
      </form>
    </div>
  );
}
