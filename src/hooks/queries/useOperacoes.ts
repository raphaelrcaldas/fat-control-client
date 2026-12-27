import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getOperacoes,
   getOperacao,
   getOperacaoEtapas,
   getCandidatas,
   getPessoal,
   createOperacao,
   updateOperacao,
   deleteOperacao,
   associarEtapas,
   desassociarEtapa,
   addPessoal,
   updatePessoal,
   removePessoal,
   OperacaoFetchError,
   type GetOperacoesParams,
   type OperacaoCreate,
   type OperacaoUpdate,
   type OperacaoPessoalIn,
} from "services/routes/ops/operacoes";
import { ApiError } from "services/Api";
import type { ApiResult } from "@/types/api";

export const operacaoKeys = {
   all: ["operacoes"] as const,
   lists: () => [...operacaoKeys.all, "list"] as const,
   list: (params?: GetOperacoesParams) =>
      [...operacaoKeys.lists(), params] as const,
   details: () => [...operacaoKeys.all, "detail"] as const,
   detail: (id: number) => [...operacaoKeys.details(), id] as const,
   etapas: (id: number) => [...operacaoKeys.detail(id), "etapas"] as const,
   candidatas: (id: number) =>
      [...operacaoKeys.detail(id), "candidatas"] as const,
   pessoal: (id: number) => [...operacaoKeys.detail(id), "pessoal"] as const,
};

// --------------------------------------------------------------------------- //
// Queries
// --------------------------------------------------------------------------- //
export function useOperacoes(params?: GetOperacoesParams) {
   return useQuery({
      queryKey: operacaoKeys.list(params),
      queryFn: ({ signal }) => getOperacoes(params, signal),
      placeholderData: keepPreviousData,
   });
}

export function useOperacao(id: number) {
   return useQuery({
      queryKey: operacaoKeys.detail(id),
      queryFn: ({ signal }) => getOperacao(id, signal),
      enabled: Number.isFinite(id) && id > 0,
      // 404 é definitivo (operação não existe nesta org) — sem retry
      retry: (failureCount, error) =>
         !(error instanceof OperacaoFetchError && error.status === 404) &&
         failureCount < 2,
   });
}

export function useOperacaoEtapas(id: number) {
   return useQuery({
      queryKey: operacaoKeys.etapas(id),
      queryFn: ({ signal }) => getOperacaoEtapas(id, signal),
      enabled: Number.isFinite(id) && id > 0,
   });
}

export function useCandidatas(id: number) {
   return useQuery({
      queryKey: operacaoKeys.candidatas(id),
      queryFn: ({ signal }) => getCandidatas(id, signal),
      enabled: Number.isFinite(id) && id > 0,
   });
}

export function usePessoal(id: number) {
   return useQuery({
      queryKey: operacaoKeys.pessoal(id),
      queryFn: ({ signal }) => getPessoal(id, signal),
      enabled: Number.isFinite(id) && id > 0,
   });
}

// --------------------------------------------------------------------------- //
// Mutations
// --------------------------------------------------------------------------- //
/** Recusa da API vira erro lançado, com os campos recusados. As mutations de uma
 *  operação releem também na recusa: ela costuma ser dado velho em tela. */
async function exigirOk<T>(pedido: Promise<ApiResult<T>>, falha: string) {
   const result = await pedido;
   if (!result.ok) {
      throw new ApiError(result.message || falha, result.errors);
   }
   return result;
}

export function useCreateOperacao() {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (data: OperacaoCreate) =>
         exigirOk(createOperacao(data), "Erro ao criar operação"),
      // A promessa segura a janela até a lista nova chegar.
      onSuccess: () =>
         queryClient.invalidateQueries({ queryKey: operacaoKeys.lists() }),
   });
}

export function useUpdateOperacao(id: number) {
   const queryClient = useQueryClient();
   const reler = () =>
      Promise.all([
         queryClient.invalidateQueries({ queryKey: operacaoKeys.lists() }),
         queryClient.invalidateQueries({ queryKey: operacaoKeys.detail(id) }),
      ]);
   return useMutation({
      mutationFn: (data: OperacaoUpdate) =>
         exigirOk(updateOperacao(id, data), "Erro ao atualizar operação"),
      onSuccess: reler,
      // Na recusa a janela não espera a releitura.
      onError: () => void reler(),
   });
}

export function useDeleteOperacao() {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (id: number) =>
         exigirOk(deleteOperacao(id), "Erro ao excluir"),
      onSettled: (_data, erro, id) => {
         queryClient.invalidateQueries({ queryKey: operacaoKeys.lists() });
         // Excluída, reler agora daria "não encontrada" antes de sair da
         // página; fica vencida para quem voltar a ela.
         queryClient.invalidateQueries({
            queryKey: operacaoKeys.detail(id),
            refetchType: erro ? "active" : "none",
         });
      },
   });
}

export function useAssociarEtapas(id: number) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (etapaIds: number[]) =>
         exigirOk(associarEtapas(id, etapaIds), "Erro ao associar"),
      onSettled: () => {
         queryClient.invalidateQueries({ queryKey: operacaoKeys.detail(id) });
         queryClient.invalidateQueries({ queryKey: operacaoKeys.lists() });
      },
   });
}

export function useDesassociarEtapa(id: number) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (etapaId: number) =>
         exigirOk(desassociarEtapa(id, etapaId), "Erro ao remover"),
      onSettled: () => {
         queryClient.invalidateQueries({ queryKey: operacaoKeys.detail(id) });
         queryClient.invalidateQueries({ queryKey: operacaoKeys.lists() });
      },
   });
}

export function useAddPessoal(id: number) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (data: OperacaoPessoalIn) =>
         exigirOk(addPessoal(id, data), "Erro ao salvar"),
      onSettled: () => {
         queryClient.invalidateQueries({ queryKey: operacaoKeys.pessoal(id) });
      },
   });
}

export function useUpdatePessoal(id: number) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: ({
         pessoalId,
         data,
      }: {
         pessoalId: number;
         data: OperacaoPessoalIn;
      }) => exigirOk(updatePessoal(id, pessoalId, data), "Erro ao salvar"),
      onSettled: () => {
         queryClient.invalidateQueries({ queryKey: operacaoKeys.pessoal(id) });
      },
   });
}

export function useRemovePessoal(id: number) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (pessoalId: number) =>
         exigirOk(removePessoal(id, pessoalId), "Erro ao remover"),
      onSettled: () => {
         queryClient.invalidateQueries({ queryKey: operacaoKeys.pessoal(id) });
      },
   });
}
