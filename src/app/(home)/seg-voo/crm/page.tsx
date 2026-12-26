"use client";

import { useState } from "react";
import { MdGroups } from "react-icons/md";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ListaMilitares, verLista } from "@/components/lista/ListaMilitares";
import { useFiltrosMilitares } from "@/components/lista/useFiltrosMilitares";
import { useCrm, useCrmOrfaos } from "@/hooks/queries";
import type { TripCrmOut } from "services/routes/seg-voo/crm";
import { CrmCard } from "./components/CrmCard";
import { CrmModal } from "./components/CrmModal";
import OrfaosAlert from "./components/OrfaosAlert";
import { COLUNAS, LISTA } from "./lista";

export default function CrmPage() {
   const filtros = useFiltrosMilitares(LISTA);
   const consulta = useCrm(filtros.api);

   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const podeLimpar = usePermBased().hasPerm("seg_voo.crm", "delete");
   const orfaos = useCrmOrfaos(podeLimpar);

   // O tripulante de quando a janela abriu: atualizar a lista por baixo não pode
   // mexer no que está sendo digitado.
   const [aberto, setAberto] = useState<TripCrmOut | null>(null);

   return (
      <ListaMilitares
         config={LISTA}
         icon={MdGroups}
         section="Segurança de Voo"
         title="CRM"
         nome="o CRM"
         termo={["tripulante", "tripulantes"]}
         vista={verLista(LISTA, consulta, filtros, {
            pronto: !podeLimpar || orfaos.isFetched,
         })}
         filtros={filtros}
         colunas={COLUNAS}
         Card={CrmCard}
         linhasDoCard={2}
         onOpen={setAberto}
         aviso={podeLimpar && <OrfaosAlert />}
      >
         {aberto && (
            <CrmModal
               key={aberto.trip_id}
               item={aberto}
               onClose={() => setAberto(null)}
            />
         )}
      </ListaMilitares>
   );
}
