import { QueryClient, useQuery } from "@tanstack/react-query";

export const cache = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
export const authKey = "financeiro.sessao";
export async function request<T>(
  path: string,
  method = "GET",
  body?: object,
  key?: string,
): Promise<T> {
  const token = sessionStorage.getItem(authKey);
  const result = await fetch("/api/v1/" + path, {
    method,
    headers: {
      ...(token && path !== "sessao"
        ? { Authorization: "Bearer " + token }
        : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: JSON.stringify(body),
  });
  if (result.status === 401) {
    if (token && sessionStorage.getItem(authKey) === token)
      window.dispatchEvent(new Event("expired"));
    throw Error(
      path === "sessao" ? "Chave de acesso inválida." : "Sessão expirada.",
    );
  }
  if (result.status === 204) return undefined as T;
  const data = await result.json().catch(() => null);
  if (!result.ok || !data)
    throw Error(
      data?.erro?.mensagem ||
        data?.title ||
        "Não foi possível concluir a operação. Verifique a conexão com a API.",
    );
  return path === "sessao" ? data : data.dados;
}
export function useData<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: [path],
    queryFn: () => request<T>(path),
    enabled,
  });
}
export type Kind = "Renda" | "Despesa";
export const kinds: Kind[] = ["Renda", "Despesa"];
export type Category = {
  id: string;
  nome: string;
  descricao: string | null;
  arquivada: boolean;
  natureza: Kind;
  versao: number;
};
export type Entry = {
  id: string;
  categoriaId: string;
  natureza: Kind;
  data: string;
  valorCentavos: number;
  contraparte: string | null;
  observacao: string | null;
  origem: string;
  versao: number;
};
export type Goal = Omit<Category, "id" | "descricao"> & {
  categoriaId: string;
  totalCentavos: number;
  mediaMensalCentavos: number;
  mensalCentavos: number | null;
  anualCentavos: number | null;
};
export type Period = { inicio: string; fim: string; meses: number };
export type Budget = {
  renda: number | null;
  despesas: number | null;
  economia: number | null;
  taxaEconomia: number | null;
  parcial: boolean;
  comprometimento?: number;
};
export type Goals = {
  periodo: Period;
  categorias: Goal[];
  mensal: Budget;
  anual: Budget;
};
export type Change = {
  atual: number;
  base: number | null;
  diferenca: number | null;
  variacaoRelativa: number | null;
  favoravel: boolean | null;
};
type Indicators = {
  renda: Change;
  despesas: Change;
  economia: Change;
  diferencaTaxaEconomiaPp: number | null;
  diferencaComprometimentoPp: number | null;
};
type Summary = { periodo: Period; total: Budget };
export type Report = {
  resumo: Summary;
  base: Summary | null;
  planejado: Budget | null;
  totais: Indicators;
  medias: Indicators;
  categorias: (Pick<Goal, "categoriaId" | "nome" | "natureza" | "arquivada"> & {
    total: Change;
    mediaMensal: Change;
  })[];
  serieMensal: Summary[];
  detalhe: {
    evolucao: {
      periodo: Period;
      despesas: number;
      percentualRenda: number | null;
      metaMensal: number | null;
    }[];
  } | null;
};
export const money = (n?: number | null) =>
  n == null
    ? "—"
    : (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pct = (n?: number | null) =>
  n == null
    ? "—"
    : n.toLocaleString("pt-BR", {
        style: "percent",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
export const date = (s: string) => s.split("-").reverse().join("/");
export const span = (p: Period) =>
  date(p.inicio) +
  " a " +
  date(p.fim) +
  " · " +
  p.meses +
  (p.meses === 1 ? " mês" : " meses");
export const min = "2027-01-01";
export const today = [
  min,
  new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }),
].sort()[1];
export const params = (values: Record<string, string>) =>
  new URLSearchParams(Object.entries(values).filter(([, v]) => v)).toString();
export type Editor =
  | { type: "categoria"; item?: Category; archive?: boolean }
  | { type: "lancamento"; item?: Entry }
  | { type: "meta"; item: Goal; clear?: boolean };
export type Open = (editor: Editor) => void;
