import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
import { api, DEMO } from "./api";
import { AppProvider } from "./state";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { VisaoGeral } from "./pages/VisaoGeral";
import { Marca } from "./pages/Marca";
import { Estudio } from "./pages/Estudio";
import { Projeto } from "./pages/Projeto";
import { Projetos } from "./pages/Projetos";
import { Ghostwriters } from "./pages/Ghostwriters";
import { EmBreve } from "./pages/EmBreve";
import { Configuracoes } from "./pages/Configuracoes";
import "./styles.css";

type Auth = { configurado: boolean; logado: boolean };

function App() {
  const [auth, setAuth] = useState<Auth | null>(null);

  const check = () => api.get<Auth>("/api/auth/estado").then(setAuth).catch(() => setAuth({ configurado: true, logado: false }));

  useEffect(() => {
    check();
    const onLogout = () => setAuth((a) => (a ? { ...a, logado: false } : a));
    window.addEventListener("agenticos:logout", onLogout);
    return () => window.removeEventListener("agenticos:logout", onLogout);
  }, []);

  if (!auth) return <div className="boot" />;
  if (!auth.logado) return <Login configurado={auth.configurado} onDone={check} />;

  return (
    <AppProvider>
      <Routes>
        <Route element={<Layout onLogout={check} />}>
          <Route index element={<VisaoGeral />} />
          <Route path="marca" element={<Marca />} />
          <Route path="estudio" element={<Estudio />} />
          <Route path="estudio/:id" element={<Projeto />} />
          <Route path="projetos" element={<Projetos />} />
          <Route path="ghostwriters" element={<Ghostwriters />} />
          <Route
            path="pauta"
            element={<EmBreve titulo="Pauta" fase="Fase 5" texto="Linha editorial e sugestões de posts do mês a partir do DNA, do Radar e do calendário comercial. Você aprova, descarta ou pede outra, e o que for aprovado vai direto para o Estúdio." />}
          />
          <Route
            path="radar"
            element={<EmBreve titulo="Radar" fase="Fase 5" texto="Concorrentes e referências cadastrados por marca, tendências do nicho e oportunidades com o porquê de agora e o ângulo sugerido para a sua marca." />}
          />
          <Route
            path="acervo"
            element={<EmBreve titulo="Acervo" fase="Fase 4" texto="Inspirações, modelos, layouts e mídias. O que você salva aqui ensina o sistema o seu gosto: mesmo um pedido simples passa a sair no seu estilo." />}
          />
          <Route
            path="calendario"
            element={<EmBreve titulo="Calendário" fase="Fase 7" texto="Calendário editorial com cada post da ideia à publicação, métricas e calendário comercial." />}
          />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AppProvider>
  );
}

// No link de demonstração não há servidor nem URLs próprias: a navegação fica em memória.
const Router = DEMO ? MemoryRouter : BrowserRouter;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
);
