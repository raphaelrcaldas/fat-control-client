"use client";

import clsx from "clsx";
import { IoClose } from "react-icons/io5";
import { type CrewMember } from "services/routes/trips";
import { InlineTripSearch } from "@/components/busca/InlineTripSearch";
import { useFuncoes } from "@/hooks/queries";
import { type FuncType } from "@/constants/tripulantes";

interface TripulanteSelectProps {
   funcao: FuncType;
   tripulantes: CrewMember[];
   onAdd: (tripulante: CrewMember) => void;
   onRemove: (tripulanteId: number) => void;
   disabled?: boolean;
   excludeIds?: number[];
   required?: boolean;
   hasError?: boolean;
}

// Classes estáticas por cor de tema (Tailwind exige classes analisáveis,
// então a cor que vem do catálogo é mapeada aqui em vez de interpolada)
interface AccentClasses {
   bar: string;
   headerText: string;
   chipBg: string;
   chipBorder: string;
   chipText: string;
   addHover: string;
}

const ACCENT_CLASSES: Record<string, AccentClasses> = {
   blue: {
      bar: "bg-blue-500",
      headerText: "text-blue-700",
      chipBg: "bg-blue-50",
      chipBorder: "border-blue-200",
      chipText: "text-blue-700",
      addHover: "hover:border-blue-400 hover:text-blue-600",
   },
   amber: {
      bar: "bg-amber-500",
      headerText: "text-amber-700",
      chipBg: "bg-amber-50",
      chipBorder: "border-amber-200",
      chipText: "text-amber-700",
      addHover: "hover:border-amber-400 hover:text-amber-600",
   },
   emerald: {
      bar: "bg-emerald-500",
      headerText: "text-emerald-700",
      chipBg: "bg-emerald-50",
      chipBorder: "border-emerald-200",
      chipText: "text-emerald-700",
      addHover: "hover:border-emerald-400 hover:text-emerald-600",
   },
   purple: {
      bar: "bg-purple-500",
      headerText: "text-purple-700",
      chipBg: "bg-purple-50",
      chipBorder: "border-purple-200",
      chipText: "text-purple-700",
      addHover: "hover:border-purple-400 hover:text-purple-600",
   },
   cyan: {
      bar: "bg-cyan-500",
      headerText: "text-cyan-700",
      chipBg: "bg-cyan-50",
      chipBorder: "border-cyan-200",
      chipText: "text-cyan-700",
      addHover: "hover:border-cyan-400 hover:text-cyan-600",
   },
   red: {
      bar: "bg-primary-600",
      headerText: "text-primary-700",
      chipBg: "bg-primary-50",
      chipBorder: "border-primary-200",
      chipText: "text-primary-700",
      addHover: "hover:border-primary-400 hover:text-primary-600",
   },
};

const DEFAULT_ACCENT = ACCENT_CLASSES.blue;

export function TripulanteSelect({
   funcao,
   tripulantes,
   onAdd,
   onRemove,
   disabled = false,
   excludeIds = [],
   required = false,
   hasError = false,
}: TripulanteSelectProps) {
   const { byCod, labelShort } = useFuncoes();
   const accent = ACCENT_CLASSES[byCod[funcao]?.cor ?? ""] ?? DEFAULT_ACCENT;

   // Se não está em modo de edição e não há tripulantes, não renderiza nada
   if (disabled && tripulantes.length === 0) {
      return null;
   }

   return (
      <div
         data-funcao={funcao}
         className={clsx(
            "border bg-white shadow-sm transition-colors",
            hasError ? "border-red-300" : "border-gray-200"
         )}
      >
         {/* Faixa de função (manifesto) */}
         <div className="flex items-center justify-between gap-1 border-b border-gray-100 px-3 py-2">
            <span
               className={clsx(
                  "flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase",
                  accent.headerText
               )}
            >
               <span
                  className={clsx("h-3.5 w-1 rounded-full", accent.bar)}
                  aria-hidden="true"
               />
               {labelShort(funcao)}
               {required && !disabled && (
                  <span className="text-red-500">*</span>
               )}
            </span>
            {tripulantes.length > 0 && (
               <span className="font-mono text-[11px] font-semibold text-gray-400">
                  {tripulantes.length}
               </span>
            )}
         </div>

         <div className="flex flex-col gap-1.5 p-2">
            {/* Tripulantes selecionados */}
            {tripulantes.map((trip) => (
               <div
                  key={trip.id}
                  className={clsx(
                     "flex items-center gap-2 rounded border px-2 py-1.5",
                     accent.chipBg,
                     accent.chipBorder
                  )}
               >
                  <span
                     className={clsx(
                        "hidden font-mono text-xs leading-none font-bold uppercase lg:inline",
                        accent.chipText
                     )}
                  >
                     {trip.trig}
                  </span>
                  <span
                     className="min-w-0 flex-1 truncate text-xs leading-none font-medium text-gray-700 uppercase"
                     title={`${trip.user.p_g} ${trip.user.nome_guerra}`.toUpperCase()}
                  >
                     {trip.user.p_g} {trip.user.nome_guerra}
                  </span>
                  {!disabled && (
                     <button
                        type="button"
                        onClick={(e) => {
                           // O X sai da tela com o chip: sem isto o foco cai no
                           // <body>.
                           e.currentTarget
                              .closest("[data-funcao]")
                              ?.querySelector<HTMLElement>(
                                 "button[aria-label^='Adicionar'], [role='combobox']"
                              )
                              ?.focus();
                           onRemove(trip.id!);
                        }}
                        aria-label={`Remover ${trip.user.nome_guerra}`}
                        className="-my-[5px] -mr-1 grid size-[24px] shrink-0 place-items-center rounded text-gray-400 transition-colors hover:text-red-500"
                     >
                        <IoClose className="h-4 w-4" />
                     </button>
                  )}
               </div>
            ))}

            {!disabled && (
               <InlineTripSearch
                  func={funcao}
                  funcLabel={labelShort(funcao)}
                  trigClass={accent.chipText}
                  // Quem já está em qualquer função da ordem não se escolhe
                  assignedIds={new Set(excludeIds)}
                  onAdd={onAdd}
                  filtros={{ func: [funcao] }}
                  onde="nesta ordem"
                  dica="Trigrama, nome ou identidade (mín. 2 letras)"
                  botaoClassName={clsx("rounded-md py-1.5", accent.addHover)}
               />
            )}
         </div>
      </div>
   );
}
