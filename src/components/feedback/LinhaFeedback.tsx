import type { ReactNode } from "react";
import { HiChevronRight } from "react-icons/hi";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { Feedback, FeedbackStatus } from "services/routes/feedbacks";
import { STATUS_META } from "./feedbackMeta";

export function EtiquetaStatus({ status }: { status: FeedbackStatus }) {
   return (
      <span
         className={cn(
            "shrink-0 rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
            STATUS_META[status].badge
         )}
      >
         {STATUS_META[status].label}
      </span>
   );
}

/** Um feedback numa lista: a linha inteira abre a conversa. */
export function LinhaFeedback({
   feedback,
   inicio,
   marca,
   previa,
   lateral,
   rodape,
   onOpen,
}: {
   feedback: Feedback;
   inicio?: ReactNode;
   /** Sinal de não lido, antes do título. */
   marca?: ReactNode;
   previa: ReactNode;
   /** Ao lado da prévia. */
   lateral?: ReactNode;
   /** Terceira linha. */
   rodape?: ReactNode;
   onOpen: () => void;
}) {
   return (
      <li>
         <button
            type="button"
            aria-haspopup="dialog"
            onClick={onOpen}
            className="focus-visible:outline-primary-600 flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-600 outline-none hover:bg-gray-50 focus-visible:outline-[2px] focus-visible:-outline-offset-2 focus-visible:[outline-style:solid]"
         >
            {inicio}
            <span className="min-w-0 flex-1">
               <span className="flex items-center gap-2">
                  <span
                     className="min-w-0 flex-1 truncate font-semibold text-slate-900"
                     title={feedback.titulo}
                  >
                     {marca}
                     {feedback.titulo}
                  </span>
                  <EtiquetaStatus status={feedback.status} />
               </span>
               <span className="mt-0.5 flex items-center gap-2.5">
                  <span className="min-w-0 flex-1 truncate">{previa}</span>
                  {lateral}
               </span>
               {rodape}
            </span>
            <HiChevronRight
               aria-hidden
               className="size-4 shrink-0 text-slate-400"
            />
         </button>
      </li>
   );
}

export function EsqueletoLinhas() {
   return (
      <ul aria-hidden className="divide-y divide-slate-100">
         {[0, 1, 2, 3].map((i) => (
            <li key={i} className="space-y-1.5 px-3.5 py-2.5">
               <Skeleton className="h-4 w-2/5" />
               <Skeleton className="h-3 w-4/5" />
            </li>
         ))}
      </ul>
   );
}
