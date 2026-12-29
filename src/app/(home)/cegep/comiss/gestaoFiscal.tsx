"use client";

import { useMemo } from "react";
import clsx from "clsx";
import {
   FaPlaneArrival,
   FaPlaneDeparture,
   FaRegMoneyBillAlt,
} from "react-icons/fa";
import { HiOutlineAdjustments } from "react-icons/hi";
import type { ComissList } from "services/routes/cegep/comiss";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Alert } from "@/components/ui/alert";
import { ErrorState } from "@/components/ui/ErrorState";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { compareValues, useSortConfig } from "@/components/ui/SortableTable";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useComissSummary } from "@/hooks/queries";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { GestaoFiscalCard } from "./components/GestaoFiscalCard";
import { GestaoFiscalSkeleton } from "./components/GestaoFiscalSkeleton";
import {
   computeImpacto,
   TableGestaoFiscal,
   type SortKeyFiscal,
} from "./components/tableGestaoFiscal";
import { getDefaultFiscalYear, getFiscalYears } from "./fiscalYears";

export function GestaoFiscalPage() {
   const yearsRange = useMemo(() => getFiscalYears(), []);
   const anoPadrao = getDefaultFiscalYear();

   const { searchParams, setParams } = useSearchParamsUpdater();
   const anoPedido = Number(searchParams.get("ano"));
   const ano = yearsRange.includes(anoPedido) ? anoPedido : anoPadrao;
   const [anoExibido, escolherAno] = useEscolhaDaUrl(ano, (v: number) =>
      setParams({ ano: v === anoPadrao ? undefined : String(v) })
   );

   const { data, isLoading, isFetching, isError, isPlaceholderData, refetch } =
      useComissSummary(ano);
   // Enquanto a resposta não é a do ano escolhido, não se sabe se há teto.
   const provisorio = isLoading || isPlaceholderData || anoExibido !== ano;
   const semTeto = !provisorio && !!data && !data.orcamento_id;

   const { sortConfig, requestSort } = useSortConfig<SortKeyFiscal>({
      key: "data_ab",
      direction: "desc",
   });

   const sortedComissionamentos = useMemo(() => {
      if (!data?.comissionamentos) return [];
      const sortableItems = [...data.comissionamentos];
      sortableItems.sort((a, b) => {
         if (sortConfig.key === "militar") {
            const cmp =
               !a.user && !b.user
                  ? 0
                  : !a.user
                    ? 1
                    : !b.user
                      ? -1
                      : compareByAntiguidade(a.user, b.user);
            return sortConfig.direction === "asc" ? cmp : -cmp;
         }

         const getValue = (c: ComissList) => {
            switch (sortConfig.key) {
               case "valor_ab":
                  return c.valor_aj_ab;
               case "valor_fc":
                  return c.valor_aj_fc;
               case "impacto":
                  return computeImpacto(c, ano);
               default:
                  return c[sortConfig.key as keyof ComissList];
            }
         };

         return compareValues(getValue(a), getValue(b), sortConfig.direction);
      });
      return sortableItems;
   }, [data?.comissionamentos, sortConfig, ano]);

   return (
      <div>
         <div className="flex items-center gap-2.5 border-b border-slate-200 p-3">
            <Label htmlFor="exercicio" className="font-semibold">
               Exercício
            </Label>
            <div className="w-28">
               <NativeSelect
                  id="exercicio"
                  value={anoExibido}
                  onChange={(e) => escolherAno(Number(e.target.value))}
               >
                  {yearsRange.map((y) => (
                     <option key={y} value={y}>
                        {y}
                     </option>
                  ))}
               </NativeSelect>
            </div>
            <PermBased
               resource="cegep.orcamento"
               requiredPerm={data?.orcamento_id ? "update" : "create"}
            >
               {/* Invisível, e não ausente: a faixa não muda de altura. */}
               <div className={clsx("ml-auto", provisorio && "invisible")}>
                  <HeaderAction
                     href={`/cegep/comiss/orcamento?ano=${ano}`}
                     icon={HiOutlineAdjustments}
                     label={semTeto ? "Cadastrar teto" : "Editar teto"}
                  />
               </div>
            </PermBased>
         </div>

         {/* Lista vazia do ano anterior não diz nada sobre o escolhido. */}
         {isLoading || (provisorio && data?.comissionamentos.length === 0) ? (
            <GestaoFiscalSkeleton />
         ) : !data ? (
            <ErrorState
               embedded
               title="Não foi possível carregar os dados orçamentários"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <div
               className={clsx(
                  "transition-opacity",
                  (isFetching || anoExibido !== ano) && "opacity-50"
               )}
            >
               {/* Refetch que falha com o painel em tela: mantém o dado e
                   avisa, sem trocar a tela pelo erro. */}
               {isError && (
                  <StaleNotice
                     className="m-3"
                     message="Não foi possível atualizar os dados"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}

               {semTeto && (
                  <Alert tone="warning" className="m-3">
                     Nenhum teto cadastrado para {ano}.
                  </Alert>
               )}

               {/* Indicadores exibidos SEMPRE. Sem teto perdem os percentuais e
                   o "Disponível", mas mostram o que já está pago e previsto: é
                   o que orienta o cadastro do teto. */}
               <div
                  className={clsx(
                     "grid grid-cols-1 divide-y divide-slate-200 border-b border-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0",
                     semTeto && "border-t"
                  )}
               >
                  <GestaoFiscalCard
                     label="Orçamento Total (Ano)"
                     icon={<FaRegMoneyBillAlt />}
                     stats={data.total}
                  />
                  <GestaoFiscalCard
                     label="Fechamentos (Términos)"
                     icon={<FaPlaneArrival />}
                     stats={data.fechamento}
                  />
                  <GestaoFiscalCard
                     label="Aberturas (Inícios)"
                     icon={<FaPlaneDeparture />}
                     stats={data.abertura}
                  />
               </div>

               <h2 className="border-b border-slate-200 px-3 py-2.25 text-xs font-semibold text-slate-800">
                  Comissionamentos do exercício{" "}
                  <span className="ml-1 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                     {data.comissionamentos.length}
                  </span>
               </h2>
               <TableGestaoFiscal
                  cmtos={sortedComissionamentos}
                  ano={ano}
                  sortConfig={sortConfig}
                  onSort={requestSort}
               />
            </div>
         )}
      </div>
   );
}
