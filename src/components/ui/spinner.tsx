import { cn } from "@/lib/utils";

/** Giro na cor do texto ao redor. Decorativo: quem usa escreve o estado ao
 *  lado ("Salvando…"). */
export function Spinner({ className }: { className?: string }) {
   return (
      <span
         aria-hidden
         data-slot="spinner"
         className={cn(
            "size-4 shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current",
            className
         )}
      />
   );
}
