import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api, type Brand, type Sistema } from "./api";

type AppState = {
  sistema: Sistema | null;
  marcas: Brand[];
  marca: Brand | null;
  selecionarMarca: (id: number) => void;
  recarregarMarcas: () => Promise<Brand[]>;
  atualizarMarca: (brand: Brand) => void;
};

const Ctx = createContext<AppState | null>(null);
const KEY = "agenticos:marca";

function readSaved(): number | null {
  try {
    const v = localStorage.getItem(KEY);
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [sistema, setSistema] = useState<Sistema | null>(null);
  const [marcas, setMarcas] = useState<Brand[]>([]);
  const [marcaId, setMarcaId] = useState<number | null>(readSaved);

  const recarregarMarcas = useCallback(async () => {
    const list = await api.get<Brand[]>("/api/marcas");
    setMarcas(list);
    return list;
  }, []);

  useEffect(() => {
    api.get<Sistema>("/api/sistema").then(setSistema).catch(() => {});
    recarregarMarcas().catch(() => {});
  }, [recarregarMarcas]);

  const selecionarMarca = useCallback((id: number) => {
    setMarcaId(id);
    try {
      localStorage.setItem(KEY, String(id));
    } catch {
      /* ignora */
    }
  }, []);

  const atualizarMarca = useCallback((brand: Brand) => {
    setMarcas((list) => {
      const exists = list.some((b) => b.id === brand.id);
      return exists ? list.map((b) => (b.id === brand.id ? brand : b)) : [...list, brand];
    });
  }, []);

  const marca = marcas.find((b) => b.id === marcaId) ?? marcas[0] ?? null;

  return (
    <Ctx.Provider value={{ sistema, marcas, marca, selecionarMarca, recarregarMarcas, atualizarMarca }}>
      {children}
    </Ctx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp fora do AppProvider");
  return ctx;
}
