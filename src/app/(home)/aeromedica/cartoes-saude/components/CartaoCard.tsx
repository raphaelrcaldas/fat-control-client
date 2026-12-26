import { MilitarDocsCard } from "@/components/lista/MilitarCard";
import { Validade } from "@/components/lista/Validade";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { DOCS } from "../types";
import { ClipeAta } from "./CartoesSaudeTable";

/** Militar no celular. */
export function CartaoCard({
   item: { user, cartao, cemal_tem_ata },
   onOpen,
}: {
   item: UserCartaoSaude;
   onOpen: () => void;
}) {
   return (
      <MilitarDocsCard
         pg={user.posto.short}
         nome={user.nome_guerra}
         lado={
            <>
               {cemal_tem_ata && <ClipeAta />}
               <span className="text-slate-600 tabular-nums">
                  {cartao?.prontuario}
               </span>
            </>
         }
         onOpen={onOpen}
      >
         {cartao ? (
            <span className="grid grid-cols-3 gap-x-2">
               {DOCS.map((doc) => (
                  <span key={doc}>
                     <span className="block text-slate-500 uppercase">
                        {doc}
                     </span>
                     <Validade data={cartao[doc]} />
                  </span>
               ))}
            </span>
         ) : (
            <span className="block text-slate-500">Sem cartão cadastrado</span>
         )}
      </MilitarDocsCard>
   );
}
