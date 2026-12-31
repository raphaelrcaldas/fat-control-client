import { Resumo, type Total } from "../../components/Resumo";
import { LinhasEsqueleto, SecaoCard } from "../../components/SecaoCard";

/** Espelha a tela, com a frota típica de quatro, enquanto os dados não
 *  chegam. */
export function Esqueleto({ totais }: { totais: Total[] }) {
   return (
      <div role="status">
         <span className="sr-only">Carregando horas por aeronave…</span>
         <div aria-hidden className="space-y-2">
            <Resumo itens={totais} />
            <SecaoCard titulo="Mês a mês">
               <LinhasEsqueleto n={12} className="h-82.25 md:h-78.25" />
            </SecaoCard>
         </div>
      </div>
   );
}
