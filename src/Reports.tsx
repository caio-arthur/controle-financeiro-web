import { Subtitle } from "./Heading";
import { ArrowDown, ArrowUp, PiggyBank, PieChart } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

import {
  kinds,
  min,
  money,
  params,
  pct,
  span,
  useData,
  type Category,
  type Change,
  type Kind,
  type Period,
  type Report,
} from "./api";

const options = {
  ultimoMes: "Último mês com movimento",
  3: "Últimos 3 meses",
  6: "Últimos 6 meses",
  12: "Últimos 12 meses",
  ano: "Acumulado do ano",
  historico: "Todo o histórico",
  livre: "Datas livres",
};
const labels = { renda: "Renda", despesas: "Despesas", economia: "Economia" };
const keys = ["renda", "despesas", "economia"] as const;
function moves(p: Period, categoriaId = "", natureza = "") {
  return (
    "/lancamentos?" +
    params({ inicio: p.inicio, fim: p.fim, categoriaId, natureza, voltar: "1" })
  );
}
function deviation(d: Change, ceiling = false) {
  if (d.diferenca == null) return "—";
  return (
    <span
      className={d.favoravel == null ? "" : d.favoravel ? "Renda" : "Despesa"}
    >
      {ceiling && d.diferenca > 0
        ? money(d.diferenca) + " acima do teto"
        : (d.diferenca > 0 ? "+" : "") + money(d.diferenca)}{" "}
      · {pct(d.variacaoRelativa)}
      {d.favoravel != null && (
        <small>{d.favoravel ? "Favorável" : "Desfavorável"}</small>
      )}
    </span>
  );
}
export default function Reports({
  compare,
  categories,
}: {
  compare: boolean;
  categories: Category[];
}) {
  const [q, set] = useSearchParams();
  const history = compare && q.get("modo") !== "metas";
  const period = q.get("periodo") || "ultimoMes";
  const [kind, choose] = useState<Kind>("Despesa");
  const [search, find] = useState("");
  const expenses = categories.filter((c) => c.natureza === "Despesa");
  const selected =
    expenses.find((c) => c.id === q.get("despesa")) ?? expenses[0];
  const manual = period === "livre";
  const fields = history
    ? ["inicio1", "fim1", "inicio2", "fim2"]
    : ["inicio", "fim"];
  const dates = Object.fromEntries(fields.map((k) => [k, q.get(k) || ""]));
  const valid =
    !manual ||
    fields.every(
      (k) =>
        dates[k] >= min &&
        (!k.startsWith("fim") || dates[k] >= dates[k.replace("fim", "inicio")]),
    );
  function update(key: string, value: string) {
    const next = new URLSearchParams(q);
    next.set(key, value);
    if (key === "modo" && period === "historico") next.delete("periodo");
    set(next, { replace: true });
  }
  const filters = manual
    ? dates
    : {
        periodo:
          period === "ultimoAno"
            ? "ultimoMes"
            : /^\d+$/.test(period)
              ? period + "meses"
              : period,
        compararCom: history && period === "ultimoAno" ? "anoAnterior" : "",
      };
  const route = history ? "historico" : compare ? "metas" : "resumo";
  const report = useData<Report>(
    "relatorios/" +
      route +
      "?" +
      params({
        ...filters,
        categoriaDespesaId: compare ? "" : (selected?.id ?? ""),
      }),
    valid,
  );
  const r = valid ? report.data : undefined;
  const media = q.get("media") === "sim";
  const indicators = media ? r?.medias : r?.totais;
  const current = r?.resumo.periodo;
  const seriesMax = Math.max(
    1,
    ...(r?.serieMensal ?? []).flatMap((v) => [
      v.total.renda ?? 0,
      v.total.despesas ?? 0,
    ]),
  );

  return (
    <>
      {compare && (
        <div className="switches">
          <div className="tabs mode">
            <button
              aria-pressed={history}
              onClick={() => update("modo", "historico")}
            >
              Histórico
            </button>
            <button
              aria-pressed={!history}
              onClick={() => update("modo", "metas")}
            >
              Realizado × metas
            </button>
          </div>
          <div className="tabs scale">
            <button
              aria-pressed={!media}
              onClick={() => update("media", "nao")}
            >
              Totais
            </button>
            <button aria-pressed={media} onClick={() => update("media", "sim")}>
              Médias mensais
            </button>
          </div>
        </div>
      )}
      <Subtitle>
        {current && (
          <span>
            {compare ? (
              history ? (
                "Atual: "
              ) : (
                ""
              )
            ) : (
              <span className="full">Período efetivo: </span>
            )}
            {compare ? (
              span(current)
            ) : (
              <>
                <span className="full">{span(current)}</span>
                <span className="short">
                  {current.inicio.split("-").reverse().join("/")} –{" "}
                  {current.fim.split("-").reverse().join("/")}
                </span>
              </>
            )}
            {history && (
              <small>
                Referência:{" "}
                {r.base ? span(r.base.periodo) : "Base indisponível"}
              </small>
            )}
          </span>
        )}
        <div className="controls">
          <select
            aria-label="Selecionar período"
            value={period}
            onChange={(e) => update("periodo", e.target.value)}
          >
            {Object.entries(options)
              .filter(([k]) => !history || k !== "historico")
              .map(([k, name]) => (
                <option key={k} value={k}>
                  {history && k === "ultimoMes"
                    ? "Último mês × mês anterior"
                    : name}
                </option>
              ))}
            {history && (
              <option value="ultimoAno">
                Último mês × mesmo mês do ano anterior
              </option>
            )}
          </select>
        </div>
      </Subtitle>
      {manual && (
        <section className="filters panel">
          {fields.map((k) => (
            <label key={k}>
              {k.startsWith("fim") ? "Fim" : "Início"}{" "}
              {k.slice(3).replace("cio", "")}
              <input
                type="date"
                min={min}
                value={dates[k]}
                onChange={(e) => update(k, e.target.value)}
              />
            </label>
          ))}
        </section>
      )}
      {!valid ? (
        <p>Preencha os intervalos em ordem a partir de 01/01/2027.</p>
      ) : report.error ? (
        <p role="alert">
          {report.error.message}{" "}
          <button onClick={() => report.refetch()}>Tentar novamente</button>
        </p>
      ) : !r || !current || !indicators ? (
        <p>Carregando…</p>
      ) : (
        <>
          {compare && r.planejado?.parcial && (
            <p className="note">Orçamento parcial · há categorias sem meta.</p>
          )}
          {compare ? (
            <>
              {!history && (
                <p>
                  Planejado = meta mensal × {media ? 1 : current.meses} mês(es).
                  Cada média usa a duração do próprio intervalo.
                </p>
              )}
              <div className="stats compareStats">
                {keys.map((k) => (
                  <article className="panel" key={k}>
                    <b>{labels[k]}</b>
                    <strong>{money(indicators[k].atual)}</strong>
                    {deviation(indicators[k], !history && k === "despesas")}
                  </article>
                ))}
                <article className="panel">
                  <b>Taxa de economia</b>
                  <strong>
                    {pct(r.resumo.total.taxaEconomia)}
                  </strong>Referência:{" "}
                  {pct((r.base?.total ?? r.planejado)?.taxaEconomia)}
                </article>
              </div>
              <details className="panel summaryIndicators">
                <summary>Indicadores por período</summary>
                {keys.map((k) => (
                  <div key={k} className="row comparison">
                    <b>{labels[k]}</b>
                    <Link
                      to={moves(
                        current,
                        "",
                        k === "economia"
                          ? ""
                          : k === "renda"
                            ? "Renda"
                            : "Despesa",
                      )}
                    >
                      <small>Realizado</small>
                      {money(indicators[k].atual)}
                    </Link>
                    <span>
                      <small>{history ? "Referência" : "Planejado"}</small>
                      {money(indicators[k].base)}
                    </span>
                    <div>
                      <small>Diferença</small>
                      {deviation(indicators[k], !history && k === "despesas")}
                    </div>
                  </div>
                ))}
                <div className="line">
                  Taxa de economia{" "}
                  <strong>
                    {pct(r.resumo.total.taxaEconomia)} ×{" "}
                    {pct((r.base?.total ?? r.planejado)?.taxaEconomia)} ·{" "}
                    {indicators.diferencaTaxaEconomiaPp == null
                      ? "—"
                      : indicators.diferencaTaxaEconomiaPp
                          .toFixed(2)
                          .replace(".", ",") + " p.p."}
                  </strong>
                </div>
              </details>
              {kinds.map((k) => (
                <section className="panel byType" key={k}>
                  <h2>{k === "Despesa" ? "Despesas" : k}</h2>
                  <div className="row comparison desktop">
                    <b>Categoria</b>
                    <b>Realizado</b>
                    <b>{history ? "Referência" : "Meta"}</b>
                    <b>Diferença</b>
                  </div>
                  {r.categorias
                    .filter((c) => c.natureza === k)
                    .sort(
                      (a, b) =>
                        Number(b.total.favoravel === false) -
                        Number(a.total.favoravel === false),
                    )
                    .map((c) => {
                      const d = media ? c.mediaMensal : c.total;
                      return (
                        <div key={c.categoriaId} className="row comparison">
                          <b>
                            {c.nome}
                            {c.arquivada ? " (arquivada)" : ""}
                          </b>
                          <Link to={moves(current, c.categoriaId)}>
                            <small>
                              {history
                                ? current.inicio.slice(0, 7)
                                : "Realizado"}
                            </small>
                            {money(d.atual)}
                          </Link>
                          <div>
                            <small>
                              {history
                                ? (r.base?.periodo.inicio.slice(0, 7) ??
                                  "Referência")
                                : "Meta"}
                            </small>
                            {r.base ? (
                              <Link to={moves(r.base.periodo, c.categoriaId)}>
                                {money(d.base)}
                              </Link>
                            ) : (
                              money(d.base)
                            )}
                          </div>
                          <div>
                            <small>Diferença</small>
                            {deviation(d, !history && k === "Despesa")}
                          </div>
                        </div>
                      );
                    })}
                </section>
              ))}
            </>
          ) : (
            <>
              <div className="stats">
                {keys.map((k, i) => {
                  const Icon = [ArrowDown, ArrowUp, PiggyBank][i];
                  return (
                    <Link
                      key={k}
                      className="panel"
                      to={moves(current, "", ["Renda", "Despesa", ""][i])}
                    >
                      <b>
                        <Icon />
                        <span className="full">
                          {
                            [
                              "Quanto entrou (Renda)",
                              "Quanto saiu (Despesas)",
                              "Quanto sobrou (Economia)",
                            ][i]
                          }
                        </span>
                        <span className="short">
                          {
                            [
                              "Entrou (Renda)",
                              "Saiu (Despesas)",
                              "Sobrou (Economia)",
                            ][i]
                          }
                        </span>
                      </b>
                      <strong className={["Renda", "Despesa", ""][i]}>
                        {money(r.totais[k].atual)}
                      </strong>
                      <small className={i === 2 ? "" : "full"}>
                        {i === 2
                          ? "Taxa de economia: " +
                            pct(r.resumo.total.taxaEconomia)
                          : "Média: " + money(r.medias[k].atual) + "/mês"}
                      </small>
                    </Link>
                  );
                })}
                <article className="panel">
                  <b>
                    <PieChart />
                    Comprometimento<span className="full"> da renda</span>
                  </b>
                  <strong>{pct(r.resumo.total.comprometimento)}</strong>
                  <small className="full">Fluxo sem saldo inicial</small>
                  <small className="short">da renda</small>
                </article>
              </div>
              <div className="pair charts">
                <section className="panel waterfall">
                  <h2>Cascata do resultado</h2>
                  <p>Renda menos despesas resulta na economia do período.</p>
                  {keys.map((k) => {
                    const v = r.totais[k].atual;
                    const max = Math.max(
                      1,
                      r.totais.renda.atual,
                      r.totais.despesas.atual,
                    );
                    return (
                      <div className="step" key={k}>
                        <div className="line">
                          {k === "economia" ? "Economia líquida" : labels[k]}
                          <b
                            className={
                              k === "renda"
                                ? "Renda"
                                : k === "despesas"
                                  ? "Despesa"
                                  : ""
                            }
                          >
                            {k === "renda"
                              ? "+ "
                              : k === "despesas"
                                ? "− "
                                : ""}
                            {money(v)}
                          </b>
                        </div>
                        <div className="track">
                          <div
                            className={k}
                            style={{
                              width: (Math.abs(v) / max) * 100 + "%",
                              marginLeft:
                                k === "despesas"
                                  ? (Math.max(0, r.totais.economia.atual) /
                                      max) *
                                      100 +
                                    "%"
                                  : 0,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                  <small>
                    Economia é o fluxo do período, sem saldo inicial.
                  </small>
                </section>
                <section className="panel">
                  <h2>Evolução mensal</h2>
                  <p className="full">
                    Renda e despesas em escala comum, com economia alinhada
                    abaixo.
                  </p>
                  <div className="legend">
                    <span className="Renda">● Renda</span>
                    <span className="Despesa">● Despesas</span>◆ Economia
                  </div>
                  <div
                    className="series"
                    tabIndex={0}
                    aria-label="Meses do período"
                  >
                    {r.serieMensal.map((m) => {
                      const month = new Date(m.periodo.inicio + "T12:00:00")
                        .toLocaleDateString("pt-BR", {
                          month: "short",
                          year: "numeric",
                        })
                        .replace(". de ", "/");
                      return (
                        <Link key={m.periodo.inicio} to={moves(m.periodo)}>
                          <b>{month}</b>
                          <div className="bars">
                            {keys.slice(0, 2).map((k) => (
                              <i
                                key={k}
                                className={k}
                                style={{
                                  height:
                                    ((m.total[k] ?? 0) / seriesMax) * 100 + "%",
                                }}
                              />
                            ))}
                          </div>
                          {keys.map((k) => (
                            <div key={k} className="line">
                              <span>{labels[k]}</span>
                              <strong
                                className={
                                  k === "renda"
                                    ? "Renda"
                                    : k === "despesas"
                                      ? "Despesa"
                                      : ""
                                }
                              >
                                {money(m.total[k])}
                              </strong>
                            </div>
                          ))}
                        </Link>
                      );
                    })}
                  </div>
                </section>
              </div>
              <div className="pair breakdown">
                <section className="panel">
                  <div className="line">
                    <h2>
                      <span className="full">Composição por categoria</span>
                      <span className="short">
                        Composição ({kind === "Despesa" ? "Despesas" : "Renda"})
                      </span>
                    </h2>
                    <Link className="short" to={moves(current, "", kind)}>
                      Ver tudo
                    </Link>
                    <div className="tabs">
                      {kinds.map((k) => (
                        <button
                          key={k}
                          aria-pressed={kind === k}
                          onClick={() => choose(k)}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                  {r.categorias
                    .filter((c) => c.natureza === kind && c.total.atual > 0)
                    .sort((a, b) => b.total.atual - a.total.atual)
                    .map((c) => {
                      const share =
                        c.total.atual /
                        r.totais[kind === "Renda" ? "renda" : "despesas"].atual;
                      return (
                        <Link
                          key={c.categoriaId}
                          className="step"
                          to={moves(current, c.categoriaId)}
                        >
                          <div className="line">
                            {c.nome}
                            <b>
                              {money(c.total.atual)} · {pct(share)}
                            </b>
                          </div>
                          <div className="track">
                            <div
                              className={
                                kind === "Renda" ? "renda" : "despesas"
                              }
                              style={{ width: share * 100 + "%" }}
                            />
                          </div>
                        </Link>
                      );
                    })}
                  {!r.totais[kind === "Renda" ? "renda" : "despesas"].atual && (
                    <p>Sem movimentos neste período.</p>
                  )}
                </section>
                <section className="panel">
                  <h2>Médias mensais × metas</h2>
                  {r.planejado?.parcial && (
                    <p className="note">Orçamento parcial</p>
                  )}
                  <div className="line">
                    <b>Indicador</b>
                    <b>Média / Meta</b>
                  </div>
                  {keys.map((k) => (
                    <div className="line" key={k}>
                      {labels[k]}
                      <b>
                        {money(r.medias[k].atual)} / {money(r.medias[k].base)}
                      </b>
                    </div>
                  ))}
                </section>
              </div>
              <section className="panel detail">
                <h2>Como evoluiu esta despesa?</h2>
                <div className="filters">
                  <input
                    aria-label="Pesquisar despesa"
                    type="search"
                    placeholder="Pesquisar despesa"
                    value={search}
                    onChange={(e) => find(e.target.value)}
                  />
                  <select
                    aria-label="Despesa"
                    value={selected?.id ?? ""}
                    onChange={(e) => update("despesa", e.target.value)}
                  >
                    {expenses
                      .filter(
                        (c) =>
                          c.id === selected?.id ||
                          c.nome.toLowerCase().includes(search.toLowerCase()),
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                  </select>
                </div>
                {r.detalhe?.evolucao.map((m) => (
                  <Link
                    className="row"
                    key={m.periodo.inicio}
                    to={moves(m.periodo, selected?.id)}
                  >
                    <b>
                      {new Date(m.periodo.inicio + "T12:00:00")
                        .toLocaleDateString("pt-BR", {
                          month: "short",
                          year: "numeric",
                        })
                        .replace(". de ", "/")}
                    </b>
                    <span>
                      {money(m.despesas)}
                      <span className="track">
                        <i
                          style={{
                            width: (100 * m.despesas) / seriesMax + "%",
                          }}
                        />
                      </span>
                    </span>
                    <span>{pct(m.percentualRenda)} da renda</span>
                    <span>Meta: {money(m.metaMensal)}</span>
                  </Link>
                ))}
                {!selected && (
                  <p>
                    Cadastre uma categoria de despesa para acompanhar a
                    evolução.
                  </p>
                )}
              </section>
            </>
          )}
          <small>— indica dado ausente ou divisão por zero.</small>
        </>
      )}
    </>
  );
}
