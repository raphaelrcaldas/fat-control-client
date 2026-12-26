"use client";

import { useState } from "react";
import { MdBadge } from "react-icons/md";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ListaMilitares, verLista } from "@/components/lista/ListaMilitares";
import { useFiltrosMilitares } from "@/components/lista/useFiltrosMilitares";
import { useCartoes, useCartoesOrfaos } from "@/hooks/queries";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import { CartaoCard } from "./components/CartaoCard";
import { CartaoModal } from "./components/CartaoModal";
import OrfaosAlert from "./components/OrfaosAlert";
import { COLUNAS, LISTA } from "./lista";

export default function CartoesPage() {
   const filtros = useFiltrosMilitares(LISTA);
   const {
      pg,
      opcoes: { cartao: presenca },
   } = filtros.escolhas;
   const consulta = useCartoes();

   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const podeLimpar = usePermBased().hasPerm("instrucao.cartoes", "delete");
   const orfaos = useCartoesOrfaos(podeLimpar);

   // O piloto de quando a janela abriu: atualizar a lista por baixo não pode
   // mexer no que está sendo digitado.
   const [aberto, setAberto] = useState<TripCartoesOut | null>(null);

   return (
      <ListaMilitares
         config={LISTA}
         icon={MdBadge}
         section="Instrução"
         title="Cartões"
         nome="os cartões"
         termo={["piloto", "pilotos"]}
         postos={consulta.data?.map(({ p_g }) => p_g)}
         vista={verLista(LISTA, consulta, filtros, {
            pronto: !podeLimpar || orfaos.isFetched,
            // Posto aqui, e não na consulta: a API devolve todos os pilotos.
            filtro: ({ p_g, cartao }) =>
               (pg.length === 0 || pg.includes(p_g)) &&
               (!presenca || !!cartao === (presenca === "com")),
         })}
         filtros={filtros}
         colunas={COLUNAS}
         Card={CartaoCard}
         linhasDoCard={5}
         onOpen={setAberto}
         aviso={podeLimpar && <OrfaosAlert />}
      >
         {aberto && (
            <CartaoModal
               key={aberto.trip_id}
               item={aberto}
               onClose={() => setAberto(null)}
            />
         )}
      </ListaMilitares>
   );
}
