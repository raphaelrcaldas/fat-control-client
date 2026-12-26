import { MilitarDocsCard } from "@/components/lista/MilitarCard";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import { DOCS } from "../documentos";
import { Celula } from "../lista";

/** Piloto no celular. */
export function CartaoCard({
   item: { p_g, nome_guerra, cartao },
   onOpen,
}: {
   item: TripCartoesOut;
   onOpen: () => void;
}) {
   return (
      <MilitarDocsCard pg={p_g} nome={nome_guerra} onOpen={onOpen}>
         {cartao ? (
            // A primeira coluna nunca tem idioma: cabe em menos. Abaixo de 360px o
            // ícone sai, para dois idiomas vencidos caberem lado a lado.
            <span className="grid grid-cols-[4.5rem_1fr_1fr] gap-x-2 gap-y-1 max-[359px]:grid-cols-[3.75rem_1fr_1fr] max-[359px]:gap-x-1 max-[359px]:[&_svg]:hidden">
               {DOCS.map((doc) => (
                  <span key={doc.key} className="whitespace-nowrap">
                     <span className="block text-slate-500">{doc.label}</span>
                     <span className="flex h-4.5 items-center">
                        <Celula cartao={cartao} doc={doc} />
                     </span>
                  </span>
               ))}
            </span>
         ) : (
            <span className="block text-slate-500">Sem cartão cadastrado</span>
         )}
      </MilitarDocsCard>
   );
}
