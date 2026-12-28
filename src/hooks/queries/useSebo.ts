import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { getSebo, type GetSeboParams } from "services/routes/estatistica/sebo";

export const seboKeys = {
   all: ["sebo"] as const,
   lists: () => [...seboKeys.all, "list"] as const,
   list: (params?: GetSeboParams) => [...seboKeys.lists(), params] as const,
};

export function useSebo(params: GetSeboParams, enabled = true) {
   return useQuery({
      queryKey: seboKeys.list(params),
      // A resposta não traz o ano: com `keepPreviousData`, é ele que diz de
      // quando é a lista na tela.
      queryFn: async ({ signal }) => ({
         itens: await getSebo(params, signal),
         ano: params.ano,
      }),
      placeholderData: keepPreviousData,
      enabled,
   });
}
