"use client";

import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useExportCart } from "@/components/export/useExportCart";
import type {
   EtapaExportItem,
   MissaoComEtapas,
} from "services/routes/estatistica/etapas";

const getEtapaId = (etapa: EtapaExportItem) => etapa.id;

export function useEtapaSelection(missoes: MissaoComEtapas[]) {
   // Guarda a etapa inteira para a selecao sobreviver aos filtros sem nova
   // busca no momento de montar a planilha. A missao vem achatada em cada
   // item porque a planilha exporta etapa a etapa.
   const cart = useExportCart<EtapaExportItem>(getEtapaId);

   const visibleEtapas = useMemo<EtapaExportItem[]>(
      () =>
         missoes.flatMap((missao) =>
            missao.etapas.map((etapa) => ({
               ...etapa,
               missao_id: missao.id,
               missao_titulo: missao.titulo,
            }))
         ),
      [missoes]
   );

   const selectedIds = useMemo(
      () => new Set(cart.items.map((etapa) => etapa.id)),
      [cart.items]
   );

   const visibleSelectedCount = visibleEtapas.filter((e) =>
      selectedIds.has(e.id)
   ).length;

   // Os handlers das linhas não podem mudar a cada marcação (as linhas são
   // `memo`): o que varia vai por ref.
   const atual = useRef({ has: cart.has, visibleEtapas });
   useLayoutEffect(() => {
      atual.current = { has: cart.has, visibleEtapas };
   });
   const { toggle, addMany, removeMany } = cart;

   const toggleEtapa = useCallback(
      (id: number) => {
         const etapa = atual.current.visibleEtapas.find((e) => e.id === id);
         if (etapa) toggle(etapa);
      },
      [toggle]
   );

   const toggleMissao = useCallback(
      (etapaIds: number[]) => {
         if (etapaIds.every((id) => atual.current.has(id))) {
            removeMany(etapaIds);
            return;
         }
         const ids = new Set(etapaIds);
         addMany(atual.current.visibleEtapas.filter((e) => ids.has(e.id)));
      },
      [addMany, removeMany]
   );

   const toggleAll = useCallback(() => {
      const { has, visibleEtapas: visiveis } = atual.current;
      if (visiveis.every((e) => has(e.id))) {
         removeMany(visiveis.map((e) => e.id));
      } else {
         addMany(visiveis);
      }
   }, [addMany, removeMany]);

   return {
      cart,
      selectedIds,
      visibleSelectedCount,
      toggleEtapa,
      toggleMissao,
      toggleAll,
   };
}
