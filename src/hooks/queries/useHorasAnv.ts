import { useQuery, keepPreviousData } from "@tanstack/react-query";
import {
   getHorasAnv,
   type AnvHorasResponse,
} from "services/routes/estatistica/horasAnv";

export const horasAnvKeys = {
   all: ["horasAnv"] as const,
   resumo: (anoRef: number) => [...horasAnvKeys.all, "resumo", anoRef] as const,
};

export function useHorasAnv(anoRef: number) {
   return useQuery<AnvHorasResponse & { ano_ref: number }>({
      queryKey: horasAnvKeys.resumo(anoRef),
      // A resposta não traz o ano: com `keepPreviousData`, é ele que diz de
      // quando são os dados na tela.
      queryFn: async ({ signal }) => ({
         ...(await getHorasAnv(anoRef, signal)),
         ano_ref: anoRef,
      }),
      placeholderData: keepPreviousData,
   });
}
