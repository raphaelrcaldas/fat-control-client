import { Resumo } from "../../components/Resumo";
import { LinhasEsqueleto, SecaoCard } from "../../components/SecaoCard";
import { totaisDoAno } from "./totais";

/** Espelha o painel enquanto os dados não chegam. */
export function Esqueleto() {
   return (
      <div role="status">
         <span className="sr-only">Carregando indicadores…</span>
         <div aria-hidden className="space-y-2">
            <Resumo itens={totaisDoAno()} />
            <SecaoCard titulo="Mês a mês">
               <LinhasEsqueleto n={12} className="h-79.5 md:h-106.75" />
            </SecaoCard>
            <div className="grid gap-2 xl:grid-cols-[3fr_7fr]">
               <SecaoCard titulo="Regime de voo">
                  <LinhasEsqueleto n={3} className="h-24" />
               </SecaoCard>
               <SecaoCard titulo="Tipo de missão">
                  <LinhasEsqueleto
                     n={6}
                     className="h-45 md:h-24 md:grid-cols-2"
                  />
               </SecaoCard>
            </div>
            <SecaoCard titulo="Produção por aeronave">
               <LinhasEsqueleto n={4} className="h-50.5 md:h-40.75" />
            </SecaoCard>
         </div>
      </div>
   );
}
