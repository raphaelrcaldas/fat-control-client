import clsx from "clsx";
import { HiCalendar } from "react-icons/hi";
import { MdAttachMoney } from "react-icons/md";

/**
 * Tipo do comissionamento (Período / Comparativo).
 *
 * `icone`: só o calendário ou o cifrão, sem caixa, para a lista. Os dois têm a
 * mesma largura, e a coluna alinha. Sem `icone`, a etiqueta com o nome, de
 * largura fixa, da página do comissionamento.
 */
export function TipoComissChip({
   periodo,
   icone = false,
   className,
}: {
   periodo: boolean;
   icone?: boolean;
   className?: string;
}) {
   const rotulo = periodo ? "Período" : "Comparativo";
   const Icone = periodo ? HiCalendar : MdAttachMoney;
   if (icone) {
      return (
         <span
            title={rotulo}
            className={clsx(
               "inline-flex w-4 justify-center align-top",
               periodo ? "text-sky-700" : "text-emerald-700",
               className
            )}
         >
            <Icone aria-hidden className="size-4" />
            <span className="sr-only">{rotulo}</span>
         </span>
      );
   }
   return (
      <span
         className={clsx(
            "inline-flex w-22 items-center justify-center rounded border px-2 py-0.5 text-xs font-medium shadow-sm",
            periodo
               ? "border-sky-200 bg-sky-50 text-sky-800"
               : "border-emerald-200 bg-emerald-50 text-emerald-700",
            className
         )}
      >
         {rotulo}
      </span>
   );
}

/**
 * Módulo do comissionamento, em texto colorido: "Sim"/"Não" na tabela ("S"/"N"
 * abaixo de `xl`) e, com `porExtenso`, a palavra "Módulo" no cartão do celular,
 * onde a cor diz se tem.
 *
 * O vermelho do "Não" é decisão do dono da tela: é sinal de domínio (a ausência
 * de módulo é o que se procura na varredura), não erro. Ver
 * `docs/ai/notes/ui-ux.md`.
 */
export function ModuloComiss({
   modulo,
   porExtenso = false,
   className,
}: {
   modulo: boolean;
   porExtenso?: boolean;
   className?: string;
}) {
   const rotulo = modulo ? "Com módulo" : "Sem módulo";
   return (
      <span
         title={rotulo}
         className={clsx(
            "text-xs font-normal",
            modulo ? "text-emerald-700" : "text-red-700",
            className
         )}
      >
         <span aria-hidden>
            {porExtenso ? (
               "Módulo"
            ) : (
               <>
                  {modulo ? "S" : "N"}
                  <span className="hidden xl:inline">
                     {modulo ? "im" : "ão"}
                  </span>
               </>
            )}
         </span>
         {/* "Sim" sozinho não diz nada a quem ouve a tela. */}
         <span className="sr-only">{rotulo}</span>
      </span>
   );
}

/** Situação do comissionamento (Aberto / Fechado / outros), em texto discreto. */
export function StatusComiss({
   status,
   className,
}: {
   status: string;
   className?: string;
}) {
   return (
      <span
         className={clsx(
            "text-xs font-normal capitalize",
            status === "aberto"
               ? "text-emerald-700"
               : status === "fechado"
                 ? "text-slate-500"
                 : "text-amber-700",
            className
         )}
      >
         {status}
      </span>
   );
}
