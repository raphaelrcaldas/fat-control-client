"use client";

import { useMemo, useState } from "react";
import { HiOfficeBuilding, HiPlus } from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ListaMilitares, verLista } from "@/components/lista/ListaMilitares";
import { useFiltrosMilitares } from "@/components/lista/useFiltrosMilitares";
import { useDadosBancarios, useDadosBancariosOrfaos } from "@/hooks/queries";
import type { DadosBancariosWithUser } from "services/routes/cegep/dadosBancarios";
import { DadosBancariosCard } from "./components/DadosBancariosCard";
import { DadosBancariosModal } from "./components/DadosBancariosModal";
import { OrfaosAlert } from "./components/OrfaosAlert";
import { COLUNAS, listaDe } from "./lista";

export default function DadosBancariosPage() {
   const { hasPerm } = usePermBased();
   const consulta = useDadosBancarios();
   const lista = useMemo(() => listaDe(consulta.data), [consulta.data]);
   const filtros = useFiltrosMilitares(lista);
   const { pg, opcoes } = filtros.escolhas;

   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const podeLimpar = hasPerm("cegep.dados_bancarios", "delete");
   const orfaos = useDadosBancariosOrfaos({ enabled: podeLimpar });

   // O registro de quando a janela abriu: atualizar a lista por baixo não pode
   // mexer no que está sendo digitado.
   const [aberto, setAberto] = useState<DadosBancariosWithUser | "novo" | null>(
      null
   );

   return (
      <ListaMilitares
         config={lista}
         icon={HiOfficeBuilding}
         section="CEGEP"
         title="Dados Bancários"
         nome="os dados bancários"
         vista={verLista(lista, consulta, filtros, {
            pronto: !podeLimpar || orfaos.isFetched,
            filtro: ({ user, codigo_banco }) =>
               (!pg.length || pg.includes(user.p_g)) &&
               (!opcoes.banco || codigo_banco === opcoes.banco),
         })}
         filtros={filtros}
         colunas={COLUNAS}
         Card={DadosBancariosCard}
         onOpen={setAberto}
         acao={
            hasPerm("cegep.dados_bancarios", "create") && (
               <HeaderAction
                  icon={HiPlus}
                  label="Cadastrar"
                  onClick={() => setAberto("novo")}
               />
            )
         }
         aviso={podeLimpar && <OrfaosAlert />}
      >
         {aberto && (
            <DadosBancariosModal
               dados={aberto === "novo" ? undefined : aberto}
               cadastrados={consulta.data?.map((d) => d.user_id)}
               onClose={() => setAberto(null)}
            />
         )}
      </ListaMilitares>
   );
}
