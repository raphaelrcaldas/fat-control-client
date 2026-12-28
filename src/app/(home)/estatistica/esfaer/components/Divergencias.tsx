import { useState } from "react";
import { HiOutlineExclamation } from "react-icons/hi";
import { MESES_ABREV } from "@/../utils/dateHandler";
import { cn } from "@/lib/utils";
import type { EsfAerResumoItem } from "services/routes/estatistica/esfAer";
import { formatSignedMinutes, type FocoDivergencia } from "../utils";

const VISIVEIS = 8;

/** Faixa com os meses em que o voado difere da SAGEM; cada um leva à célula. */
export function Divergencias({
   items,
   foco,
   onLocalizar,
}: {
   items: EsfAerResumoItem[];
   foco: FocoDivergencia | null;
   onLocalizar: (esfaerId: number, mes: number) => void;
}) {
   const [todas, setTodas] = useState(false);
   const lista = items.flatMap((item) =>
      item.meses_voados.flatMap((voado, mes) => {
         const diferenca = voado - item.meses_sagem[mes];
         return diferenca ? [{ item, mes, diferenca }] : [];
      })
   );
   if (!lista.length) return null;
   const ocultas = todas ? 0 : Math.max(lista.length - VISIVEIS, 0);

   return (
      <section
         aria-label="Divergências com a SAGEM"
         className="flex flex-wrap items-center gap-2 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs max-md:hidden"
      >
         <h2 className="flex items-center gap-1.5 font-semibold text-amber-800">
            <HiOutlineExclamation aria-hidden className="size-4" />
            {lista.length === 1
               ? "1 mês não bate com a SAGEM"
               : `${lista.length} meses não batem com a SAGEM`}
         </h2>
         {lista
            .slice(0, lista.length - ocultas)
            .map(({ item, mes, diferenca }) => {
               const atual = foco?.esfaerId === item.id && foco.mes === mes;
               return (
                  <button
                     key={`${item.id}-${mes}`}
                     type="button"
                     data-divergencia-botao={`${item.id}-${mes}`}
                     aria-current={atual || undefined}
                     title={item.descricao}
                     // O nome curto se repete entre grupos; o texto visível
                     // é o final deste.
                     aria-label={`${item.descricao} · ${MESES_ABREV[mes].toUpperCase()} ${formatSignedMinutes(diferenca)}`}
                     onClick={() => onLocalizar(item.id, mes)}
                     className={cn(
                        "focus-visible:outline-primary min-h-6 rounded border px-2 py-1 font-medium text-slate-800 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1",
                        atual
                           ? "border-amber-600 bg-amber-100"
                           : "border-amber-300 bg-white hover:bg-amber-100"
                     )}
                  >
                     {item.nome} · {MESES_ABREV[mes].toUpperCase()}{" "}
                     <b
                        className={
                           diferenca > 0 ? "text-green-800" : "text-red-700"
                        }
                     >
                        {formatSignedMinutes(diferenca)}
                     </b>
                  </button>
               );
            })}
         {ocultas > 0 && (
            <button
               type="button"
               onClick={() => setTodas(true)}
               className="focus-visible:outline-primary min-h-6 rounded font-semibold text-amber-900 underline underline-offset-2 focus-visible:outline-2"
            >
               Mostrar mais {ocultas}
            </button>
         )}
      </section>
   );
}
