import { useMemo } from "react";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { getDateStatus, type DateStatus } from "@/utils/dateStatus";
import type { Documento } from "../types";
import type { PassaportesFiltersApi } from "./usePassaportesFilters";

/** O que exige ação primeiro. Militar sem a data não entra na contagem. */
const SITUACOES: DateStatus[] = ["expired", "critical", "warning", "valid"];

const situacao = (item: TripPassaporteOut, doc: Documento) =>
   getDateStatus(item.passaporte?.[`validade_${doc}`]);

const nome = (item: TripPassaporteOut) => `${item.p_g} ${item.nome_guerra}`;

/** Lista filtrada e ordenada, e a contagem de cada documento por validade,
 *  sempre sobre a lista inteira. */
export function usePassaportesView(
   data: TripPassaporteOut[] | undefined,
   { busca, validade, status, ordem }: PassaportesFiltersApi
) {
   const lista = useMemo(() => {
      const q = busca.trim().toLowerCase();
      const filtrada = (data ?? []).filter(
         (item) =>
            (!q ||
               item.nome_guerra.toLowerCase().includes(q) ||
               item.nome_completo?.toLowerCase().includes(q)) &&
            (!validade || situacao(item, validade.doc) === validade.status) &&
            // Sem registro não há caderno: some de qualquer recorte por status.
            (!status || item.passaporte?.status_passaporte === status)
      );
      if (!ordem) return filtrada;

      const { field } = ordem;
      const sentido = ordem.direction === "asc" ? 1 : -1;
      return filtrada.sort((a, b) => {
         if (field === "militar")
            return nome(a).localeCompare(nome(b)) * sentido;
         const dataA = a.passaporte?.[field] ?? "";
         const dataB = b.passaporte?.[field] ?? "";
         // Vazios por último, nos dois sentidos.
         if (!dataA || !dataB) return Number(!dataA) - Number(!dataB);
         return dataA.localeCompare(dataB) * sentido;
      });
   }, [data, busca, validade, status, ordem]);

   const contagens = useMemo(() => {
      const contar = (doc: Documento) =>
         SITUACOES.map((status) => ({
            status,
            total: data?.filter((item) => situacao(item, doc) === status)
               .length,
         }));
      return { passaporte: contar("passaporte"), visa: contar("visa") };
   }, [data]);

   return { lista, contagens };
}
