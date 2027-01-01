"use client";
import { useMemo, useState } from "react";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import { useSebo } from "@/hooks/queries/useSebo";
import { usePersistedState } from "@/hooks/usePersistedState";
import { getOperSigla } from "@/constants/tripulantes/operacionalidade";
import { anoZulu } from "@/../utils/years";
import { defaultInfoCols, type InfoColumn } from "../constants";

/** Estado dos filtros (persistido + ano) e a consulta que eles pedem. A API já
 *  ordena por horas no ano. */
export function useSeboFilters() {
   const [opIn, setOpIn] = usePersistedState("estatistica.seboOpIn", true);
   const [opOp, setOpOp] = usePersistedState("estatistica.seboOpOp", true);
   const [opBa, setOpBa] = usePersistedState("estatistica.seboOpBa", true);
   const [opAl, setOpAl] = usePersistedState("estatistica.seboOpAl", false);
   const [soO3, setSoO3] = usePersistedState("estatistica.seboSoO3", false);
   // Só vale no `xl`, onde o gráfico existe.
   const [mostrarGrafico, setMostrarGrafico] = usePersistedState(
      "estatistica.seboMostrarGrafico",
      true
   );
   const [infoCols, setInfoCols] = usePersistedState<
      Record<InfoColumn, boolean>
   >("estatistica.seboInfoCols", defaultInfoCols);
   const [funcGuardada, setFuncGuardada] = usePersistedState(
      "estatistica.seboFunc",
      "mc"
   );
   const [ano, setAno] = useState(anoZulu);

   // Função esporádica não entra no Pau de Sebo. Se a guardada não está entre as
   // principais, vale a primeira; sem catálogo (falha), ela segue valendo.
   const catalogo = useFuncoes();
   const seboFunc =
      catalogo.principais.length &&
      !catalogo.principais.some((f) => f.cod === funcGuardada)
         ? catalogo.principais[0].cod
         : funcGuardada;
   const isPilot = seboFunc === "pil";
   const setSeboFunc = (value: string) => {
      setFuncGuardada(value);
      setSoO3(false);
   };

   const opers = [
      { id: "in", ativo: opIn, set: setOpIn },
      { id: "op", ativo: opOp, set: setOpOp },
      { id: "ba", ativo: opBa, set: setOpBa },
      { id: "al", ativo: opAl, set: setOpAl },
   ];
   const ligadas = opers.filter((o) => o.ativo);
   const hasOper = ligadas.length > 0;
   const o3 = isPilot && soO3;

   const {
      data,
      error,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      refetch,
   } = useSebo(
      {
         func: seboFunc,
         // Todas ligadas: sem `oper`, a API devolve todos.
         oper:
            ligadas.length === opers.length
               ? undefined
               : ligadas.map((o) => o.id),
         // As posições a bordo que somam vêm do catálogo, na API. O piloto que
         // também opera como OE-3 pede só essa posição.
         pos: o3 ? ["O3"] : undefined,
         ano,
      },
      // Esperar o catálogo evita consultar uma função que ele vai trocar.
      hasOper && !catalogo.isLoading
   );

   // Sem operacionalidades, nem o cache é exibido.
   const trips = useMemo(
      () => (hasOper ? (data?.itens ?? []) : []),
      [data, hasOper]
   );

   // DSV e validade dos cartões são estado atual: num ano anterior a tela
   // mostra só o último voo daquele ano e as horas. O modo segue o ano dos
   // dados EXIBIDOS, não o do seletor. O ano corrente é lido no render para
   // acompanhar a virada do ano com a aba aberta.
   const anoAnterior = (data?.ano ?? ano) < anoZulu();

   const limpar = () => {
      setOpIn(true);
      setOpOp(true);
      setOpBa(true);
      setOpAl(false);
      setSoO3(false);
      setInfoCols(defaultInfoCols);
   };
   const foraDoPadrao =
      !opIn ||
      !opOp ||
      !opBa ||
      opAl ||
      soO3 ||
      Object.entries(defaultInfoCols).some(
         ([key, ligada]) => infoCols[key as InfoColumn] !== ligada
      );

   return {
      catalogo,
      seboFunc,
      setSeboFunc,
      isPilot,
      opers,
      soO3,
      setSoO3,
      /** Operacionalidades ligadas, para o botão de filtros do celular. */
      resumo: [
         ...ligadas.map((o) => getOperSigla(o.id, isPilot)),
         ...(o3 ? ["O3"] : []),
      ].join(", "),
      limpar,
      foraDoPadrao,
      ano,
      setAno,
      anoAnterior,
      infoCols,
      setInfoCols,
      mostrarGrafico,
      setMostrarGrafico,
      trips,
      hasOper,
      error,
      // Reler o catálogo não esconde a lista que já está na tela.
      isLoading: hasOper && !data && (catalogo.isLoading || isLoading),
      isFetching: hasOper && isFetching,
      isPlaceholderData: hasOper && isPlaceholderData,
      isError: hasOper && isError,
      refetch,
   };
}
