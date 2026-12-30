import { Subtitle } from "./Heading";
import { SlidersHorizontal, Search, Info, AlertTriangle } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { X, ChevronRight } from "lucide-react";
import {
  cache,
  date,
  kinds,
  min,
  money,
  pct,
  request,
  span,
  today,
  useData,
  type Category,
  type Entry,
  type Editor,
  type Goals,
  type Goal,
  type Kind,
  type Open,
} from "./api";

export function Lists({
  categories,
  category,
  open,
}: {
  categories: Category[];
  category: boolean;
  open: Open;
}) {
  const [q, set] = useSearchParams();
  const [expanded, expand] = useState(false);
  const navigate = useNavigate();
  const val = (key: string) => q.get(key) || "";
  const situacao = val("situacao") || "Ativas";
  const page = Math.max(1, Number(val("pagina")) || 1);
  const data = useData<{ total: number; itens: Entry[] }>(
    "lancamentos?" + q,
    false === category,
  );
  function filter(key: string, value: string) {
    const next = new URLSearchParams(q);
    if (key !== "pagina") next.delete("pagina");
    if (key === "natureza") next.delete("categoriaId");
    if (value) next.set(key, value);
    else next.delete(key);
    set(next, { replace: true });
  }
  const filtered = categories.filter(
    (c) => !val("natureza") || val("natureza") === c.natureza,
  );
  const visible = filtered.filter(
    (c) =>
      c.nome.toLowerCase().includes(val("busca").toLowerCase()) &&
      (situacao === "Todas" ||
        situacao === (c.arquivada ? "Arquivadas" : "Ativas")),
  );
  return (
    <>
      <Subtitle>
        {category
          ? "Organize rendas e despesas sem perder histórico ao arquivar"
          : (data.data?.total ?? "…") + " movimentos registrados"}
      </Subtitle>
      {val("voltar") && (
        <button onClick={() => navigate(-1)}>← Voltar ao relatório</button>
      )}
      <section
        className={"panel filters toolbar " + (expanded ? "expanded" : "")}
      >
        {" "}
        <button
          className="filterToggle"
          aria-label="Mais filtros"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <SlidersHorizontal />
        </button>
        {!category &&
          ["inicio", "fim"].map((k) => (
            <label key={k}>
              {k === "inicio" ? "Início" : "Fim"}
              <input
                type="date"
                min={min}
                value={val(k)}
                onChange={(e) => filter(k, e.target.value)}
              />
            </label>
          ))}
        <label className="kindFilter">
          Natureza
          <select
            value={val("natureza")}
            onChange={(e) => filter("natureza", e.target.value)}
          >
            <option value="">Todas</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {category ? (
          <label>
            Situação
            <select
              value={situacao}
              onChange={(e) => filter("situacao", e.target.value)}
            >
              <option>Todas</option>
              <option>Ativas</option>
              <option>Arquivadas</option>
            </select>
          </label>
        ) : (
          <label>
            Categoria
            <select
              value={val("categoriaId")}
              onChange={(e) => filter("categoriaId", e.target.value)}
            >
              <option value="">Todas</option>
              {filtered.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                  {c.arquivada ? " (arquivada)" : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="lookup">
          <span>{category ? "Buscar categoria" : "Busca"}</span>
          <Search />
          <input
            type="search"
            placeholder={category ? "Buscar categoria" : "Buscar lançamento"}
            value={val("busca")}
            onChange={(e) => filter("busca", e.target.value)}
          />
        </label>
        {q.size > 0 && <button onClick={() => set({})}>Limpar filtros</button>}
      </section>
      {data.error && !category && (
        <p role="alert">
          {data.error.message}{" "}
          <button onClick={() => data.refetch()}>Tentar novamente</button>
        </p>
      )}
      <section
        className={
          category ? "panel records categories" : "panel records entries"
        }
      >
        {category ? (
          <>
            <div className="row desktop">
              <b>Nome</b>
              <b>Natureza</b>
              <b>Descrição</b>
              <b>Situação</b>
              <b>Ações</b>
            </div>
            {visible.map((c) => (
              <div className="row" key={c.id}>
                <b>
                  {c.nome}
                  <small className="short">
                    {c.natureza} · {c.arquivada ? "Arquivada" : "Ativa"}
                  </small>
                </b>
                <span className={"badge " + c.natureza}>{c.natureza}</span>
                <span>{c.descricao || "—"}</span>
                <span className={c.arquivada ? "badge" : "badge Renda"}>
                  {c.arquivada ? "Arquivada" : "Ativa"}
                </span>
                <div className="actions">
                  <button
                    aria-label={"Editar " + c.nome}
                    onClick={() => open({ type: "categoria", item: c })}
                  >
                    Editar
                  </button>
                  {!c.arquivada && (
                    <button
                      className="full"
                      aria-label={"Arquivar " + c.nome}
                      onClick={() =>
                        open({ type: "categoria", item: c, archive: true })
                      }
                    >
                      Arquivar
                    </button>
                  )}
                </div>
              </div>
            ))}
            {!visible.length && <p>Nenhuma categoria encontrada.</p>}
          </>
        ) : (
          <>
            <div className="row desktop">
              <b>Data</b>
              <b>Categoria</b>
              <b>Contraparte</b>
              <b>Natureza</b>
              <b>Origem</b>
              <b>Valor</b>
              <b>Ações</b>
            </div>
            {data.data?.itens.map((i) => (
              <button
                className="row"
                key={i.id}
                onClick={() => open({ type: "lancamento", item: i })}
              >
                <span>{date(i.data)}</span>
                <b>
                  {categories.find((c) => c.id === i.categoriaId)?.nome}
                  <small className="short">
                    {[date(i.data), i.contraparte, i.origem]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </b>
                <span>{i.contraparte || "—"}</span>
                <span className={"badge " + i.natureza}>{i.natureza}</span>
                <span>{i.origem}</span>
                <strong className={i.natureza}>
                  {i.natureza === "Renda" ? "+ " : "− "}
                  {money(i.valorCentavos)}
                </strong>
                <span className="edit">Editar</span>
                <ChevronRight className="short" />
              </button>
            ))}
            {data.isLoading
              ? "Carregando…"
              : data.data?.total === 0
                ? "Nenhum lançamento encontrado."
                : null}
            <div className="line">
              <button
                disabled={page <= 1}
                onClick={() => filter("pagina", String(page - 1))}
              >
                Anterior
              </button>
              Página {page} de{" "}
              {Math.max(1, Math.ceil((data.data?.total ?? 0) / 50))} ·{" "}
              {data.data?.total ?? 0} lançamentos
              <button
                disabled={page * 50 >= (data.data?.total ?? 0)}
                onClick={() => filter("pagina", String(page + 1))}
              >
                Próxima
              </button>
            </div>
          </>
        )}
      </section>
    </>
  );
}

export function GoalsPage({ open }: { open: Open }) {
  const { data, error, refetch } = useData<Goals>("metas");
  if (!data)
    return error ? (
      <p role="alert">
        {error.message}
        <button onClick={() => refetch()}>Tentar novamente</button>
      </p>
    ) : (
      <p>Carregando…</p>
    );
  return (
    <>
      <Subtitle>
        <span className="full">Base histórica: {span(data.periodo)}</span>
        <span className="short">Mensal e projeção anual</span>
      </Subtitle>
      <p className="note full">
        <Info />A meta mensal também vale para consultas passadas. R$ 0,00 é
        diferente de “Sem meta”.
      </p>
      {data.mensal.parcial && (
        <p className="note">
          <AlertTriangle />
          Orçamento parcial · somente metas cadastradas entram no planejamento.
        </p>
      )}
      <div className="pair budgets">
        {[data.mensal, data.anual].map((v, i) => (
          <section className="panel" key={i}>
            <h2>
              {i ? "Projeção anual (12 meses)" : "Orçamento mensal planejado"}
            </h2>
            <div className="figures">
              {["Renda", "Despesas", "Economia", "Taxa"].map((label, j) => (
                <div key={label}>
                  {label}
                  {j === 2 && (
                    <span className="short"> ({pct(v.taxaEconomia)})</span>
                  )}
                  <strong>
                    {
                      [
                        money(v.renda),
                        money(v.despesas),
                        money(v.economia),
                        pct(v.taxaEconomia),
                      ][j]
                    }
                  </strong>
                </div>
              ))}
              {i === 0 && (
                <div className="short annualSaving">
                  Economia anual<strong>{money(data.anual.economia)}</strong>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
      {kinds.map((k) => (
        <section className="panel" key={k}>
          <h2>{k === "Despesa" ? "Despesas" : k}</h2>
          <div className="row goals desktop">
            <b>Categoria</b>
            <b>Total histórico</b>
            <b>Média mensal</b>
            <b>Meta mensal (R$)</b>
            <b>Projeção anual</b>
            <b>Ações</b>
          </div>
          {data.categorias
            .filter((c) => c.natureza === k)
            .map((c) => (
              <GoalRow
                key={c.categoriaId + ":" + c.versao}
                item={c}
                open={open}
              />
            ))}
        </section>
      ))}
    </>
  );
}

function GoalRow({ item, open }: { item: Goal; open: Open }) {
  const original =
    item.mensalCentavos == null
      ? ""
      : (item.mensalCentavos / 100).toFixed(2).replace(".", ",");
  const [draft, setDraft] = useState(original);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const amount = cents(draft);
  const changed = draft !== original;
  async function submit() {
    if (pending || !changed) return;
    if (!Number.isSafeInteger(amount)) {
      setError("Use um valor em reais com até duas casas decimais.");
      return;
    }
    setPending(true);
    try {
      await request("metas/" + item.categoriaId, "PUT", {
        versao: item.versao,
        mensalCentavos: amount,
      });
      setDraft((amount / 100).toFixed(2).replace(".", ","));
      await cache.invalidateQueries();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  }
  return (
    <form
      className="row goals"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <b>
        {item.nome}
        {item.arquivada ? " (arquivada)" : ""}
      </b>
      <span>{money(item.totalCentavos)}</span>
      <span>
        <small>Média histórica:</small>
        {money(item.mediaMensalCentavos)}
      </span>
      <label>
        <small>Meta mensal (R$)</small>
        <input
          aria-label={"Meta mensal de " + item.nome}
          disabled={pending}
          inputMode="decimal"
          value={draft}
          placeholder="Sem meta"
          onChange={(e) => {
            setDraft(e.target.value);
            setError("");
          }}
        />
      </label>
      <span>
        <small>Anual:</small>
        {money(
          changed
            ? Number.isFinite(amount)
              ? amount * 12
              : null
            : item.anualCentavos,
        )}
      </span>
      {changed ? (
        <button type="submit" disabled={pending}>
          {pending ? "Salvando…" : "Salvar"}
        </button>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={() => open({ type: "meta", item, clear: true })}
          hidden={item.mensalCentavos == null}
        >
          Limpar meta
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

function cents(value: string) {
  const raw = value
    .trim()
    .replace(/\.(?=\d{3}(?:\.|,|$))/g, "")
    .replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return NaN;
  return Math.round(Number(raw) * 100);
}
export function Edit({
  editor,
  categories,
  close,
}: {
  editor: Editor;
  categories: Category[];
  close: () => void;
}) {
  const cat = editor.type === "categoria" ? editor.item : undefined;
  const entry = editor.type === "lancamento" ? editor.item : undefined;
  const goal = editor.type === "meta" ? editor.item : undefined;
  const [kind, change] = useState<Kind>(editor.item?.natureza ?? "Despesa");
  const [amount, setAmount] = useState(
    ((goal?.mensalCentavos ?? entry?.valorCentavos ?? 0) / 100)
      .toFixed(2)
      .replace(".", ","),
  );
  const [confirm, ask] = useState(
    editor.type === "categoria" && editor.archive
      ? "Arquivar " +
          editor.item?.nome +
          " definitivamente? O histórico e as metas serão mantidos."
      : editor.type === "meta" && editor.clear
        ? "Limpar a meta de " +
          editor.item.nome +
          " inclusive nas consultas passadas?"
        : "",
  );
  const [error, fail] = useState("");
  const [busy, wait] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const retry = useRef({ payload: "", key: "" });
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  async function save(form: FormData) {
    if (busy) return;
    wait(true);
    fail("");
    const field = (name: string) => String(form.get(name) ?? "").trim();
    const versao = editor.item?.versao;
    try {
      if (goal) {
        const mensalCentavos = confirm ? null : cents(amount);
        if (mensalCentavos !== null && !Number.isSafeInteger(mensalCentavos))
          throw Error("Informe um valor válido em reais.");
        await request("metas/" + goal.categoriaId, "PUT", {
          versao,
          mensalCentavos,
        });
      } else if (confirm && entry)
        await request(
          "lancamentos/" + entry.id + "?versao=" + versao,
          "DELETE",
        );
      else {
        const path = editor.type === "categoria" ? "categorias" : "lancamentos";
        let body: object;
        if (confirm && cat) body = { versao, arquivada: true };
        else if (editor.type === "categoria") {
          const nome = field("nome");
          if (!nome) throw Error("Informe o nome.");
          if (
            categories.some(
              (c) =>
                c.id !== cat?.id &&
                c.natureza === kind &&
                c.nome.trim().toLowerCase() === nome.toLowerCase(),
            )
          )
            throw Error("Essa categoria já existe nesta natureza.");
          body = { nome, descricao: field("descricao") || null };
        } else {
          const valorCentavos = cents(amount);
          if (!Number.isSafeInteger(valorCentavos) || valorCentavos <= 0)
            throw Error(
              "Informe um valor positivo com até duas casas decimais.",
            );
          body = {
            valorCentavos,
            data: field("data"),
            categoriaId: field("categoriaId"),
            contraparte: field("contraparte") || null,
            observacao: field("observacao") || null,
          };
        }
        if (editor.item)
          await request(path + "/" + (cat ?? entry)!.id, "PATCH", {
            ...body,
            versao,
          });
        else {
          const payload = JSON.stringify(body) + kind;
          if (payload !== retry.current.payload)
            retry.current = { payload, key: crypto.randomUUID() };
          await request(
            path,
            "POST",
            { ...body, natureza: kind },
            retry.current.key,
          );
        }
      }
      await cache.invalidateQueries();
      close();
    } catch (err) {
      fail((err as Error).message);
      wait(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save(new FormData(e.currentTarget));
        }}
      >
        <div className="line">
          <h2 id="title">
            {goal
              ? "Meta · " + goal.nome
              : editor.item
                ? "Editar " + editor.type
                : editor.type === "categoria"
                  ? "Criar categoria"
                  : editor.type === "lancamento"
                    ? "Registrar " + kind.toLowerCase()
                    : "Novo lançamento"}
          </h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Fechar"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <fieldset className={editor.type} disabled={busy} hidden={!!confirm}>
          {!goal && (
            <div className="nature" role="group" aria-label="Natureza">
              {kinds.map((k) => (
                <button
                  key={k}
                  type="button"
                  disabled={!!editor.item}
                  aria-pressed={kind === k}
                  onClick={() => change(k)}
                >
                  {k}
                </button>
              ))}
            </div>
          )}
          {editor.type === "categoria" ? (
            <>
              <label>
                Nome
                <input required name="nome" defaultValue={cat?.nome} />
              </label>
              <label>
                Descrição
                <textarea
                  name="descricao"
                  defaultValue={cat?.descricao ?? ""}
                />
              </label>
            </>
          ) : (
            <>
              <label>
                {goal ? "Meta mensal" : "Valor"} (R$)
                <input
                  required
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  onFocus={(e) => e.target.select()}
                />
              </label>
              {goal ? (
                <p>
                  Projeção anual:{" "}
                  {money(
                    Number.isFinite(cents(amount)) ? cents(amount) * 12 : null,
                  )}
                  . A alteração também vale para consultas passadas.
                </p>
              ) : (
                <>
                  <label>
                    Data
                    <input
                      required
                      type="date"
                      min={min}
                      name="data"
                      defaultValue={entry?.data ?? today}
                    />
                  </label>
                  <label>
                    Categoria
                    <select
                      key={kind}
                      required
                      name="categoriaId"
                      defaultValue={entry?.categoriaId ?? ""}
                    >
                      <option value="">Selecione</option>
                      {categories
                        .filter(
                          (c) =>
                            c.natureza === kind &&
                            (!c.arquivada || c.id === entry?.categoriaId),
                        )
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nome}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    {kind === "Renda" ? "Quem pagou?" : "Para quem você pagou?"}
                    <input
                      name="contraparte"
                      defaultValue={entry?.contraparte ?? ""}
                    />
                  </label>
                  <label>
                    Observação
                    <textarea
                      name="observacao"
                      defaultValue={entry?.observacao ?? ""}
                    />
                  </label>
                  {entry && <small>Origem: {entry.origem}</small>}
                </>
              )}
            </>
          )}
        </fieldset>
        {confirm && <p>{confirm}</p>}
        {error && <p role="alert">{error}</p>}
        <div className="line">
          {confirm ? (
            <button type="button" disabled={busy} onClick={() => ask("")}>
              Voltar
            </button>
          ) : (
            editor.item &&
            !cat?.arquivada && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  ask(
                    entry
                      ? date(entry.data) +
                          " · " +
                          categories.find((c) => c.id === entry.categoriaId)
                            ?.nome +
                          " · " +
                          money(entry.valorCentavos) +
                          ". Cancelar este lançamento? Ele sairá dos totais."
                      : goal
                        ? "Limpar meta inclusive nas consultas passadas?"
                        : "Arquivar categoria de forma definitiva? Histórico e metas serão preservados.",
                  )
                }
              >
                {entry
                  ? "Cancelar lançamento"
                  : goal
                    ? "Limpar meta"
                    : "Arquivar"}
              </button>
            )
          )}
          <Button type="submit" formNoValidate={!!confirm} disabled={busy}>
            {busy
              ? "Salvando…"
              : confirm
                ? "Confirmar"
                : editor.type === "categoria"
                  ? "Salvar categoria"
                  : editor.type === "lancamento"
                    ? "Salvar lançamento"
                    : "Salvar meta"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
