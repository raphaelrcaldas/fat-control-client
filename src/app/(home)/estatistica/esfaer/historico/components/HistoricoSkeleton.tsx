import { Skeleton } from "@/components/ui/Skeleton";
import { LinhasEsqueleto } from "../../../components/SecaoCard";

const CARTAO = "rounded border border-slate-200 bg-white shadow-sm";

/** Espelha a tela: gráfico (do `md` para cima), lista e extrato. */
export function HistoricoSkeleton() {
   return (
      <div role="status">
         <span className="sr-only">Carregando o histórico</span>
         <div
            aria-hidden
            className="mx-auto grid max-w-264 gap-2 lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_1fr] lg:items-start"
         >
            <div className={`${CARTAO} p-3.5 max-md:hidden`}>
               <Skeleton className="h-[34px] w-64" />
               <Skeleton className="mt-4 h-66" />
            </div>
            <div
               className={`${CARTAO} h-80 overflow-hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[34rem]`}
            >
               <Skeleton className="m-2.5 h-[34px]" />
               <LinhasEsqueleto n={8} className="h-64 gap-y-3" />
            </div>
            <div className={`${CARTAO} space-y-2 p-3.5 lg:col-start-1`}>
               <Skeleton className="h-5 w-24" />
               <Skeleton className="h-4 w-72 max-w-full" />
            </div>
         </div>
      </div>
   );
}
