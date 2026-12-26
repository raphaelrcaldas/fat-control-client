import { useMemo } from "react";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { nomeContem } from "@/utils/buscaNome";
import { getDateStatus } from "@/utils/dateStatus";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { DOCS, type Documento } from "../types";
import { SITUACOES, type CartoesFiltersApi } from "./useCartoesFilters";

const situacao = (item: UserCartaoSaude, doc: Documento) =>
   getDateStatus(item.cartao?.[doc]);

/** Lista filtrada e ordenada, e a contagem de cada documento por validade,
 *  sempre sobre a lista inteira. */
export function useCartoesView(
   data: UserCartaoSaude[] | undefined,
   { busca, escolhas: { ata, validade }, ordem }: CartoesFiltersApi
) {
   const lista = useMemo(() => {
      const filtrada = (data ?? []).filter(
         (item) =>
            nomeContem(busca, item.user.nome_guerra, item.user.nome_completo) &&
            // Sem CEMAL (`null`) não há o que anexar: fora dos dois recortes.
            (!ata || item.cemal_tem_ata === (ata === "com")) &&
            (!validade || situacao(item, validade.doc) === validade.status)
      );
      if (!ordem) return filtrada;

      const { field } = ordem;
      const sentido = ordem.direction === "asc" ? 1 : -1;
      return filtrada.sort((a, b) => {
         if (field === "militar")
            return compareByAntiguidade(a.user, b.user) * sentido;
         const dataA = a.cartao?.[field] ?? "";
         const dataB = b.cartao?.[field] ?? "";
         // Vazios por último, nos dois sentidos.
         if (!dataA || !dataB) return Number(!dataA) - Number(!dataB);
         return dataA.localeCompare(dataB) * sentido;
      });
   }, [data, busca, ata, validade, ordem]);

   const contagens = useMemo(
      () =>
         DOCS.map((doc) => ({
            doc,
            contagens: SITUACOES.map((status) => ({
               status,
               total: data?.filter((item) => situacao(item, doc) === status)
                  .length,
            })),
         })),
      [data]
   );

   return { lista, contagens };
}
