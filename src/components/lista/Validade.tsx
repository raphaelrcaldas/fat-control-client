import { cn } from "@/lib/utils";
import {
   formatDate,
   getDateStatus,
   getStatusConfig,
   type DateStatus,
} from "@/utils/dateStatus";

export const Vazio = () => <span className="text-slate-400">—</span>;

/** Data de validade numa lista. A cor e o ícone aparecem só no que pede ação:
 *  data em dia fica neutra. */
export function Validade({
   data,
   situacao = getDateStatus(data),
   curta,
}: {
   data?: string | null;
   /** Quando a regra de prazo da tela é outra. */
   situacao?: DateStatus;
   /** Ano com dois dígitos abaixo de `xl`, onde muitas datas não cabem. */
   curta?: boolean;
}) {
   if (situacao === "empty") return <Vazio />;
   const inteira = formatDate(data);
   const texto = curta ? (
      <span>
         {inteira.slice(0, -4)}
         <span className="max-xl:hidden">{inteira.slice(-4, -2)}</span>
         {inteira.slice(-2)}
      </span>
   ) : (
      inteira
   );
   if (situacao === "valid")
      return <span className="text-slate-600 tabular-nums">{texto}</span>;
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
         {texto}
      </span>
   );
}

/** Situação de uma data em palavra, abaixo do campo em que ela é digitada. */
export function SituacaoValidade({
   data,
   situacao = getDateStatus(data),
   texto,
}: {
   data?: string | null;
   /** Quando a regra de prazo da tela é outra. */
   situacao?: DateStatus;
   /** No lugar do nome da situação. */
   texto?: string;
}) {
   const { color, label } = getStatusConfig(situacao);
   return <span className={cn("font-medium", color)}>{texto ?? label}</span>;
}
