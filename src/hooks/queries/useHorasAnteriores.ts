import {
   useMutation,
   useQuery,
   useQueryClient,
   type QueryClient,
} from "@tanstack/react-query";
import {
   deleteHorasAnteriores,
   getHorasAnteriores,
   putHorasAnteriores,
   type HorasAnteriores,
   type HorasAnterioresIn,
} from "services/routes/ops/horasAnteriores";
import { useAuth } from "@/app/context/auth";
import { isConflictError, isNotFoundError } from "utils/apiErrors";
import { relatorioAnualKeys } from "./useRelatorioAnual";
import { seboKeys } from "./useSebo";

export const horasAnterioresKeys = {
   all: ["horas-anteriores"] as const,
   detalhe: (org: string | null, tripId: number) =>
      [...horasAnterioresKeys.all, org, tripId] as const,
};

export function useHorasAnteriores(tripId: number) {
   const { activeOrg } = useAuth();
   return useQuery({
      queryKey: horasAnterioresKeys.detalhe(activeOrg, tripId),
      queryFn: ({ signal }) => getHorasAnteriores(tripId, signal),
      enabled: !!tripId && !!activeOrg,
   });
}

/** O cadastro direto do servidor, para aplicar uma alteração sobre ele. */
export function useBuscarHorasAnteriores(tripId: number) {
   const queryClient = useQueryClient();
   const { activeOrg } = useAuth();

   // Fora do `fetchQuery` de propósito: busca cancelada (tela desmontada, ou
   // `cancelQueries` de outro envio) resolve com o cache antigo, e o `PUT`
   // apagaria o que outra sessão gravou.
   return async () => {
      const queryKey = horasAnterioresKeys.detalhe(activeOrg, tripId);
      const atual = await getHorasAnteriores(tripId);
      // Uma busca em voo pode ter saído antes da mudança alheia.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, atual);
      return atual;
   };
}

/** O cadastro entra no relatório anual e no Pau de Sebo: caem juntos. */
function invalidar(qc: QueryClient, org: string | null, tripId: number) {
   qc.invalidateQueries({ queryKey: horasAnterioresKeys.detalhe(org, tripId) });
   qc.invalidateQueries({
      queryKey: relatorioAnualKeys.tripulante(org, tripId),
   });
   qc.invalidateQueries({ queryKey: seboKeys.all });
}

/** 409/404: o que está na tela já não é o que está gravado; busca de novo. */
function desatualizado(err: unknown) {
   return isConflictError(err) || isNotFoundError(err);
}

export function useSalvarHorasAnteriores(tripId: number) {
   const queryClient = useQueryClient();
   const { activeOrg } = useAuth();

   return useMutation({
      mutationFn: (data: HorasAnterioresIn) => putHorasAnteriores(tripId, data),
      onSuccess: ({ data }) => {
         // A resposta já é o cadastro gravado: evita piscar o anterior ao
         // fechar a edição. `avisos` é do salvamento, não do cadastro.
         queryClient.setQueryData<HorasAnteriores>(
            horasAnterioresKeys.detalhe(activeOrg, tripId),
            { ...data, avisos: [] }
         );
         invalidar(queryClient, activeOrg, tripId);
      },
      onError: (err) => {
         if (desatualizado(err)) invalidar(queryClient, activeOrg, tripId);
      },
   });
}

export function useExcluirHorasAnteriores(tripId: number) {
   const queryClient = useQueryClient();
   const { activeOrg } = useAuth();

   return useMutation({
      mutationFn: () => deleteHorasAnteriores(tripId),
      onSuccess: () => {
         queryClient.setQueryData<HorasAnteriores>(
            horasAnterioresKeys.detalhe(activeOrg, tripId),
            (atual) =>
               atual && { ...atual, data_cadastro: null, obs: null, linhas: [] }
         );
         invalidar(queryClient, activeOrg, tripId);
      },
      onError: (err) => {
         if (desatualizado(err)) invalidar(queryClient, activeOrg, tripId);
      },
   });
}
