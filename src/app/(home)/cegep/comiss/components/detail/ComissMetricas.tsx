import clsx from "clsx";
import { VALOR_DIARIA, realCurrency, umaCasa } from "utils/financeiro";
import { plural } from "utils/plural";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { Alert } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { buildMetricas } from "./metricas";
import { SectionWrapper } from "../../../components/SectionWrapper";
import { COR_BARRA, progressColor } from "../../comissDerivacoes";

/**
 * Peso de Previsto, Computado e Restante, o mesmo da listagem: referência,
 * cumprido e o dado de ação em destaque.
 */
const PESO = [
   "font-medium text-slate-500",
   "font-semibold text-slate-700",
   "font-bold text-slate-900",
];

export function ComissMetricas({ comiss }: { comiss: ComissWithMiss }) {
   const completude = `${comiss.completude.toLocaleString("pt-BR")}%`;

   return (
      <SectionWrapper title="Métricas">
         <div className="space-y-3">
            {!comiss.dias_cumprir && (
               <Alert tone="info" className="p-2">
                  Cálculo baseado na menor diária ({realCurrency(VALOR_DIARIA)})
               </Alert>
            )}

            <div className="grid grid-cols-3 gap-2 sm:gap-4">
               {buildMetricas(comiss).map(({ label, valor, dias }, i) => (
                  <div key={label} className="text-center">
                     <div
                        className={clsx(
                           "text-sm tabular-nums sm:text-base",
                           (valor ?? dias) < 0
                              ? "font-bold text-red-600"
                              : PESO[i]
                        )}
                     >
                        {valor === undefined ? dias : realCurrency(valor)}
                        <span
                           className={clsx(
                              "text-xs font-normal text-gray-500",
                              valor === undefined ? "ml-1" : "block"
                           )}
                        >
                           {valor === undefined
                              ? plural(dias, ["dia", "dias"])
                              : `≈ ${umaCasa(valor / VALOR_DIARIA)} dias`}
                        </span>
                     </div>
                     <div className="mt-1 text-xs text-gray-500 uppercase sm:tracking-wide">
                        {label}
                     </div>
                  </div>
               ))}
            </div>

            <div className="space-y-1.5">
               <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-600">Completude</span>
                  <span className="font-semibold text-gray-900 tabular-nums">
                     {completude}
                  </span>
               </div>
               <Progress
                  value={comiss.completude}
                  label={`Completude ${completude}`}
                  barClassName={COR_BARRA[progressColor(comiss)]}
                  className="h-4"
               />
            </div>
         </div>
      </SectionWrapper>
   );
}
