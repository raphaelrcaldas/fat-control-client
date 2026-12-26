"use client";

import { useState } from "react";
import { MdHealthAndSafety } from "react-icons/md";
import clsx from "clsx";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import {
   selecaoDaPagina,
   useExportCart,
} from "@/components/export/useExportCart";
import { ExportacaoMilitares } from "@/components/lista/ExportacaoMilitares";
import { ListaMilitares, verLista } from "@/components/lista/ListaMilitares";
import { useFiltrosMilitares } from "@/components/lista/useFiltrosMilitares";
import { useCartoesSaude, useOrfaosAeromedica } from "@/hooks/queries";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { CartaoCard } from "./components/CartaoCard";
import { CartaoModal } from "./components/CartaoModal";
import OrfaosAlert from "./components/OrfaosAlert";
import { CARTOES_SAUDE_EXPORT_COLUMNS } from "./exportColumns";
import { COLUNAS, LISTA } from "./lista";

// Fora do componente: identidade estável para o carrinho.
const getUserId = (item: UserCartaoSaude) => item.user.id;

export default function CartoesSaudePage() {
   const filtros = useFiltrosMilitares(LISTA);
   const { trip } = filtros.naUrl.opcoes;
   const { ata } = filtros.escolhas.opcoes;
   const consulta = useCartoesSaude({
      ...filtros.api,
      tripulante: { "": true, naoTrip: false, todos: undefined }[trip],
   });
   const { data } = consulta;

   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const podeLimpar = usePermBased().hasPerm("aeromedica.cartoes", "delete");
   const orfaos = useOrfaosAeromedica(podeLimpar);
   const vista = verLista(LISTA, consulta, filtros, {
      pronto: !podeLimpar || orfaos.isFetched,
      // Sem CEMAL (`null`) não há o que anexar: fora dos dois recortes.
      filtro: (item) => !ata || item.cemal_tem_ata === (ata === "com"),
   });

   // A janela acompanha a lista: anexar uma ata pode criar o cartão. O retrato do
   // clique fica para quem saiu da lista com a janela aberta.
   const [clicado, setClicado] = useState<UserCartaoSaude | null>(null);
   const aberto =
      clicado &&
      (data?.find((item) => item.user.id === clicado.user.id) ?? clicado);

   const cart = useExportCart(getUserId, LISTA.porMilitar);

   return (
      <ListaMilitares
         config={LISTA}
         icon={MdHealthAndSafety}
         section="Aeromédica"
         title="Cartões de Saúde"
         nome="os cartões de saúde"
         termo={trip ? undefined : ["tripulante", "tripulantes"]}
         vista={vista}
         filtros={filtros}
         colunas={COLUNAS}
         Card={CartaoCard}
         selecao={{
            ...selecaoDaPagina(cart, vista.lista, getUserId),
            isSelected: cart.has,
            onToggle: cart.toggle,
         }}
         onOpen={setClicado}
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
            dados={data}
            militar={LISTA.militar}
            oculta={!!aberto}
            columns={CARTOES_SAUDE_EXPORT_COLUMNS}
            fileBaseName="cartoes_saude"
            sheetName="Cartões de Saúde"
         />
         {aberto && (
            <CartaoModal
               key={aberto.user.id}
               item={aberto}
               onClose={() => setClicado(null)}
            />
         )}
      </ListaMilitares>
   );
}
