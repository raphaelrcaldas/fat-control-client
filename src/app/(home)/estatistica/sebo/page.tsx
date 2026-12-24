"use client";
import { useMemo, useState } from "react";
import { TbChartBar } from "react-icons/tb";
import clsx from "clsx";
import FilterPanel from "./components/FilterPanel";
import { SeboTable } from "./components/SeboTable";
import dynamic from "next/dynamic";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { SeboStatCards } from "./components/SeboStatCards";
import { computeSeboStats } from "./utils";
import { useSeboDesktop } from "./hooks/useSeboDesktop";
import { SeboSkeleton, SeboChartSkeleton } from "./components/SeboSkeleton";
import { useSeboFilters } from "./hooks/useSeboFilters";

const SeboChart = dynamic(() => import("./components/SeboChart"), {
   ssr: false,
   loading: () => <SeboChartSkeleton />,
});

export default function SeboPage() {
   const f = useSeboFilters();
   const [selectedTripId, setSelectedTripId] = useState<number | null>(null);
   const activeTripId = f.trips.some((trip) => trip.trip_id === selectedTripId)
      ? selectedTripId
      : (f.trips[0]?.trip_id ?? null);
   const activeRow = f.trips.findIndex((trip) => trip.trip_id === activeTripId);
   const desktop = useSeboDesktop();
   const stats = useMemo(
      () => computeSeboStats(f.trips.map((trip) => trip.voo.h_ano)),
      [f.trips]
   );
   const isRefetching = f.isPlaceholderData;
   const hasData = f.trips.length > 0;

   return (
      <div className="flex min-w-0 flex-col space-y-2">
         <PageHeader
            icon={TbChartBar}
            section="Estatística"
            title="Pau de Sebo"
         />

         <FilterPanel filters={f} />

         {f.isError && hasData && (
            <StaleNotice onRetry={f.refetch} retrying={f.isFetching} />
         )}

         {f.isLoading ? (
            <SeboSkeleton
               infoCols={f.infoCols}
               isPilot={f.seboFunc === "pil"}
               anoAnterior={f.anoAnterior}
               mostrarGrafico={f.mostrarGrafico}
            />
         ) : f.isError && !hasData ? (
            <ErrorState
               title="Não foi possível carregar o Pau de Sebo"
               onRetry={f.refetch}
               retrying={f.isFetching}
            />
         ) : !hasData ? (
            <div className="space-y-1 rounded border border-dashed border-slate-300 bg-slate-50 px-4 py-16 text-center">
               <p className="text-sm font-semibold text-slate-700">
                  {f.hasOper
                     ? "Nenhum resultado encontrado"
                     : "Nenhuma operacionalidade selecionada"}
               </p>
               <p className="text-xs text-slate-600">
                  {f.hasOper
                     ? "Ajuste os filtros para encontrar o que precisa."
                     : "Marque ao menos uma operacionalidade para listar os tripulantes."}
               </p>
            </div>
         ) : (
            <div
               aria-busy={isRefetching}
               className={clsx(
                  "grid min-w-0 grid-cols-1 items-start gap-3 transition-opacity duration-200",
                  f.mostrarGrafico &&
                     "xl:grid-cols-[minmax(0,max-content)_minmax(--spacing(88),1fr)]",
                  isRefetching && "opacity-50"
               )}
            >
               {/* No xl a estatística vem junto do gráfico; oculto ele, os
                   cartões ficam para média/mín/máx não sumirem. */}
               {stats && (
                  <div
                     className={clsx(
                        "hidden sm:block",
                        f.mostrarGrafico && "xl:hidden"
                     )}
                  >
                     <SeboStatCards stats={stats} />
                  </div>
               )}
               {/* Tabela — largura apenas do necessário */}
               <div className="min-w-0">
                  <SeboTable
                     trips={f.trips}
                     activeTripId={activeTripId}
                     onSelect={setSelectedTripId}
                     infoCols={f.infoCols}
                     isPilot={f.seboFunc === "pil"}
                     anoAnterior={f.anoAnterior}
                  />
               </div>

               {/* Gráfico — ocupa o espaço restante */}
               <aside
                  id="sebo-grafico"
                  aria-labelledby="sebo-chart-title"
                  className={clsx(
                     "hidden min-w-0 space-y-4 rounded border border-slate-200 bg-white p-4 shadow-sm xl:sticky xl:top-4",
                     f.mostrarGrafico && "xl:block"
                  )}
               >
                  <h2
                     id="sebo-chart-title"
                     className="text-base font-semibold text-slate-800"
                  >
                     Gráfico de Horas de Voo
                  </h2>
                  {f.mostrarGrafico && desktop && stats && (
                     <SeboChart
                        trips={f.trips}
                        activeRow={activeRow}
                        isPilot={f.seboFunc === "pil"}
                        stats={stats}
                     />
                  )}
               </aside>
            </div>
         )}
      </div>
   );
}
