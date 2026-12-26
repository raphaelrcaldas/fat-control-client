import { useCallback, useState } from "react";

export type Ordenacao<F extends string> = {
   field: F;
   direction: "asc" | "desc";
};

/** Ordenação de lista que já vem ordenada da API. Mesma coluna: crescente,
 *  decrescente e de volta à ordem da API (`null`). */
export function useOrdenacao<F extends string>() {
   const [ordem, setOrdem] = useState<Ordenacao<F> | null>(null);
   const ordenar = useCallback(
      (field: F) =>
         setOrdem((atual) =>
            atual?.field !== field
               ? { field, direction: "asc" }
               : atual.direction === "asc"
                 ? { field, direction: "desc" }
                 : null
         ),
      []
   );
   return { ordem, ordenar };
}
