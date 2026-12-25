"use client";

import { HiExclamationCircle } from "react-icons/hi";
import clsx from "clsx";

interface StaleNoticeProps {
   message?: string;
   onRetry: () => void;
   retrying?: boolean;
   className?: string;
   /** `alert` (texto vermelho) quando falta um dado da tela, e não só a
    *  atualização dele. */
   role?: "status" | "alert";
}

/**
 * Falha de uma linha, com nova tentativa: a atualização que falhou com o dado
 * anterior em tela (trocar a lista pelo `ErrorState` jogaria fora um dado que
 * ainda serve) ou uma parte pequena da tela que não carregou.
 */
export function StaleNotice({
   message = "Não foi possível atualizar a lista",
   onRetry,
   retrying = false,
   className,
   role = "status",
}: StaleNoticeProps) {
   return (
      <p
         role={role}
         className={clsx(
            "flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs",
            role === "alert" ? "text-red-700" : "text-slate-500",
            className
         )}
      >
         <HiExclamationCircle aria-hidden className="size-3.5 shrink-0" />
         <span className="min-w-0 flex-1 wrap-anywhere">{message}</span>
         <button
            type="button"
            // `aria-disabled`, e não `disabled`, que tiraria o foco do teclado
            onClick={() => !retrying && onRetry()}
            aria-disabled={retrying}
            className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 aria-disabled:opacity-50"
         >
            Tentar novamente
         </button>
      </p>
   );
}
