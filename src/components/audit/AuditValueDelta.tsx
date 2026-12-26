"use client";

/**
 * Soma de caracteres (antigo + novo) a partir da qual o par deixa de ser
 * "antigo → novo" em linha e vira bloco empilhado. Calibrado na medida de
 * leitura real: acima disso o par já não cabe em duas linhas.
 */
const LIMIAR_TEXTO_LONGO = 120;

export interface AuditValueDeltaProps {
   /** Valor anterior; `null`/`undefined` quando o campo está nascendo agora. */
   before?: string | null;
   after: string;
   /** Texto para o valor ausente — cada domínio tem o seu ("(vazio)", "—"). */
   vazio?: string;
}

/**
 * "antigo → novo" de um campo: o que saiu, cinza e riscado; o que entrou, em
 * destaque. Texto longo vira dois blocos empilhados, cortados em três linhas
 * com o inteiro no `title`: em linha, o antigo enterrava o novo.
 */
export function AuditValueDelta({
   before,
   after,
   vazio = "(vazio)",
}: AuditValueDeltaProps) {
   // Campo nascendo (criação, ou opcional preenchido pela primeira vez) não
   // tem "de → para": mostrar "(vazio) → X" é ruído, o valor sozinho basta.
   if (before === undefined || before === null) {
      return (
         <span className="font-medium text-slate-900 tabular-nums">
            {after}
         </span>
      );
   }

   const antes = before === "" ? vazio : before;
   const depois = after === "" ? vazio : after;

   if (antes.length + depois.length > LIMIAR_TEXTO_LONGO) {
      return (
         <span className="mt-0.5 block space-y-0.5">
            <span
               title={antes}
               className="line-clamp-3 text-slate-500 line-through"
            >
               {antes}
            </span>
            <span className="sr-only"> para </span>
            <span
               title={depois}
               className="line-clamp-3 font-medium text-slate-900"
            >
               {depois}
            </span>
         </span>
      );
   }

   return (
      <>
         <span className="text-slate-500 tabular-nums line-through">
            {antes}
         </span>
         <span aria-hidden className="text-slate-500">
            {" → "}
         </span>
         <span className="sr-only"> para </span>
         <span className="font-medium text-slate-900 tabular-nums">
            {depois}
         </span>
      </>
   );
}
