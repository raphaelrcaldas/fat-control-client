import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const COR_MARCA =
   "border-primary-300 bg-primary-50 text-primary-700 hover:bg-primary-100";

/** Botão de filtro que liga e desliga; `cor` vale só quando ligado. */
export function ChipFiltro({
   ativo,
   cor = COR_MARCA,
   className,
   ...props
}: ComponentProps<typeof Button> & { ativo: boolean; cor?: string }) {
   return (
      <Button
         variant="outline"
         size="sm"
         aria-pressed={ativo}
         className={cn(
            "h-[34px] min-w-9 px-2 font-semibold",
            ativo ? cor : "text-slate-600",
            className
         )}
         {...props}
      />
   );
}
