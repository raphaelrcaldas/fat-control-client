"use client";

import { useMemo } from "react";
import { HiX } from "react-icons/hi";
import { MAX_PILOTOS, type DuplaPilot, type CrewSearchResult } from "../types";
import PilotSearchInput from "./PilotSearchInput";
import { sortPilotos } from "../helpers/sessoes";

interface PilotSearchDropdownProps {
   pilots: DuplaPilot[];
   onAdd: (crew: CrewSearchResult) => void;
   onRemove: (tripId: number) => void;
   showSearch: boolean;
}

export default function PilotSearchDropdown({
   pilots,
   onAdd,
   onRemove,
   showSearch,
}: PilotSearchDropdownProps) {
   const assignedIds = useMemo(
      () => new Set(pilots.map((p) => p.trip_id)),
      [pilots]
   );

   return (
      <div className="space-y-3">
         {showSearch && pilots.length < MAX_PILOTOS && (
            <PilotSearchInput assignedIds={assignedIds} onSelect={onAdd} />
         )}

         <div className="space-y-2">
            {pilots.length === 0 && (
               <div className="flex items-center justify-center rounded border-2 border-dashed border-slate-200 px-4 py-4 text-xs text-slate-500">
                  Busque e adicione pelo menos um piloto
               </div>
            )}
            {sortPilotos(pilots).map((p) => (
               <div
                  key={p.trip_id}
                  className="border-primary-200 bg-primary-50/60 flex items-center gap-3 rounded border px-3 py-2"
               >
                  <div className="min-w-0 flex-1">
                     <p className="text-xs font-semibold text-gray-900 uppercase">
                        {p.p_g} {p.nome_guerra}
                     </p>
                  </div>
                  <span className="border-primary-200 text-primary-700 rounded border bg-white px-1.5 py-0.5 text-xs font-semibold">
                     1P
                  </span>
                  {showSearch && (
                     <button
                        type="button"
                        onClick={() => onRemove(p.trip_id)}
                        aria-label={`Remover ${`${p.p_g} ${p.nome_guerra}`.toUpperCase()}`}
                        className="min-h-[24px] min-w-[24px] rounded p-1 text-gray-400 hover:bg-red-100 hover:text-red-500"
                     >
                        <HiX className="h-4 w-4" />
                     </button>
                  )}
               </div>
            ))}
         </div>
      </div>
   );
}
