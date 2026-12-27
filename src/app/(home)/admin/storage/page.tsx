"use client";

import { HiOutlineServer, HiRefresh } from "react-icons/hi";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useAllBucketsStats } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { formatHoraLocal } from "utils/dateHandler";
import { ListaBuckets } from "./components/ListaBuckets";
import { ResumoUso } from "./components/ResumoUso";

export default function StoragePage() {
   const {
      data: stats,
      isError,
      error,
      isFetching,
      refetch,
      dataUpdatedAt,
   } = useAllBucketsStats();

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={HiOutlineServer}
            section="Administração"
            title="Storage"
         >
            {stats && (
               <span className="text-xs text-slate-600 tabular-nums max-sm:hidden">
                  {stats.buckets.length}{" "}
                  {stats.buckets.length === 1 ? "bucket" : "buckets"} ·{" "}
                  {formatHoraLocal(dataUpdatedAt)}
               </span>
            )}
            <HeaderAction
               icon={HiRefresh}
               label="Atualizar"
               variant="outline"
               onClick={() => refetch()}
               disabled={isFetching}
               iconClassName={cn(isFetching && "animate-spin")}
            />
         </PageHeader>

         {!stats ? (
            // Falha sem dado nunca vira "0 B · OK".
            isError ? (
               <ErrorState
                  title="Não foi possível ler o storage"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <div role="status" className="space-y-2">
                  <span className="sr-only">Carregando armazenamento…</span>
                  <div
                     aria-hidden
                     className="space-y-2.5 rounded border border-slate-200 bg-white px-4 py-3.5 shadow-sm"
                  >
                     <Skeleton className="h-7 w-56" />
                     <Skeleton className="h-2 w-full rounded-full" />
                     <Skeleton className="h-4 w-44" />
                  </div>
                  <div
                     aria-hidden
                     className="divide-y divide-slate-100 rounded border border-slate-200 bg-white shadow-sm"
                  >
                     {[0, 1, 2].map((i) => (
                        <div key={i} className="px-3.5 py-2.5">
                           <Skeleton className="h-4 w-full max-md:h-13.5" />
                        </div>
                     ))}
                  </div>
               </div>
            )
         ) : (
            <>
               {isError && (
                  <StaleNotice
                     message="Não foi possível atualizar o storage"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               <div
                  aria-busy={isFetching}
                  className={cn(
                     "space-y-2 transition-opacity",
                     isFetching && "opacity-50"
                  )}
               >
                  <ResumoUso stats={stats} />
                  {stats.buckets.length > 0 ? (
                     <ListaBuckets
                        buckets={stats.buckets}
                        total={stats.total_size}
                     />
                  ) : (
                     <EmptyState
                        icon={HiOutlineServer}
                        title="Nenhum bucket no storage ainda"
                        description="Cada módulo cria o seu no primeiro arquivo enviado."
                     />
                  )}
               </div>
            </>
         )}
      </div>
   );
}
