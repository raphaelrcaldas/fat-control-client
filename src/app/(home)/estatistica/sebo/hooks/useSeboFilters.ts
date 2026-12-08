"use client";
import { useCallback, useMemo, useState } from "react";
import { useSebo } from "@/hooks/queries/useSebo";
import { usePersistedState } from "@/hooks/usePersistedState";
import { defaultInfoCols } from "../constants";
import type { InfoColumn } from "../types";

/**
 * Centraliza o estado de filtros do Pau de Sebo (persistido + efêmero),
 * deriva os parâmetros da API (oper/pos) e expõe a query (a API já
 * ordena por horas no ano).
 * Mantém a `page.tsx` enxuta (só layout + seleção de UI).
 */
export function useSeboFilters() {
   const [opIn, setOpIn] = usePersistedState("estatistica.seboOpIn", true);
   const [opOp, setOpOp] = usePersistedState("estatistica.seboOpOp", true);
   const [opBa, setOpBa] = usePersistedState("estatistica.seboOpBa", true);
   const [opAl, setOpAl] = usePersistedState("estatistica.seboOpAl", false);

   // Só vale no `xl`, onde o gráfico existe.
   const [mostrarGrafico, setMostrarGrafico] = usePersistedState(
      "estatistica.seboMostrarGrafico",
      true
   );

   const [infoCols, setInfoCols] = usePersistedState<
      Record<InfoColumn, boolean>
   >("estatistica.seboInfoCols", defaultInfoCols);

   const [seboFunc, setSeboFuncRaw] = usePersistedState(
      "estatistica.seboFunc",
      "mc"
   );
   const [soO3, setSoO3] = usePersistedState("estatistica.seboSoO3", false);
   const [ano, setAno] = useState(() => new Date().getFullYear());

   const setSeboFunc = useCallback(
      (value: string) => {
         setSeboFuncRaw(value);
         setSoO3(false);
      },
      [setSeboFuncRaw, setSoO3]
   );

   // Operacionalidade: monta o array enviado à API.
   const operParams = useMemo(() => {
      const oper: string[] = [];
      if (opIn) oper.push("in");
      if (opOp) oper.push("op");
      if (opBa) oper.push("ba");
      if (opAl) oper.push("al");
      return oper;
   }, [opIn, opOp, opBa, opAl]);

   // Todos ativos => não enviar oper (a API retorna todos).
   const allActive = opIn && opOp && opBa && opAl;
   const hasOper = operParams.length > 0;

   // As posições a bordo que somam vêm do catálogo, na API. O piloto que
   // também opera como OE-3 pede só essa posição.
   const pos = seboFunc === "pil" && soO3 ? ["O3"] : undefined;

   const {
      data: rawTrips,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      refetch,
   } = useSebo(
      {
         func: seboFunc,
         oper: allActive ? undefined : operParams,
         pos,
         ano,
      },
      hasOper
   );

   // A API já ordena por horas. Sem operacionalidades, nem o cache é exibido.
   const trips = useMemo(() => {
      return hasOper ? (rawTrips ?? []) : [];
   }, [rawTrips, hasOper]);

   // DSV e validade dos cartões são estado atual: num ano anterior a tela
   // mostra só o último voo daquele ano e as horas. O modo segue o ano dos
   // dados EXIBIDOS, não o do seletor: com `keepPreviousData` a lista do ano
   // antigo fica na tela até a nova chegar, e trocar o modo antes dela
   // mostrava cartões "NIL" ou o último voo de outro ano. O ano corrente é
   // lido no render para acompanhar a virada do ano com a aba aberta.
   const [anoDosDados, setAnoDosDados] = useState(ano);
   if (rawTrips !== undefined && !isPlaceholderData && anoDosDados !== ano) {
      setAnoDosDados(ano);
   }
   const anoAnterior = anoDosDados < new Date().getFullYear();

   // O painel do gráfico só existe na página com a tabela: no carregamento,
   // no vazio e no erro sem dados o botão não aponta para ele.
   const graficoNaPagina = !isLoading && trips.length > 0;

   return {
      seboFunc,
      setSeboFunc,
      opIn,
      setOpIn,
      opOp,
      setOpOp,
      opBa,
      setOpBa,
      opAl,
      setOpAl,
      soO3,
      setSoO3,
      ano,
      setAno,
      anoAnterior,
      infoCols,
      setInfoCols,
      mostrarGrafico,
      setMostrarGrafico,
      graficoNaPagina,
      trips,
      hasOper,
      isLoading: hasOper && isLoading,
      isFetching: hasOper && isFetching,
      isPlaceholderData: hasOper && isPlaceholderData,
      isError: hasOper && isError,
      refetch,
   };
}
