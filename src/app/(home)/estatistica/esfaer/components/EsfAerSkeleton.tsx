import { Skeleton } from "@/components/ui/Skeleton";
import { LinhasEsqueleto, SecaoCard } from "../../components/SecaoCard";

/** Espelha a tela: a tabela e, do `lg` para cima, o gráfico. */
export function EsfAerSkeleton() {
   return (
      <div role="status" className="space-y-2">
         <span className="sr-only">Carregando o esforço aéreo</span>
         <div aria-hidden className="space-y-2">
            <SecaoCard titulo="Horas por esforço aéreo">
               <LinhasEsqueleto n={16} className="h-116" />
            </SecaoCard>
            <div className="mx-auto w-full max-w-205 max-lg:hidden">
               <SecaoCard titulo="Evolução no ano">
                  <Skeleton className="m-3 h-66" />
               </SecaoCard>
            </div>
         </div>
      </div>
   );
}
