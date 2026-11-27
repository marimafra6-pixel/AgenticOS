import { useRef, useState } from "react";
import { api, ApiError, type Fidelity, type ProjectRequest } from "../api";
import { useApp } from "../state";

export const FIDELIDADE: { id: Fidelity; nome: string; resumo: string }[] = [
  { id: "baixa", nome: "Baixa", resumo: "Seu padrão, com 2 ou 3 empréstimos da referência." },
  { id: "media", nome: "Média", resumo: "A estrutura dela, a sua pele." },
  { id: "alta", nome: "Alta", resumo: "Mesma família visual; conteúdo seu." },
];

type Ref = { caminho: string; url: string };

export function StudioOptions({
  value,
  onChange,
  refs,
  onRefs,
}: {
  value: ProjectRequest;
  onChange: (v: ProjectRequest) => void;
  refs: Ref[];
  onRefs: (r: Ref[]) => void;
}) {
  const { sistema, marca } = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function upload(files: FileList | File[]) {
    if (!marca) return;
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    const form = new FormData();
    list.slice(0, 8).forEach((f) => form.append("refs", f));
    setEnviando(true);
    setErro(null);
    try {
      const r = await api.upload<{ referencias: Ref[] }>(`/api/marcas/${marca.id}/referencias`, form);
      const next = [...refs, ...r.referencias].slice(0, 8);
      onRefs(next);
      onChange({ ...value, referencias: next.map((x) => x.caminho) });
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Erro ao enviar.");
    } finally {
      setEnviando(false);
    }
  }

  function remover(caminho: string) {
    const next = refs.filter((r) => r.caminho !== caminho);
    onRefs(next);
    onChange({ ...value, referencias: next.map((x) => x.caminho) });
  }

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="field">
        <span className="eyebrow">Ghostwriter</span>
        <div className="gw-grid" style={{ marginTop: 8 }}>
          {(sistema?.ghostwriters ?? []).map((g) => (
            <button
              type="button"
              key={g.id}
              className={`gw ${value.ghostwriter === g.id ? "on" : ""}`}
              onClick={() => onChange({ ...value, ghostwriter: g.id })}
              title={g.quando_usar}
            >
              <b>{g.nome}</b>
              <span>{g.efeito}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid c2">
        <label className="field">
          <span>Páginas</span>
          <select className="input" value={value.paginas} onChange={(e) => onChange({ ...value, paginas: Number(e.target.value) })}>
            {Array.from({ length: 10 }, (_, i) => i + 3).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Imagens geradas</span>
          <select
            className="input"
            value={value.usar_imagens ? "sim" : "nao"}
            onChange={(e) => onChange({ ...value, usar_imagens: e.target.value === "sim" })}
          >
            <option value="nao">Não</option>
            <option value="sim" disabled={!sistema?.higgsfield}>
              {sistema?.higgsfield ? "Sim (Higgsfield)" : "Sim (conectar)"}
            </option>
          </select>
        </label>
      </div>

      <div className="field">
        <span className="eyebrow">Referências</span>
        <div
          className={`dropzone ${over ? "over" : ""}`}
          style={{ marginTop: 8 }}
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            upload(e.dataTransfer.files);
          }}
        >
          {enviando ? "Enviando…" : "Arraste prints de carrosséis que você admira, ou clique para escolher"}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
        {refs.length ? (
          <div className="refs" style={{ marginTop: 10 }}>
            {refs.map((r) => (
              <div key={r.caminho} className="ref">
                <img src={r.url} alt="" />
                <button type="button" onClick={() => remover(r.caminho)} aria-label="Remover">
                  ×
                </button>
              </div>
            ))}
          </div>
        ) : null}
        {erro ? <div className="alert err small" style={{ marginTop: 8 }}>{erro}</div> : null}
      </div>

      <div className="field" style={{ opacity: refs.length ? 1 : 0.5 }}>
        <span className="eyebrow">Fidelidade à referência</span>
        <div className="fid" style={{ marginTop: 8 }}>
          {FIDELIDADE.map((f) => (
            <button
              type="button"
              key={f.id}
              className={value.fidelidade === f.id ? "on" : ""}
              onClick={() => onChange({ ...value, fidelidade: f.id })}
              disabled={!refs.length}
            >
              <b>{f.nome}</b>
              <span>{f.resumo}</span>
            </button>
          ))}
        </div>
        {!refs.length ? <span className="hint" style={{ marginTop: 6 }}>Ativa quando houver referência.</span> : null}
      </div>
    </div>
  );
}
