"use client";
import { useState } from "react";
import { TbChartBar } from "react-icons/tb";
import { PageHeader } from "@/components/header/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { cn } from "@/lib/utils";
import { anoZulu, getYearOptions } from "@/../utils/years";
import { Filtros } from "./components/Filtros";
import { Estatisticas, SeboChart } from "./components/SeboChart";
import { SeboSkeleton } from "./components/SeboSkeleton";
import { SeboTable } from "./components/SeboTable";
import { CARTAO } from "./constants";
import { useSeboFilters } from "./hooks/useSeboFilters";
import { computeSeboStats } from "./utils";

export default function SeboPage() {
   const f = useSeboFilters();
   const [selectedTripId, setSelectedTripId] = useState<number | null>(null);
   const activeTripId = f.trips.some((trip) => trip.trip_id === selectedTripId)
      ? selectedTripId
      : (f.trips[0]?.trip_id ?? null);
   // No celular, só a tabela; o gráfico existe do `xl` para cima.
   const celular = useAbaixoDe("md");
   const semEspaco = useAbaixoDe("xl");
   const comGrafico = f.mostrarGrafico && !semEspaco;
   const stats = computeSeboStats(f.trips.map((trip) => trip.voo.h_ano));
   const hasData = f.trips.length > 0;

   return (
      // No celular a tela tem a altura que resta e quem rola é a tabela.
      <div className="flex min-w-0 flex-col gap-2 max-md:h-[calc(100dvh-var(--altura-topo)-(--spacing(2)))]">
         <PageHeader
            icon={TbChartBar}
            section="Estatística"
            title="Pau de Sebo"
         >
            <div className="flex items-center gap-2">
               <Label htmlFor="ano" className="max-sm:sr-only">
                  Ano
               </Label>
               <div className="w-20 sm:w-24">
                  <NativeSelect
                     id="ano"
                     value={f.ano}
                     onChange={(e) => f.setAno(Number(e.target.value))}
                  >
                     {getYearOptions({ anoAtual: anoZulu() }).map((ano) => (
                        <option key={ano} value={ano}>
                           {ano}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         </PageHeader>

         {f.catalogo.isError && (
            <StaleNotice
               role="alert"
               message="Não foi possível carregar as funções"
               onRetry={f.catalogo.refetch}
            />
         )}
         {f.isError && hasData && (
            <StaleNotice onRetry={f.refetch} retrying={f.isFetching} />
         )}

         {/* No celular, filtros e tabela num cartão só. */}
         <div className="max-md:flex max-md:min-h-72 max-md:flex-col max-md:overflow-hidden max-md:rounded max-md:border max-md:border-slate-200 max-md:bg-white max-md:shadow-sm md:contents">
            <Filtros filtros={f} carregando={f.isLoading} />

            {f.isLoading ? (
               <SeboSkeleton celular={celular} comGrafico={comGrafico} />
            ) : f.isError && !hasData ? (
               <div className="min-h-0 max-md:overflow-auto">
                  <ErrorState
                     title="Não foi possível carregar o Pau de Sebo"
                     error={f.error}
                     embedded={celular}
                     onRetry={f.refetch}
                     retrying={f.isFetching}
                  />
               </div>
            ) : !hasData ? (
               <div className="min-h-0 max-md:overflow-auto">
                  <EmptyState
                     icon={TbChartBar}
                     embedded={celular}
                     title={
                        f.hasOper
                           ? "Nenhum resultado encontrado"
                           : "Nenhuma operacionalidade selecionada"
                     }
                     description={
                        f.hasOper
                           ? "Ajuste os filtros para encontrar o que precisa."
                           : "Marque ao menos uma operacionalidade para listar os tripulantes."
                     }
                  />
               </div>
            ) : (
               <div
                  aria-busy={f.isPlaceholderData}
                  className={cn(
                     "grid min-w-0 items-start gap-2 transition-opacity max-md:min-h-0 max-md:grid-rows-[minmax(0,1fr)]",
                     comGrafico
                        ? "grid-cols-[minmax(0,max-content)_minmax(--spacing(92),1fr)]"
                        : "grid-cols-1",
                     f.isPlaceholderData && "opacity-50"
                  )}
               >
                  {!celular && !comGrafico && (
                     <Estatisticas stats={stats} className={CARTAO} />
                  )}
                  <div
                     className={cn(
                        "flex max-h-full min-h-0 min-w-0 flex-col",
                        !celular && CARTAO
                     )}
                  >
                     <SeboTable
                        trips={f.trips}
                        activeTripId={activeTripId}
                        onSelect={comGrafico ? setSelectedTripId : undefined}
                        infoCols={f.infoCols}
                        isPilot={f.isPilot}
                        anoAnterior={f.anoAnterior}
                     />
                     {!f.anoAnterior && (
                        <p className="shrink-0 border-t border-slate-200 px-3 py-2 text-xs text-slate-500">
                           DSV: dias sem voar. Amarelo acima de 30, vermelho
                           acima de 45.
                        </p>
                     )}
                  </div>

                  {comGrafico && (
                     <aside
                        id="sebo-grafico"
                        aria-label="Gráfico de horas de voo"
                        className={cn(CARTAO, "sticky top-0")}
                     >
                        <SeboChart
                           trips={f.trips}
                           activeTripId={activeTripId}
                           onSelect={(id) => {
                              setSelectedTripId(id);
                              // A lista pode ser maior que a tela.
                              document
                                 .querySelector(`[data-trip="${id}"]`)
                                 ?.scrollIntoView?.({ block: "nearest" });
                           }}
                           isPilot={f.isPilot}
                           stats={stats}
                        />
                     </aside>
                  )}
               </div>
            )}
         </div>
      </div>
   );
}
