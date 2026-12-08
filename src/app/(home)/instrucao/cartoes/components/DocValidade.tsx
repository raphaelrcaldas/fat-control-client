import { memo } from "react";
import { isoDateToString } from "utils/dateHandler";
import { STATUS_LABELS } from "../cartoes.config";
import {
   formatDate,
   getCartaoStatus,
   getDaysLabel,
} from "../utils/cartaoStatus";
import { getStatusColors } from "../utils/statusColors";

interface DocValidadeProps {
   /** Data de validade ISO (`YYYY-MM-DD`) ou `null`. */
   validade: string | null;
   /**
    * Só idioma: nível (A1…C2). Presente — mesmo `null` —, o marcador vira o
    * chip do nível no lugar do ponto.
    */
   nivel?: string | null;
}

/**
 * Validade de um documento — o que a tabela mostra numa célula e o card numa
 * casa da grade: marcador de status + data `DD/MM/AA`.
 *
 * O marcador é o ponto colorido nas provas e o chip do nível nos idiomas (o
 * nível é o dado que distingue um idioma do outro, e a cor dele já diz o
 * status). A data completa e o prazo ficam no `title`; o status vai também em
 * `sr-only`, porque a cor sozinha não chega ao leitor de tela.
 */
const DocValidade = memo(function DocValidade({
   validade,
   nivel,
}: DocValidadeProps) {
   const status = getCartaoStatus(validade);
   const colors = getStatusColors(status);
   const idioma = nivel !== undefined;

   if (!validade && !(idioma && nivel)) {
      return (
         <span className="text-sm text-gray-400" title="Sem data">
            <span aria-hidden>—</span>
            <span className="sr-only">Sem data</span>
         </span>
      );
   }

   return (
      <span
         className="inline-flex items-center gap-1 whitespace-nowrap"
         title={
            validade
               ? `${formatDate(validade)} · ${getDaysLabel(validade)}`
               : "Sem data"
         }
      >
         {idioma ? (
            <span
               className="shrink-0 rounded border px-0.5 font-mono text-[11px] leading-4 font-bold md:text-[10px] lg:text-[11px]"
               style={{
                  backgroundColor: colors.badgeBg,
                  borderColor: colors.badgeBorder,
                  color: colors.text,
               }}
            >
               {nivel ? (
                  <>
                     <span className="sr-only">Nível </span>
                     {nivel}
                  </>
               ) : (
                  <>
                     <span aria-hidden>—</span>
                     <span className="sr-only">Sem nível</span>
                  </>
               )}
            </span>
         ) : (
            <span
               aria-hidden
               className="h-1.5 w-1.5 shrink-0 rounded-full"
               style={{ backgroundColor: colors.dot }}
            />
         )}
         {/* Espaços explícitos: no flex não ocupam lugar, mas separam as
             palavras no nome acessível de quem contém a célula (o card). */}{" "}
         <span
            className="font-mono text-sm font-medium tabular-nums md:text-xs lg:text-sm"
            style={{ color: colors.text }}
         >
            {validade ? isoDateToString(validade) : "—"}
         </span>{" "}
         <span className="sr-only">{STATUS_LABELS[status]}</span>
      </span>
   );
});

export default DocValidade;
