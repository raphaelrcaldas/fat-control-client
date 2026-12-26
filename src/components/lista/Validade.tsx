import { cn } from "@/lib/utils";
import { formatDate, getDateStatus, getStatusConfig } from "@/utils/dateStatus";

export const Vazio = () => <span className="text-slate-400">—</span>;

/** Data de validade numa lista. A cor e o ícone aparecem só no que pede ação:
 *  data em dia fica neutra. */
export function Validade({ data }: { data?: string | null }) {
   const situacao = getDateStatus(data);
   if (situacao === "empty") return <Vazio />;
   if (situacao === "valid")
      return (
         <span className="text-slate-600 tabular-nums">{formatDate(data)}</span>
      );
   const { color, icon: Icon, label } = getStatusConfig(situacao);
   return (
      <span
         title={label}
         className={cn(
            "inline-flex items-center gap-1 font-semibold tabular-nums",
            color
         )}
      >
         <Icon aria-hidden className="size-3.5 shrink-0" />
         <span className="sr-only">{label}: </span>
         {formatDate(data)}
      </span>
   );
}

/** Situação de uma data em palavra, abaixo do campo em que ela é digitada. */
export function SituacaoValidade({ data }: { data?: string | null }) {
   const { color, label } = getStatusConfig(getDateStatus(data));
   return <span className={cn("font-medium", color)}>{label}</span>;
}
