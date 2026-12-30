import { useState, useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, NavLink, Routes, Route, Navigate } from "react-router";
import {
  Wallet,
  LayoutDashboard,
  ReceiptText,
  Target,
  ArrowLeftRight,
  Shapes,
  LogOut,
  Plus,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  cache,
  authKey,
  request,
  useData,
  type Category,
  type Editor,
} from "./api";
import { Lists, Edit, GoalsPage } from "./Records";
import Reports from "./Reports";

function Channel() {
  const history = useData<{
    codigo: string;
    texto: string;
    estado: string;
    retorno?: { texto: string; estado: string };
  }[]>("whatsapp");
  return (
    <>
      <button onClick={() => history.refetch()}>Atualizar</button>
      {history.error && <p>{history.error.message}</p>}
      {history.data?.length === 0 && <p>Sem mensagens.</p>}
      {history.data?.map((m) => (
        <article key={m.codigo}>
          <strong>{m.estado} · #{m.codigo}</strong>
          <p>{m.texto}</p>
          {m.retorno && <p>{m.retorno.estado} · {m.retorno.texto}</p>}
        </article>
      ))}
    </>
  );
}
import "./finance.css";
import { HeaderSlot } from "./headerSlot";

const pages = [
  { path: "/", name: "Resumo", icon: LayoutDashboard },
  { path: "/lancamentos", name: "Lançamentos", icon: ReceiptText },
  { path: "/metas", name: "Metas", icon: Target },
  { path: "/comparacoes", name: "Comparações", icon: ArrowLeftRight },
  { path: "/categorias", name: "Categorias", icon: Shapes },
];
function Login({ enter, expired }: { enter: () => void; expired: boolean }) {
  const [visible, show] = useState(false);
  const [error, fail] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <main className="login">
      <div>
        <div className="logo">
          <Wallet />
        </div>
        <h1>Controle Financeiro</h1>
        <p>
          <span className="full">Acesso individual · Titular único</span>
          <span className="short">Acesso rápido para registro no celular</span>
        </p>
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const chave = new FormData(e.currentTarget).get("chave");
            setBusy(true);
            try {
              const { accessToken } = await request<{ accessToken: string }>(
                "sessao",
                "POST",
                { chave },
              );
              if (!accessToken) throw Error("Resposta de sessão inválida.");
              sessionStorage.setItem(authKey, accessToken);
              enter();
            } catch (err) {
              fail((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {expired && (
            <p role="alert">
              Sua sessão expirou. Entre novamente para continuar.
            </p>
          )}
          <label htmlFor="access">Chave de acesso</label>
          <div className="password">
            <input
              required
              id="access"
              name="chave"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
            />

            <button
              aria-label={visible ? "Ocultar chave" : "Mostrar chave"}
              type="button"
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <small className="full">
            Titular único cadastrado. Autenticação por chave de acesso.
          </small>
          <Button disabled={busy} type="submit">
            {busy ? "Entrando…" : "Entrar"}
          </Button>
        </form>
      </div>
    </main>
  );
}
function Dashboard({ logout }: { logout: () => void }) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const cats = useData<Category[]>("categorias?incluirArquivadas=true");
  const [editor, open] = useState<Editor>();
  return (
    <>
      <aside>
        <div className="brand">
          <div className="logo">
            <Wallet />
          </div>
          <div>
            Controle Financeiro<small>Titular único</small>
          </div>
        </div>
        <nav aria-label="Navegação principal">
          {pages.map(({ path, name, icon: Icon }) => (
            <NavLink key={path} to={path}>
              <Icon />
              <span className="full">{name}</span>
              <span className="short">
                {name === "Lançamentos"
                  ? "Lançam."
                  : name === "Comparações"
                    ? "Compar."
                    : name === "Categorias"
                      ? "Categ."
                      : name}
              </span>
            </NavLink>
          ))}
        </nav>
        <footer>
          Fuso: America/Sao_Paulo
          <button onClick={logout}>
            <LogOut /> Encerrar sessão
          </button>
        </footer>
      </aside>
      <HeaderSlot.Provider value={slot}>
        <main className="workspace">
          <Routes>
            {pages.map(({ path, name }) => {
              const category = path === "/categorias";
              return (
                <Route
                  path={path}
                  key={path}
                  element={
                    <>
                      <header data-page={path.slice(1) || "resumo"}>
                        <div className="heading">
                          <h1>{name}</h1>
                          <div ref={setSlot} className="subtitle" />
                        </div>
                        <button
                          className="mobile"
                          aria-label="Encerrar sessão"
                          onClick={logout}
                        >
                          <LogOut />
                        </button>
                        <Button
                          className="create"
                          onClick={() =>
                            open({
                              type: category ? "categoria" : "lancamento",
                            })
                          }
                        >
                          <Plus />
                          <span className="full">
                            {category ? "Criar categoria" : "Novo lançamento"}
                          </span>
                          <span className="short">
                            {category
                              ? "Criar"
                              : path === "/lancamentos"
                                ? "Novo"
                                : "Novo lançamento"}
                          </span>
                        </Button>
                      </header>
                      {cats.error ? (
                        <p role="alert">
                          {cats.error.message}{" "}
                          <button onClick={() => cats.refetch()}>
                            Tentar novamente
                          </button>
                        </p>
                      ) : !cats.data ? (
                        <p>Carregando…</p>
                      ) : category || path === "/lancamentos" ? (
                        <Lists
                          key={path}
                          categories={cats.data}
                          category={category}
                          open={open}
                        />
                      ) : path === "/metas" ? (
                        <GoalsPage open={open} />
                      ) : (
                        <Reports
                          key={path}
                          compare={path === "/comparacoes"}
                          categories={cats.data}
                        />
                      )}
                    </>
                  }
                />
              );
            })}
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
          <details className="channel">
            <summary>WhatsApp · mensagens e entregas</summary>
            <Channel />
          </details>
        </main>
      </HeaderSlot.Provider>
      {editor && (
        <Edit
          editor={editor}
          categories={cats.data ?? []}
          close={() => open(undefined)}
        />
      )}
    </>
  );
}
export default function App() {
  const [session, setSession] = useState(
    sessionStorage.getItem(authKey) ? "active" : "login",
  );
  function leave(expired = false) {
    sessionStorage.removeItem(authKey);
    cache.clear();
    setSession(expired ? "expired" : "login");
  }
  useEffect(() => {
    const expire = () => leave(true);
    window.addEventListener("expired", expire);
    return () => window.removeEventListener("expired", expire);
  }, []);
  return (
    <QueryClientProvider client={cache}>
      <HashRouter>
        {session === "active" ? (
          <Dashboard
            logout={() => {
              leave();
              location.hash = "/";
            }}
          />
        ) : (
          <Login
            expired={session === "expired"}
            enter={() => setSession("active")}
          />
        )}
      </HashRouter>
    </QueryClientProvider>
  );
}
