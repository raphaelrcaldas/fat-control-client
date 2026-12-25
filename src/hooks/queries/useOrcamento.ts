import {
   keepPreviousData,
   useQuery,
   useMutation,
   useQueryClient,
} from "@tanstack/react-query";
import {
   getOrcamento,
   getOrcamentoLogs,
   createOrcamento,
   updateOrcamento,
   OrcamentoAnualPayload,
} from "services/routes/cegep/orcamento";
import { comissKeys } from "./useComiss";
import { ApiError } from "services/Api";

export const orcamentoKeys = {
   all: ["orcamento"] as const,
   byAno: (ano: number) => [...orcamentoKeys.all, "ano", ano] as const,
   logs: (id: number) => [...orcamentoKeys.all, "logs", id] as const,
};

export function useOrcamento(ano: number) {
   return useQuery({
      queryKey: orcamentoKeys.byAno(ano),
      queryFn: ({ signal }) => getOrcamento(ano, signal),
      enabled: !!ano,
      // Trocar o exercício mantém o formulário em tela (esmaecido) em vez de
      // voltar ao skeleton; a página trava a edição enquanto o dado é do ano
      // anterior (`isPlaceholderData`).
      placeholderData: keepPreviousData,
   });
}

export function useOrcamentoLogs(id: number | null | undefined) {
   return useQuery({
      queryKey: orcamentoKeys.logs(id!),
      queryFn: ({ signal }) => getOrcamentoLogs(id!, signal),
      enabled: !!id,
   });
}

export function useCreateOrcamento() {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: async (payload: OrcamentoAnualPayload) => {
         const result = await createOrcamento(payload);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao salvar orçamento",
               result.errors
            );
         }
         return result;
      },
      onSuccess: (_result, payload) => {
         queryClient.invalidateQueries({
            queryKey: orcamentoKeys.byAno(payload.ano_ref),
         });
         queryClient.invalidateQueries({
            queryKey: [...comissKeys.all, "summary"],
         });
      },
   });
}

export function useUpdateOrcamento() {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: async ({
         id,
         payload,
      }: {
         id: number;
         payload: OrcamentoAnualPayload;
         previousAnoRef?: number;
      }) => {
         const result = await updateOrcamento(id, payload);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao salvar orçamento",
               result.errors
            );
         }
         return result;
      },
      onSuccess: (_result, vars) => {
         queryClient.invalidateQueries({
            queryKey: orcamentoKeys.byAno(vars.payload.ano_ref),
         });
         if (
            vars.previousAnoRef !== undefined &&
            vars.previousAnoRef !== vars.payload.ano_ref
         ) {
            queryClient.invalidateQueries({
               queryKey: orcamentoKeys.byAno(vars.previousAnoRef),
            });
         }
         queryClient.invalidateQueries({
            queryKey: orcamentoKeys.logs(vars.id),
         });
         queryClient.invalidateQueries({
            queryKey: [...comissKeys.all, "summary"],
         });
      },
   });
}
