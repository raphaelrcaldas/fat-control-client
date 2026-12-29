import { cn } from "@/lib/utils";

/** Barra de progresso de 0 a 100. A altura padrão é 6px (`className` troca). */
export function Progress({
   value,
   label,
   barClassName,
   className,
}: {
   value: number;
   /** Nome acessível. */
   label: string;
   /** Cor da barra. */
   barClassName: string;
   className?: string;
}) {
   const largura = Math.min(100, Math.max(0, value));
   return (
      <div
         role="progressbar"
         aria-label={label}
         aria-valuenow={largura}
         aria-valuemin={0}
         aria-valuemax={100}
         className={cn(
            "h-1.5 overflow-hidden rounded-full bg-gray-200",
            className
         )}
      >
         <div
            className={cn("h-full rounded-full", barClassName)}
            style={{ width: `${largura}%` }}
         />
      </div>
   );
}
