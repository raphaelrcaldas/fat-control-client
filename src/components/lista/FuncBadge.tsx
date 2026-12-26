import { getOperLabel } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { FuncType, OperType } from "services/routes/funcs";

/**
 * Função do tripulante e, quando a tela mostra, a operacionalidade. A cor é a da
 * FUNÇÃO, a mesma do catálogo em `/config`, que o resto do sistema usa para
 * agrupar tripulante por função.
 */
export function FuncBadge({ func, oper }: { func: FuncType; oper?: OperType }) {
   const { labelShort, colors } = useFuncoes();

   return (
      <span
         className={cn(
            "inline-flex items-center justify-center gap-1 rounded border px-2 py-0.5 text-[11px] leading-4 font-semibold uppercase",
            oper ? "min-w-16" : "min-w-11",
            colors(func).badge
         )}
         title={
            oper
               ? `${labelShort(func)}: ${getOperLabel(oper)}`
               : labelShort(func)
         }
      >
         {/* Sem `opacity-*` para atenuar a função: sobre o fundo claro ela
             derruba o contraste abaixo de AA. A hierarquia sai do peso. */}
         <span className={cn(oper && "font-medium")}>{func}</span>
         {oper && (
            <>
               <span aria-hidden>·</span>
               <span>{oper}</span>
            </>
         )}
      </span>
   );
}
