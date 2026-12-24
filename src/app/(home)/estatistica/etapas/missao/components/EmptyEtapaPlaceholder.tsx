"use client";

import { HiOutlineClipboardList } from "react-icons/hi";

export function EmptyEtapaPlaceholder() {
   return (
      <div className="flex flex-col items-center justify-center gap-3 rounded border border-dashed border-gray-300 bg-white px-5 py-14 text-center">
         <HiOutlineClipboardList
            className="h-9 w-9 text-gray-300"
            aria-hidden
         />
         <p className="text-xs font-medium text-gray-600">
            Selecione uma etapa
         </p>
         <p className="max-w-xs text-xs text-gray-500">
            Escolha uma etapa na barra lateral, ou clique em &quot;Nova
            etapa&quot; para começar.
         </p>
      </div>
   );
}
