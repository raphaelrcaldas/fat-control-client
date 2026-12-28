"use client";

import { useEffect } from "react";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { isDataIsoValida, todayIso } from "utils/dateHandler";
import { periodoPadrao } from "../utils/relatorios";

/**
 * Filtros e seleção vivem na URL (`?data_ini=&data_fim=&anv=&sel=`). As datas
 * ficam sempre nela, para o link de um relatório abrir o mesmo dias depois.
 */
export function useRelatoriosParams() {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const ini = searchParams.get("data_ini") ?? "";
   const fim = searchParams.get("data_fim") ?? "";
   const sel = Number(searchParams.get("sel"));

   const datasValidas =
      isDataIsoValida(ini) && isDataIsoValida(fim) && ini <= fim;
   const padrao = periodoPadrao();
   const daUrl = {
      ...(datasValidas ? { data_ini: ini, data_fim: fim } : padrao),
      anv: searchParams.get("anv") ?? undefined,
   };

   useEffect(() => {
      if (!datasValidas)
         setParams({ data_ini: daUrl.data_ini, data_fim: daUrl.data_fim });
   }, [ini, fim]);

   const [exibido, escolher] = useEscolhaDaUrl(daUrl, (valor) =>
      setParams({ ...valor, sel: undefined })
   );

   /** Data futura vale hoje; a que inverteria o período arrasta a outra. */
   const gravarData = (campo: "data_ini" | "data_fim", valor: string) => {
      if (!isDataIsoValida(valor)) return false;
      const hoje = todayIso();
      const dia = valor > hoje ? hoje : valor;
      if (dia === exibido[campo]) return true;
      const novo = { ...exibido, [campo]: dia };
      if (novo.data_ini > novo.data_fim) novo.data_ini = novo.data_fim = dia;
      escolher(novo);
      return true;
   };

   return {
      padrao,
      daUrl,
      exibido,
      escolher,
      gravarData,
      sel: Number.isInteger(sel) && sel > 0 ? sel : null,
      setParams,
   };
}
