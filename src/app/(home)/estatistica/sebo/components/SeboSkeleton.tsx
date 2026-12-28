import { cn } from "@/lib/utils";
import { LinhasEsqueleto } from "../../components/SecaoCard";
import { CARTAO } from "../constants";

/** Os blocos da tela em cada largura, enquanto os dados não chegam. */
export function SeboSkeleton({
   celular,
   comGrafico,
}: {
   celular: boolean;
   comGrafico: boolean;
}) {
   return (
      <div role="status" className="min-h-0 overflow-hidden">
         <span className="sr-only">Carregando estatísticas</span>
         <div
            aria-hidden
            className={cn(
               "grid items-start gap-2",
               // A tabela com os cartões padrão ocupa perto disso.
               comGrafico && "grid-cols-[--spacing(160)_minmax(0,1fr)]"
            )}
         >
            {!celular && !comGrafico && (
               <div className={CARTAO}>
                  <LinhasEsqueleto n={2} className="h-17" />
               </div>
            )}
            <div className={cn(!celular && CARTAO)}>
               <LinhasEsqueleto n={16} className="h-150" />
            </div>
            {comGrafico && (
               <div className={CARTAO}>
                  <LinhasEsqueleto n={8} className="h-120" />
               </div>
            )}
         </div>
      </div>
   );
}
