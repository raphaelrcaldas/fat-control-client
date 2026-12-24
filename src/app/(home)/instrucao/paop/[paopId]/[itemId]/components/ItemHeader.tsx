"use client";

import { FaUserPlus } from "react-icons/fa6";
import { formatDateFull } from "@/../utils/dateHandler";
import { Skeleton } from "@/components/ui/Skeleton";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PermBased } from "../../../../../hooks/usePermBased";
import {
   FuncBadge,
   TipoBadge,
} from "../../../../subprogramas/components/SubprogramaBadges";
import type {
   Paop,
   PaopSubprogramaItem,
} from "services/routes/instrucao/paops";

interface ItemHeaderProps {
   // Ausentes na 1ª carga: o cabeçalho já está em tela e só os campos que vêm
   // do plano pulsam (mesma geometria, sem layout-shift quando chegam).
   paop?: Paop;
   item?: PaopSubprogramaItem;
   isBusy: boolean;
   onMatricular: () => void;
}

export function ItemHeader({
   paop,
   item,
   isBusy,
   onMatricular,
}: ItemHeaderProps) {
   const subprograma = item?.subprograma;

   return (
      <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
         <DetailHeader
            embedded
            backHref="/instrucao/paop"
            backLabel={paop ? `PAOP ${paop.ano}` : "PAOP"}
            eyebrow={subprograma?.codigo ?? "PAOP"}
            title={subprograma?.descricao}
         >
            <PermBased resource="instrucao.paop" requiredPerm="update">
               <HeaderAction
                  size="xs"
                  icon={FaUserPlus}
                  label="Matricular"
                  onClick={onMatricular}
                  disabled={isBusy || !item}
               />
            </PermBased>
         </DetailHeader>

         {paop && subprograma ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-slate-50/70 px-4.5 py-2">
               <TipoBadge tipo={subprograma.tipo} />
               <FuncBadge func={subprograma.func} />
               <span className="text-xs text-slate-600 tabular-nums">
                  {formatDateFull(paop.data_ini)} —{" "}
                  {formatDateFull(paop.data_fim)}
               </span>
               {subprograma.observacoes && (
                  <span className="text-xs text-slate-500">
                     {subprograma.observacoes}
                  </span>
               )}
            </div>
         ) : (
            <div
               aria-hidden
               className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-slate-50/70 px-4.5 py-2"
            >
               <Skeleton className="h-5 w-28" />
               <Skeleton className="h-5 w-12" />
               <Skeleton className="h-4 w-40" />
            </div>
         )}
      </div>
   );
}
