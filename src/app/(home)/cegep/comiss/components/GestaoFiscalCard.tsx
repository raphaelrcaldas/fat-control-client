import { realCurrency } from "utils/financeiro";
import type { ComissSummaryStats } from "services/routes/cegep/comiss";
import { BudgetBar, type BudgetSegment } from "./BudgetBar";

interface GestaoFiscalCardProps {
   label: string;
   icon: React.ReactNode;
   stats: ComissSummaryStats;
}

/**
 * Card de KPI orçamentário (Total / Fechamentos / Aberturas). A cota de
 * "Previsto" (amarelo) só aparece quando há `previsao` — Aberturas, por
 * exemplo, não tem previsão.
 */
export function GestaoFiscalCard({
   label,
   icon,
   stats,
}: GestaoFiscalCardProps) {
   const { orcamento, soma, previsao = 0 } = stats;
   const temPrevisao = previsao > 0;

   // Exercício sem teto cadastrado ainda tem o que mostrar: o que já foi pago
   // e o que está previsto existem independentemente do orçamento. Some só o
   // que depende do teto — percentuais e "Disponível".
   const semTeto = orcamento <= 0;
   const comprometido = soma + previsao;

   const pct = (v: number) =>
      orcamento > 0 ? Math.round((v / orcamento) * 100) : 0;
   const disponivel = orcamento - soma - previsao;
   const excedido = disponivel < 0;

   // "Previsto" só entra quando existe: Aberturas não tem previsão, e um
   // segmento zerado deixaria uma legenda "PREVISTO R$ 0,00" mentindo.
   const segments: BudgetSegment[] = [
      {
         id: "pago",
         label: "Pago",
         value: soma,
         barClass: "bg-green-500",
         dotClass: "bg-green-500",
         textClass: "text-green-700",
      },
   ];
   if (temPrevisao) {
      segments.push({
         id: "previsto",
         label: "Previsto",
         value: previsao,
         barClass: "bg-yellow-400",
         dotClass: "bg-yellow-400",
         textClass: "text-yellow-700",
      });
   }

   // Célula da grade. No celular, ícone, rótulo e valor numa linha; a partir de
   // `md`, `order` leva o ícone para a direita e o valor para baixo.
   return (
      <div className="flex min-w-0 flex-wrap content-start items-center gap-x-2 p-3 md:px-4 md:py-3.5">
         <span className="text-sm text-slate-400 md:order-2 md:text-base">
            {icon}
         </span>
         <span className="text-xs font-bold text-slate-500 uppercase md:order-1 md:flex-1 md:tracking-wider">
            {label}
         </span>

         {/* Sem teto o número grande passa a ser o comprometido: exibir o teto
             zerado como destaque seria dizer que o exercício não tem nada. */}
         <span className="ml-auto text-lg leading-6 font-bold text-slate-900 md:order-3 md:mt-2 md:mb-2.5 md:ml-0 md:basis-full md:text-[22px] md:leading-7">
            {realCurrency(semTeto ? comprometido : orcamento)}
         </span>

         {/* O último filho do `BudgetBar` é a legenda. */}
         <div className="order-4 mt-1.5 basis-full md:mt-0 [&>div:last-child>div:last-child]:mt-2 md:[&>div:last-child>div:last-child]:mt-2.5">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
               <span>
                  {semTeto
                     ? "Comprometido"
                     : temPrevisao
                       ? "Consumido / Previsto"
                       : "Consumido"}
               </span>
               {!semTeto && (
                  <div className="flex gap-1 font-semibold text-slate-700 tabular-nums">
                     <span className="text-green-700">{pct(soma)}%</span>
                     {temPrevisao && (
                        <span className="text-yellow-700">
                           {pct(previsao)}%
                        </span>
                     )}
                  </div>
               )}
            </div>

            {/* Sem teto a escala da barra é o próprio comprometido: ela mostra a
             COMPOSIÇÃO (pago × previsto), não consumo de uma cota. */}
            <BudgetBar
               total={semTeto ? comprometido : orcamento}
               segments={segments}
               remainder={
                  semTeto
                     ? undefined
                     : {
                          label: excedido ? "Excedido" : "Disponível",
                          value: disponivel,
                          dotClass: excedido ? "bg-red-500" : "bg-blue-500",
                          textClass: excedido
                             ? "text-red-700"
                             : "text-blue-700",
                       }
               }
            />
         </div>
      </div>
   );
}
