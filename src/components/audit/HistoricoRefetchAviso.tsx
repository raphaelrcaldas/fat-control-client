import clsx from "clsx";
import { HiExclamationCircle } from "react-icons/hi";

export interface HistoricoRefetchAvisoProps {
   /** Nova tentativa de carga; sem ela, o aviso não oferece o botão */
   onRetry?: () => void;
   /** Nova tentativa em curso (`isFetching` da query): desabilita o botão */
   isRetrying?: boolean;
   /** Texto do aviso; o padrão é o das trilhas de auditoria */
   mensagem?: string;
   /** Classes extras do container (ex.: margem inferior) */
   className?: string;
}

/**
 * Aviso discreto de refetch que falhou com a trilha ainda em cache. O bloco
 * `alert` de `Historico` é só para falha sem dado.
 */
export function HistoricoRefetchAviso({
   onRetry,
   isRetrying = false,
   mensagem = "Não foi possível atualizar o histórico",
   className,
}: HistoricoRefetchAvisoProps) {
   return (
      <p
         role="status"
         className={clsx(
            className,
            "flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
         )}
      >
         <HiExclamationCircle aria-hidden className="size-3.5 shrink-0" />
         <span className="min-w-0 flex-1 truncate">{mensagem}</span>
         {onRetry && (
            <button
               type="button"
               // `aria-disabled`, não `disabled`: botão desabilitado perde o
               // foco do teclado no meio da nova tentativa.
               aria-disabled={isRetrying}
               onClick={isRetrying ? undefined : onRetry}
               className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 aria-disabled:opacity-50"
            >
               Tentar novamente
            </button>
         )}
      </p>
   );
}
