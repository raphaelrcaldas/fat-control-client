"use client";

import { useState } from "react";
import { FaPassport } from "react-icons/fa";
import clsx from "clsx";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import {
   selecaoDaPagina,
   useExportCart,
} from "@/components/export/useExportCart";
import { ExportacaoMilitares } from "@/components/lista/ExportacaoMilitares";
import { ListaMilitares, verLista } from "@/components/lista/ListaMilitares";
import { useFiltrosMilitares } from "@/components/lista/useFiltrosMilitares";
import { usePassaportes, usePassaportesOrfaos } from "@/hooks/queries";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { contar } from "utils/plural";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { EditPassaporteModal } from "./components/EditPassaporteModal";
import OrfaosAlert from "./components/OrfaosAlert";
import { PassaporteCard } from "./components/PassaporteCard";
import { PASSAPORTES_EXPORT_COLUMNS } from "./exportColumns";
import { COLUNAS, LISTA } from "./lista";

// Fora do componente: identidade estável para o carrinho.
const getTripId = (item: TripPassaporteOut) => item.trip_id;
const antiguidade = ({ posto_ant, ult_promo, ant_rel }: TripPassaporteOut) => ({
   posto: { ant: posto_ant },
   ult_promo,
   ant_rel,
});
// Empate pelo usuário, como a API: o id do carrinho é o do tripulante.
const porAntiguidade = (a: TripPassaporteOut, b: TripPassaporteOut) =>
   compareByAntiguidade(antiguidade(a), antiguidade(b)) ||
   a.user_id - b.user_id;

export default function PassaportesPage() {
   const filtros = useFiltrosMilitares(LISTA);
   const { caderno } = filtros.escolhas.opcoes;
   const consulta = usePassaportes(filtros.api);

   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const podeLimpar = usePermBased().hasPerm(
      "inteligencia.passaportes",
      "delete"
   );
   const orfaos = usePassaportesOrfaos(podeLimpar);
   const vista = verLista(LISTA, consulta, filtros, {
      pronto: !podeLimpar || orfaos.isFetched,
      // Sem registro não há caderno: some de qualquer recorte por status.
      filtro: ({ passaporte }) =>
         !caderno || passaporte?.status_passaporte === caderno,
   });

   // O militar de quando a janela abriu: atualizar a lista por baixo não pode
   // mexer no que está sendo digitado.
   const [aberto, setAberto] = useState<TripPassaporteOut | null>(null);
   const cart = useExportCart(getTripId, porAntiguidade);

   return (
      <ListaMilitares
         config={LISTA}
         icon={FaPassport}
         section="Inteligência"
         title="Passaportes"
         nome="os passaportes"
         vista={vista}
         filtros={filtros}
         detalhe={(n) => contar(n, ["militar", "militares"])}
         colunas={COLUNAS}
         Card={PassaporteCard}
         selecao={{
            ...selecaoDaPagina(cart, vista.lista, getTripId),
            isSelected: cart.has,
            onToggle: cart.toggle,
         }}
         onOpen={setAberto}
         aviso={podeLimpar && <OrfaosAlert />}
         // `md:pb-24` sempre: condicional, marcar o primeiro militar empurraria
         // a página. No celular, só com seleção (feita na tabela, aparelho
         // girado).
         className={clsx("md:pb-24", !cart.isEmpty && "pb-24")}
      >
         {/* Sem hidratação por `POST /users/export`: nenhuma coluna de dado
             pessoal é oferecida aqui. */}
         <ExportacaoMilitares
            cart={cart}
            dados={consulta.data}
            militar={LISTA.militar}
            oculta={!!aberto}
            columns={PASSAPORTES_EXPORT_COLUMNS}
            fileBaseName="passaportes"
            sheetName="Passaportes"
         />
         {aberto && (
            <EditPassaporteModal
               key={aberto.trip_id}
               item={aberto}
               onClose={() => setAberto(null)}
            />
         )}
      </ListaMilitares>
   );
}
