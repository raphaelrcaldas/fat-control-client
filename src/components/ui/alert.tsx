import type { ReactNode } from "react";
import { HiExclamation, HiInformationCircle, HiX } from "react-icons/hi";
import { cn } from "@/lib/utils";

const TONS = {
   info: "border-sky-200 bg-sky-50 text-sky-800",
   warning: "border-amber-200 bg-amber-50 text-amber-800",
   danger: "border-red-200 bg-red-50 text-red-800",
};

/** Faixa de aviso dentro da página ou da janela. Falha de carga com "Tentar
 *  novamente" é `StaleNotice` ou `ErrorState`. */
export function Alert({
   tone,
   onDismiss,
   className,
   children,
}: {
   tone: keyof typeof TONS;
   /** Mostra o X. */
   onDismiss?: () => void;
   className?: string;
   children: ReactNode;
}) {
   const Icon = tone === "info" ? HiInformationCircle : HiExclamation;
   return (
      <div
         role={tone === "danger" ? "alert" : "status"}
         data-slot="alert"
         className={cn(
            "flex items-start gap-2 rounded border p-3 text-xs",
            TONS[tone],
            className
         )}
      >
         <Icon aria-hidden className="size-4 shrink-0" />
         <div className="min-w-0 flex-1 wrap-anywhere">{children}</div>
         {onDismiss && (
            <button
               type="button"
               aria-label="Fechar aviso"
               onClick={onDismiss}
               className="-my-1 grid size-6 shrink-0 place-items-center rounded hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-current"
            >
               <HiX aria-hidden className="size-4" />
            </button>
         )}
      </div>
   );
}
