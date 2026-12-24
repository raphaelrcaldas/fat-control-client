import clsx from "clsx";
import { Button } from "flowbite-react";
import { HiOutlineSearch } from "react-icons/hi";
import { ApiError } from "services/Api";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useRelatorioAnual } from "@/hooks/queries/useRelatorioAnual";
import { RelatorioConteudo } from "./RelatorioConteudo";
import { RelatorioSkeleton } from "./RelatorioSkeleton";

export function RelatorioAnualPanel({
   tripId,
   ano,
   onBuscar,
}: {
   tripId: number | null;
   ano: number;
   onBuscar: () => void;
}) {
   const query = useRelatorioAnual(tripId, ano);
   const naoEncontrado =
      query.error instanceof ApiError && query.error.status === 404;
   return (
      <div className="space-y-2">
         {query.isError &&
            !naoEncontrado &&
            (query.data ? (
               <StaleNotice
                  message="Não foi possível atualizar o relatório"
                  onRetry={query.refetch}
                  retrying={query.isFetching}
               />
            ) : (
               <ErrorState
                  title="Não foi possível carregar o relatório anual"
                  onRetry={query.refetch}
                  retrying={query.isFetching}
               />
            ))}
         {naoEncontrado ? (
            <div
               role="alert"
               className="flex flex-col items-center gap-3 rounded border border-dashed border-slate-300 bg-slate-50 px-3.5 py-9 text-center text-xs text-slate-600"
            >
               <p>Tripulante não encontrado nesta organização.</p>
               <Button
                  color="light"
                  size="xs"
                  onClick={onBuscar}
                  className="gap-1.5"
               >
                  <HiOutlineSearch
                     aria-hidden
                     className="h-3.5 w-3.5 shrink-0"
                  />
                  Buscar tripulante
               </Button>
            </div>
         ) : !tripId ? (
            <div className="flex flex-col items-center gap-3 rounded border border-dashed border-slate-300 bg-slate-50 px-3.5 py-9 text-center text-xs text-slate-600">
               <p>Selecione um tripulante para consultar suas horas no ano.</p>
               <Button
                  color="light"
                  size="xs"
                  onClick={onBuscar}
                  className="gap-1.5"
               >
                  <HiOutlineSearch
                     aria-hidden
                     className="h-3.5 w-3.5 shrink-0"
                  />
                  Buscar tripulante
               </Button>
            </div>
         ) : query.isLoading ? (
            <RelatorioSkeleton />
         ) : query.data ? (
            <div
               aria-busy={query.isFetching}
               className={clsx(query.isFetching && "opacity-50")}
            >
               <RelatorioConteudo relatorio={query.data} />
            </div>
         ) : null}
      </div>
   );
}
