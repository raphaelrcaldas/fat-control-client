import { useMemo, useState } from "react";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import type {
   GetPassaportesParams,
   StatusPassaporte,
} from "services/routes/inteligencia/passaportes";
import type { Ordenacao, SortField, ValidadeFilter } from "../types";

/**
 * Filtros e ordenação da lista. `p_g` e `funcao` vão para a API, porque a
 * função não vem em cada linha; o resto é aplicado aqui (`usePassaportesView`).
 */
export function usePassaportesFilters() {
   const [search, setSearch] = useState("");
   const [pg, setPg] = useState<string[]>([]);
   const [func, setFunc] = useState<string[]>([]);
   const [validade, setValidade] = useState<ValidadeFilter | null>(null);
   const [status, setStatus] = useState<StatusPassaporte | "">("");
   const [ordem, setOrdem] = useState<Ordenacao | null>(null);

   const busca = useDebouncedValue(search, 400);

   const queryParams = useMemo<GetPassaportesParams>(
      () => ({
         p_g: pg.join(",") || undefined,
         funcao: func.join(",") || undefined,
      }),
      [pg, func]
   );

   /** Mesma coluna: crescente, decrescente e de volta à ordem da API. */
   const ordenar = (field: SortField) =>
      setOrdem((atual) =>
         atual?.field !== field
            ? { field, direction: "asc" }
            : atual.direction === "asc"
              ? { field, direction: "desc" }
              : null
      );

   function limpar() {
      setSearch("");
      setPg([]);
      setFunc([]);
      setValidade(null);
      setStatus("");
   }

   return {
      search,
      setSearch,
      busca,
      pg,
      setPg,
      func,
      setFunc,
      validade,
      setValidade,
      status,
      setStatus,
      ordem,
      ordenar,
      queryParams,
      filtrado:
         !!busca || pg.length > 0 || func.length > 0 || !!validade || !!status,
      limpar,
   };
}

export type PassaportesFiltersApi = ReturnType<typeof usePassaportesFilters>;
