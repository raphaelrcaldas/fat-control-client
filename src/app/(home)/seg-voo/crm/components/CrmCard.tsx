import { FuncBadge } from "@/components/lista/FuncBadge";
import { MilitarDocsCard } from "@/components/lista/MilitarCard";
import { Validade, Vazio } from "@/components/lista/Validade";
import type { TripCrmOut } from "services/routes/seg-voo/crm";
import { formatDateFull } from "utils/dateHandler";

/** Tripulante no celular. */
export function CrmCard({
   item: { p_g, nome_guerra, trig, func, crm },
   onOpen,
}: {
   item: TripCrmOut;
   onOpen: () => void;
}) {
   return (
      <MilitarDocsCard
         pg={p_g}
         nome={nome_guerra}
         lado={
            <>
               <span className="text-slate-600 uppercase">{trig}</span>
               <FuncBadge func={func} />
            </>
         }
         onOpen={onOpen}
      >
         {crm ? (
            <span className="flex gap-x-4 whitespace-nowrap text-slate-500 max-[359px]:gap-x-1.5">
               <span>
                  Realização{" "}
                  <span className="text-slate-600 tabular-nums">
                     {formatDateFull(crm.data_realizacao) || <Vazio />}
                  </span>
               </span>
               <span className="flex gap-1">
                  Validade <Validade data={crm.data_validade} />
               </span>
            </span>
         ) : (
            <span className="block text-slate-500">Sem CRM cadastrado</span>
         )}
      </MilitarDocsCard>
   );
}
