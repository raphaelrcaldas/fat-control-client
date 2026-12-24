"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState } from "react";
import { Select, Label } from "flowbite-react";
import { TbPlaneInflight } from "react-icons/tb";
import clsx from "clsx";
import { useHorasAnv } from "@/hooks/queries";
import { getYearOptions } from "@/../utils/years";
import { HorasAnvTable } from "./components/HorasAnvTable";
import { HorasAnvStats } from "./components/HorasAnvStats";
import { HorasAnvSkeleton } from "./components/HorasAnvSkeleton";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

export default function HorasAnvPage() {
   const currentYear = new Date().getFullYear();
   const [anoRef, setAnoRef] = useState(currentYear);

   const {
      data,
      isLoading,
      isPending,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = useHorasAnv(anoRef);

   // Ano dos dados na tela: com keepPreviousData, durante a troca de ano os
   // dados ainda são do ano anterior; só adota o novo ano quando eles chegam.
   const [anoExibido, setAnoExibido] = useState(currentYear);
   if (!isPlaceholderData && data && anoExibido !== anoRef) {
      setAnoExibido(anoRef);
   }

   const isRefetching = !isLoading && isFetching;
   const celular = useAbaixoDe("sm");
   const hasData = !!data && data.items.length > 0;

   return (
      <div className="flex flex-col space-y-2">
         <PageHeader
            icon={TbPlaneInflight}
            section="Estatística"
            title={celular ? "Horas por ANV" : "Horas por Aeronave"}
         >
            <Label
               htmlFor="anoRef"
               className="sr-only font-mono text-[11px] font-bold tracking-wider text-slate-400 uppercase sm:not-sr-only"
            >
               Ano
            </Label>
            <Select
               id="anoRef"
               sizing="sm"
               // O `sm` do Flowbite só reduz a fonte a partir de 640px.
               theme={CAMPO_COMPACTO}
               value={anoRef}
               onChange={(e) => setAnoRef(Number(e.target.value))}
               className="w-20 sm:w-24"
            >
               {getYearOptions().map((year) => (
                  <option key={year} value={year}>
                     {year}
                  </option>
               ))}
            </Select>
         </PageHeader>

         {isPending ? (
            <HorasAnvSkeleton />
         ) : isError && !hasData ? (
            <ErrorState
               title="Não foi possível carregar as horas por aeronave"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : !hasData ? (
            <div className="rounded border border-dashed border-slate-300 bg-slate-50 px-4 py-16 text-center">
               <p className="text-sm font-semibold text-slate-600">
                  Nenhuma aeronave na frota
               </p>
               <p className="mt-1 text-xs text-slate-400">
                  A organização não tem aeronaves ativas para exibir.
               </p>
            </div>
         ) : (
            <>
               {isError && (
                  <StaleNotice
                     message="Não foi possível atualizar as horas por aeronave"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               <div
                  className={clsx(
                     "space-y-2 transition-opacity duration-200",
                     isRefetching && "pointer-events-none opacity-50"
                  )}
               >
                  <HorasAnvStats data={data} ano={anoExibido} />
                  <HorasAnvTable data={data} anoRef={anoExibido} />
               </div>
            </>
         )}
      </div>
   );
}
