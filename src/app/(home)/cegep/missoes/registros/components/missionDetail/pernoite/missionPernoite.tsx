import { memo } from "react";
import { Pernoite } from "services/routes/cegep/missoes";
import { FormPernoite } from "./formPernoite";
import { useState } from "react";
import clsx from "clsx";
import { formatDayMonthShort } from "utils/dateHandler";
import { MdCalendarToday } from "react-icons/md";
import type { RegraMeiaDiaria } from "../../../../meiaDiariaMesmoDia";
import type { CorCidade } from "../../../../coresPernoites";

interface MissionPernoiteProps {
   pnt: Pernoite;
   pnts: Pernoite[];
   edit: boolean;
   afast: string;
   regres: string;
   setPnts: React.Dispatch<React.SetStateAction<Pernoite[]>>;
   regraMeiaDiaria: RegraMeiaDiaria;
   /** Cor da cidade na faixa do período: vira legenda. */
   cor?: CorCidade;
   /** Em destaque pelo hover num quadrado da faixa (ou neste item). */
   destacado?: boolean;
   onDestacar?: (pnts: Pernoite[]) => void;
}

export const MissionPernoite = memo(function MissionPernoite({
   pnt,
   pnts,
   afast,
   regres,
   edit,
   setPnts,
   regraMeiaDiaria,
   cor,
   destacado = false,
   onDestacar,
}: MissionPernoiteProps) {
   const [showFormPnt, setShowFormPnt] = useState<boolean>(false);

   const dataIni = formatDayMonthShort(pnt.data_ini);
   const dataFim = formatDayMonthShort(pnt.data_fim);

   // O `fieldset` travado no envio não alcança uma `div`.
   function editPntShow(e: React.SyntheticEvent): void {
      if (edit && !e.currentTarget.closest("fieldset:disabled")) {
         setShowFormPnt(true);
      }
   }

   return (
      <>
         <div
            className={clsx(
               "group relative flex justify-between gap-3",
               "rounded border px-3 py-2 shadow-sm transition-colors duration-150",
               destacado
                  ? ["bg-slate-50 ring-2 ring-inset", cor?.borda, cor?.anel]
                  : "border-slate-200 bg-white",
               edit &&
                  "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            )}
            onClick={editPntShow}
            // O contêiner da lista solta o destaque (sem piscar entre itens).
            onMouseEnter={onDestacar && (() => onDestacar([pnt]))}
            {...(edit && {
               role: "button",
               tabIndex: 0,
               "aria-label": `Editar pernoite em ${pnt.cidade?.nome}, ${pnt.cidade?.uf}, de ${dataIni} a ${dataFim}`,
               onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === "Enter" || e.key === " ") {
                     e.preventDefault();
                     editPntShow(e);
                  }
               },
               onFocus: onDestacar && (() => onDestacar([pnt])),
               onBlur: onDestacar && (() => onDestacar([])),
            })}
         >
            {/* Header com ícone e datas */}
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-6">
               <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {cor ? (
                     <span
                        aria-hidden
                        className={clsx(
                           "size-3.5 shrink-0 rounded-sm",
                           cor.fundo
                        )}
                     />
                  ) : (
                     <MdCalendarToday className="text-xs text-gray-500" />
                  )}
                  <span className="font-mono text-xs tracking-tighter whitespace-nowrap text-gray-700 tabular-nums sm:tracking-normal">
                     {dataIni}
                  </span>
                  <span className="text-gray-400">→</span>
                  <span className="font-mono text-xs tracking-tighter whitespace-nowrap text-gray-700 tabular-nums sm:tracking-normal">
                     {dataFim}
                  </span>
               </div>

               {/* Localização */}
               <div className="flex min-w-0 items-center">
                  <span
                     className="truncate text-xs text-gray-800"
                     title={`${pnt.cidade.nome}, ${pnt.cidade.uf}`}
                  >
                     {pnt.cidade.nome}, {pnt.cidade.uf}
                  </span>
               </div>
            </div>

            {/* Tags e Valor */}
            <div className="flex shrink-0 items-center justify-center gap-2">
               {pnt.acrec_desloc && (
                  <span
                     title="Acréscimo Deslocamento"
                     className="flex items-center gap-1 rounded bg-green-700 px-3 py-1 text-xs font-semibold text-white shadow-sm"
                  >
                     <span aria-hidden>AC</span>
                     <span className="sr-only">Acréscimo Deslocamento</span>
                  </span>
               )}

               {pnt.meia_diaria && (
                  <span
                     title="Meia Diária"
                     className="flex items-center gap-1 rounded bg-amber-700 px-3 py-1 text-xs font-semibold text-white shadow-sm"
                  >
                     <span aria-hidden>MD</span>
                     <span className="sr-only">Meia Diária</span>
                  </span>
               )}
            </div>
         </div>

         {showFormPnt && (
            <FormPernoite
               showFormPnt={showFormPnt}
               setShowFormPnt={setShowFormPnt}
               afast={afast}
               regres={regres}
               pnt={pnt}
               pnts={pnts}
               setPnts={setPnts}
               regraMeiaDiaria={regraMeiaDiaria}
            />
         )}
      </>
   );
});
