import clsx from "clsx";

interface BudgetLegendItemProps {
   /** Rótulo curto da fatia (Pago, Previsto, Disponível, nome do cenário…). */
   label: string;
   /** Valor já formatado. */
   valor: string;
   dotClass: string;
   textClass: string;
   /** A legenda está em três colunas: rótulo em cima, valor embaixo. */
   emColunas: boolean;
   /** Posicionamento no container da legenda (ex: `col-start-3`). */
   className?: string;
}

/**
 * Item de legenda das barras de orçamento — usado pelo `GestaoFiscalCard` e
 * pela `BudgetBar` do sandbox de propostas, que precisam ler igual.
 *
 * Em colunas, rótulo em cima e valor embaixo. Em cartão estreito, onde os três
 * valores se sobrepunham, cada item ocupa a linha toda, com o valor à direita.
 */
export function BudgetLegendItem({
   label,
   valor,
   dotClass,
   textClass,
   emColunas,
   className,
}: BudgetLegendItemProps) {
   return (
      <div
         className={clsx(
            "flex items-center",
            emColunas
               ? "flex-col justify-start gap-0.5 text-center"
               : "justify-between gap-2",
            textClass,
            className
         )}
      >
         <span className="flex items-center gap-1.5 text-xs leading-4 font-bold tracking-wide uppercase">
            <span
               aria-hidden
               className={clsx("h-2 w-2 shrink-0 rounded-full", dotClass)}
            />
            {label}
         </span>
         <span className="text-xs leading-4 font-semibold whitespace-nowrap tabular-nums">
            {valor}
         </span>
      </div>
   );
}
