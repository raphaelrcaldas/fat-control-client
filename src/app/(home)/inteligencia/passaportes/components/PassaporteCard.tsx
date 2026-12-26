import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { MilitarDocsCard } from "@/components/lista/MilitarCard";
import { Validade } from "@/components/lista/Validade";
import { DOC_LABEL } from "../types";
import { Numero, Situacao } from "./celulas";

/** Militar no celular. */
export function PassaporteCard({
   item,
   onOpen,
}: {
   item: TripPassaporteOut;
   onOpen: () => void;
}) {
   const doc = item.passaporte;
   return (
      <MilitarDocsCard
         pg={item.p_g}
         nome={item.nome_guerra}
         lado={doc && <Situacao status={doc.status_passaporte} />}
         onOpen={onOpen}
      >
         {doc ? (
            (["passaporte", "visa"] as const).map((tipo) => (
               <span
                  key={tipo}
                  className="grid grid-cols-[4rem_6rem_1fr] gap-x-2"
               >
                  <span className="text-slate-500">{DOC_LABEL[tipo]}</span>
                  <Numero numero={doc[tipo]} url={doc[`${tipo}_url`]} />
                  <Validade data={doc[`validade_${tipo}`]} />
               </span>
            ))
         ) : (
            <span className="block text-slate-500">
               Sem passaporte cadastrado
            </span>
         )}
      </MilitarDocsCard>
   );
}
