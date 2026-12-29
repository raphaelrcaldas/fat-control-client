import clsx from "clsx";
import { useDroppable } from "@dnd-kit/core";
import { HiX } from "react-icons/hi";
import type { FuncType } from "@/constants/tripulantes/funcoes";
import { useFuncoes } from "@/hooks/queries";

import type { DraftAssignedTrip } from "../../context/types";
import { FuncBordoSelect } from "./FuncBordoSelect";
import { colorMap, headerColorMap, trigColorMap } from "./funcGroupColors";
import { InlineTripSearch } from "@/components/busca/InlineTripSearch";

export function FuncGroupDropZone({
   func,
   trips,
   onFuncBordoChange,
   onRemoveAll,
   onRemove,
   onAddTrip,
   assignedIds,
   foraDoCatalogo = false,
}: {
   func: FuncType;
   trips: DraftAssignedTrip[];
   onFuncBordoChange: (tripId: number, funcBordo: string) => void;
   onRemoveAll: () => void;
   onRemove: (tripId: number) => void;
   onAddTrip: (
      trip: {
         id?: number;
         trig: string;
         user: { nome_guerra: string; p_g: string };
      },
      func: FuncType
   ) => void;
   assignedIds: Set<number>;
   /**
    * Funcao que a unidade nao opera mais, presente numa missao antiga. O card
    * existe para o tripulante continuar visivel e removivel; nao recebe
    * atribuicao nova (sem drop e sem busca).
    */
   foraDoCatalogo?: boolean;
}) {
   const { isOver, setNodeRef } = useDroppable({
      id: `group-${func}`,
      data: { targetFunc: func },
      disabled: foraDoCatalogo,
   });

   const { byCod, label, posicoes: posicoesDe } = useFuncoes();
   const funcLabel = label(func);
   const posicoes = posicoesDe(func);
   const color = byCod[func]?.cor ?? "gray";

   const zoneClass = isOver
      ? "border-blue-400 bg-blue-100 ring-2 ring-blue-300"
      : (colorMap[color] ?? "border-gray-200 bg-gray-50");

   return (
      <div
         ref={setNodeRef}
         className={clsx("flex min-h-18 flex-col border shadow-sm", zoneClass)}
      >
         <div
            className={clsx(
               "flex items-center justify-between px-2 py-1 text-xs font-semibold",
               headerColorMap[color] ?? "bg-gray-100 text-gray-600"
            )}
         >
            <span
               title={
                  foraDoCatalogo
                     ? "Função que a unidade não opera mais"
                     : undefined
               }
            >
               {funcLabel}
               {trips.length > 0 && (
                  <span className="ml-1 font-normal">({trips.length})</span>
               )}
               {foraDoCatalogo && (
                  <span className="ml-1 font-normal">· fora do catálogo</span>
               )}
            </span>
            {trips.length > 0 && (
               <button
                  type="button"
                  onClick={onRemoveAll}
                  className="-my-1 grid size-6 place-items-center rounded opacity-60 hover:opacity-100"
                  title="Limpar todos"
                  aria-label={`Limpar todos de ${funcLabel}`}
               >
                  <HiX className="h-3 w-3" />
               </button>
            )}
         </div>

         <div className="flex flex-col gap-1 p-1">
            {/* Assigned trips */}
            {trips.map((t) => (
               <div
                  key={t.tripId}
                  className="flex items-center gap-0.5 border border-slate-200 bg-white px-1 py-1 text-xs uppercase shadow"
               >
                  <span
                     className="min-w-0 flex-1 font-medium text-gray-700 sm:truncate"
                     title={`${t.pGraduacao} ${t.nomeGuerra}`}
                  >
                     {t.pGraduacao} {t.nomeGuerra}
                  </span>
                  {posicoes.length > 0 ? (
                     <FuncBordoSelect
                        label={`Posição a bordo de ${t.nomeGuerra}`}
                        value={t.funcBordo}
                        options={posicoes}
                        onChange={(codigo) =>
                           onFuncBordoChange(t.tripId, codigo)
                        }
                     />
                  ) : (
                     <span className="shrink-0 text-xs text-gray-500">
                        {t.funcBordo || "--"}
                     </span>
                  )}
                  <button
                     type="button"
                     onClick={() => onRemove(t.tripId)}
                     title={`Remover ${t.nomeGuerra.toUpperCase()}`}
                     aria-label={`Remover ${t.nomeGuerra} da função ${funcLabel}`}
                     className="-my-1 -mr-0.5 grid size-6 shrink-0 place-items-center text-gray-400 hover:text-red-500"
                  >
                     <HiX className="h-3 w-3" />
                  </button>
               </div>
            ))}

            {trips.length === 0 && (
               <p className="py-1 text-center text-xs text-gray-600">
                  {/* gray-600 no <p>, valendo para os dois textos: sobre o
                      fundo tingido do card (blue-50 etc.) o gray-500 fica em
                      4.44:1 e reprova AA por 0.06 */}
                  <span className="pointer-coarse:hidden">
                     Arraste tripulantes para cá
                  </span>
                  <span className="hidden pointer-coarse:inline">
                     Use + Adicionar abaixo
                  </span>
               </p>
            )}

            {!foraDoCatalogo && (
               <InlineTripSearch
                  // em quatro colunas o cartão é estreito demais para a lupa e o texto
                  className="xl:max-2xl:[&_input]:pl-2 xl:max-2xl:[&_svg]:hidden"
                  func={func}
                  funcLabel={funcLabel}
                  trigClass={trigColorMap[color] ?? "text-gray-600"}
                  assignedIds={assignedIds}
                  onAdd={(trip) => onAddTrip(trip, func)}
               />
            )}
         </div>
      </div>
   );
}
