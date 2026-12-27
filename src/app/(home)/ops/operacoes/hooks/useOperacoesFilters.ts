import { startTransition } from "react";

import { useOperacoes } from "@/hooks/queries/useOperacoes";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import type { OperStatus, OperTipo } from "services/routes/ops/operacoes";
import { isDataIsoValida, todayIso } from "utils/dateHandler";
import { STATUS, TIPOS } from "../schemas/operacaoSchema";

/** Aba escolhida: a situação, ou todas. */
export type Aba = OperStatus | "todas";

/** Filtros (na URL) e resultado da lista de operações. */
export function useOperacoesFilters() {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // Padrão: o ano corrente.
   const ano = todayIso().slice(0, 4);
   const padrao = {
      tipo: "" as OperTipo | "",
      date_start: `${ano}-01-01`,
      date_end: `${ano}-12-31`,
   };

   const data = (chave: "date_start" | "date_end") => {
      const valor = searchParams.get(chave) ?? "";
      return isDataIsoValida(valor) ? valor : padrao[chave];
   };
   const inicio = data("date_start");
   const daUrl = {
      tipo:
         TIPOS.find((t) => t.value === searchParams.get("tipo"))?.value ??
         padrao.tipo,
      date_start: inicio,
      date_end: data("date_end") < inicio ? inicio : data("date_end"),
   };
   const status = STATUS.find(
      (s) => s.value === searchParams.get("status")
   )?.value;
   const q = searchParams.get("q") ?? "";

   const paraUrl = (valor: typeof padrao) =>
      Object.fromEntries(
         Object.entries(valor).map(([chave, v]) => [
            chave,
            v === padrao[chave as keyof typeof padrao] ? undefined : v,
         ])
      );

   const [exibido, escolher] = useEscolhaDaUrl(daUrl, (valor) =>
      setParams(paraUrl(valor))
   );
   // `push`: trocar de aba é navegação, desfeita pelo voltar.
   const [aba, setAba] = useEscolhaDaUrl<Aba>(status ?? "todas", (valor) =>
      setParams(
         { status: valor === "todas" ? undefined : valor },
         { push: true }
      )
   );
   const [busca, setBusca, limparBusca] = useCampoDaUrl(
      q,
      (valor) => setParams({ q: valor }),
      400
   );

   /** A data que inverteria o período arrasta a outra junto. */
   const gravarData = (chave: "date_start" | "date_end", valor: string) => {
      if (!isDataIsoValida(valor)) return false;
      const novo = { ...exibido, [chave]: valor };
      escolher(
         novo.date_start > novo.date_end
            ? { ...novo, date_start: valor, date_end: valor }
            : novo
      );
      return true;
   };

   /** Tira um filtro; se a data padrão inverteria o período, voltam as duas. */
   const tirarFiltro = (chave: keyof typeof padrao) => {
      const novo = { ...exibido, [chave]: padrao[chave] };
      escolher(
         novo.date_start > novo.date_end
            ? {
                 ...novo,
                 date_start: padrao.date_start,
                 date_end: padrao.date_end,
              }
            : novo
      );
   };

   /** Busca e seletores de volta ao padrão; com `tudo`, a aba também. */
   const limpar = (tudo = false) => {
      limparBusca();
      startTransition(() => {
         escolher(padrao, { gravar: false });
         if (tudo) setAba("todas", { gravar: false });
         setParams({
            ...paraUrl(padrao),
            q: undefined,
            ...(tudo && { status: undefined }),
         });
      });
   };

   const consulta = useOperacoes({
      status,
      tipo: daUrl.tipo || undefined,
      date_start: daUrl.date_start,
      date_end: daUrl.date_end,
      q: q.trim() || undefined,
   });

   return {
      consulta,
      padrao,
      daUrl,
      exibido,
      escolher,
      aba,
      setAba,
      busca,
      setBusca,
      gravarData,
      tirarFiltro,
      limpar,
      // Pela URL: é ela que diz o que a lista (ou a falta dela) representa.
      temFiltro:
         !!status ||
         !!q.trim() ||
         Object.entries(daUrl).some(
            ([chave, v]) => v !== padrao[chave as keyof typeof padrao]
         ),
   };
}
