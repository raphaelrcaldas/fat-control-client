import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { AeronavePublic } from "services/routes/aeronaves";
import { SITUACOES, type SituacaoValue } from "../schemas/aeronaveSchema";

export const FAIXA_ID = "faixa-situacao";

/**
 * Total de cada situação, que também filtra a lista. Os números são sempre da
 * frota inteira: se encolhessem com o filtro, perderiam o contexto do todo.
 */
export function FaixaSituacao({
   frota,
   value,
   onChange,
}: {
   /** Ausente enquanto carrega. */
   frota: AeronavePublic[] | undefined;
   value: SituacaoValue | "";
   onChange: (sit: SituacaoValue | "") => void;
}) {
   const opcoes = [
      {
         value: "" as const,
         plural: "Todas",
         curto: "Todas",
         ponto: null,
         total: frota?.length,
      },
      ...SITUACOES.map((s) => ({
         ...s,
         total: frota?.filter((a) => a.active && a.sit === s.value).length,
      })),
   ];

   return (
      <fieldset
         id={FAIXA_ID}
         disabled={!frota}
         className="grid min-w-0 grid-cols-5 divide-x divide-slate-200 overflow-hidden rounded border border-slate-200 bg-white text-xs shadow-sm"
      >
         <legend className="sr-only">
            Situação das aeronaves ativas. Escolha uma para filtrar a lista.
         </legend>
         {opcoes.map((o) => (
            <label
               key={o.value}
               className={cn(
                  "has-[:focus-visible]:outline-primary-600 relative flex min-w-0 cursor-pointer flex-col items-center border-b-3 px-1 pt-1.5 pb-1 transition-colors select-none in-disabled:cursor-default has-[:focus-visible]:outline-[2px] has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:[outline-style:solid] md:flex-row md:justify-between md:gap-2 md:px-3.5 md:pt-2",
                  value === o.value
                     ? "border-b-primary-600 bg-primary-50 font-semibold text-slate-900"
                     : "border-b-transparent text-slate-600 hover:bg-slate-50"
               )}
            >
               <input
                  type="radio"
                  name={FAIXA_ID}
                  checked={value === o.value}
                  onChange={() => onChange(o.value)}
                  className="sr-only"
               />
               <span className="flex max-w-full min-w-0 items-center gap-1 md:gap-2">
                  {o.ponto && (
                     <span
                        aria-hidden
                        className={cn(
                           "size-2 shrink-0 rounded-full max-[359px]:hidden",
                           o.ponto
                        )}
                     />
                  )}
                  <span aria-hidden className="md:hidden">
                     {o.curto}
                  </span>
                  <span className="truncate max-md:sr-only">{o.plural}</span>
               </span>{" "}
               {o.total === undefined ? (
                  <Skeleton className="my-1 h-5 w-5" />
               ) : (
                  <span
                     className={cn(
                        "text-lg font-bold tabular-nums",
                        o.total > 0 ? "text-slate-900" : "text-slate-500"
                     )}
                  >
                     {o.total}
                  </span>
               )}
            </label>
         ))}
      </fieldset>
   );
}
