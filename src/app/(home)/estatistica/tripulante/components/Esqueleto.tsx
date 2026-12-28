import { Skeleton } from "@/components/ui/Skeleton";
import { LinhasEsqueleto, SecaoCard } from "../../components/SecaoCard";

/** Identificação e as duas seções, nas alturas do caso típico. */
export function Esqueleto({ mensal }: { mensal: boolean }) {
   return (
      <div role="status">
         <span className="sr-only">Carregando relatório</span>
         <div aria-hidden className="space-y-2">
            <Skeleton className="h-31 sm:h-16.5" />
            <SecaoCard titulo="Aeronaves">
               <LinhasEsqueleto
                  n={mensal ? 10 : 3}
                  className={mensal ? "h-100" : "h-24.5"}
               />
            </SecaoCard>
            <SecaoCard titulo="Simuladores">
               <LinhasEsqueleto
                  n={mensal ? 5 : 2}
                  className={mensal ? "h-49" : "h-16"}
               />
            </SecaoCard>
         </div>
      </div>
   );
}
