import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getQuads,
   getQuadById,
   getQuadsType,
   getQuadsOrfaos,
   deleteQuadsOrfaos,
   addQuad,
   updateQuad,
   deleteQuad,
   createQuadsGroup,
   updateQuadsGroup,
   deleteQuadsGroup,
   createQuadsType,
   updateQuadsType,
   deleteQuadsType,
   getEqualizacao,
   equalizarQuads,
   QuadParams,
   Quad,
   QuadGroupPayload,
   QuadTypePayload,
} from "services/routes/quads";
import { exigirOk } from "services/Api";
import type { ApiResult } from "@/types/api";

// ========================================
// Query Keys - Centralizadas
// ========================================

export const quadKeys = {
   all: ["quads"] as const,
   lists: () => [...quadKeys.all, "list"] as const,
   list: (filters?: QuadParams) => [...quadKeys.lists(), filters] as const,
   types: () => [...quadKeys.all, "types"] as const,
   details: () => [...quadKeys.all, "detail"] as const,
   detail: (tripId: number, typeId: number) =>
      [...quadKeys.details(), tripId, typeId] as const,
   orfaos: (params: QuadParams) => [...quadKeys.all, "orfaos", params] as const,
   equalizacao: (params: QuadParams) =>
      [...quadKeys.all, "equalizacao", params] as const,
};

// ========================================
// Queries
// ========================================

/**
 * Lista de quads com filtros (função + tipo + uae + proj)
 */
export function useQuads(params?: QuadParams) {
   return useQuery({
      queryKey: quadKeys.list(params),
      queryFn: () => getQuads(params!),
      placeholderData: keepPreviousData,
      enabled: !!(params?.funcao && params?.tipo_quad),
      staleTime: 0,
   });
}

/**
 * Quads de um tripulante específico por tipo
 */
export function useQuadsByTrip(
   tripId: number | undefined,
   typeId: number | undefined,
   enabled: boolean = true
) {
   return useQuery({
      queryKey: quadKeys.detail(tripId!, typeId!),
      queryFn: () => getQuadById(tripId!, typeId!),
      enabled: enabled && !!tripId && !!typeId,
      staleTime: 0,
   });
}

/**
 * Tipos de quadrinhos disponíveis na org ativa (do token)
 */
export function useQuadsTypes() {
   return useQuery({
      queryKey: quadKeys.types(),
      queryFn: () => getQuadsType(),
      staleTime: 0,
   });
}

/** Quadrinhos deste tipo que ficaram com tripulantes inativos da função. */
export function useQuadsOrfaos(params: QuadParams) {
   return useQuery({
      queryKey: quadKeys.orfaos(params),
      queryFn: ({ signal }) => getQuadsOrfaos(params, signal),
      staleTime: 0,
   });
}

/** O que pode sair de cada tripulante sem mudar a diferença entre eles. */
export function useEqualizacao(params: QuadParams) {
   return useQuery({
      queryKey: quadKeys.equalizacao(params),
      queryFn: ({ signal }) => getEqualizacao(params, signal),
      staleTime: 0,
   });
}

// ========================================
// Mutations
// ========================================

/** Grava e relê tudo de quadrinhos: um lançamento muda a grade, a lista do
 *  tripulante e os dois avisos. Na recusa também, porque ela costuma ser dado
 *  velho em tela. A janela só fecha com os dados relidos. */
function useGravarQuads<V, T>(
   gravar: (dados: V) => Promise<ApiResult<T>>,
   falha: string
) {
   const queryClient = useQueryClient();
   return useMutation({
      mutationFn: (dados: V) => exigirOk(gravar(dados), falha),
      onSettled: () =>
         queryClient.invalidateQueries({ queryKey: quadKeys.all }),
   });
}

export const useCreateQuad = () =>
   useGravarQuads((quads: Quad[]) => addQuad(quads), "Erro ao adicionar");

export const useUpdateQuad = () =>
   useGravarQuads((quad: Quad) => updateQuad(quad), "Erro ao salvar");

export const useDeleteQuad = () =>
   useGravarQuads((ids: number[]) => deleteQuad(ids), "Erro ao excluir");

/** Recebe os tripulantes a limpar. */
export const useDeleteQuadsOrfaos = (tipoQuad: number) =>
   useGravarQuads(
      (tripIds: number[]) => deleteQuadsOrfaos(tipoQuad, tripIds),
      "Erro ao limpar quadrinhos de inativos"
   );

export const useEqualizarQuads = (params: QuadParams) =>
   useGravarQuads(
      (ids: number[]) => equalizarQuads(params, ids),
      "Erro ao equalizar"
   );

// Estrutura: grupos e quadrinhos

export const useCreateQuadsGroup = () =>
   useGravarQuads(
      (data: QuadGroupPayload) => createQuadsGroup(data),
      "Erro ao criar grupo"
   );

export const useUpdateQuadsGroup = () =>
   useGravarQuads(
      ({ id, data }: { id: number; data: Partial<QuadGroupPayload> }) =>
         updateQuadsGroup(id, data),
      "Erro ao salvar grupo"
   );

export const useDeleteQuadsGroup = () =>
   useGravarQuads(
      (id: number) => deleteQuadsGroup(id),
      "Erro ao excluir grupo"
   );

export const useCreateQuadsType = () =>
   useGravarQuads(
      ({ groupId, data }: { groupId: number; data: QuadTypePayload }) =>
         createQuadsType(groupId, data),
      "Erro ao criar quadrinho"
   );

export const useUpdateQuadsType = () =>
   useGravarQuads(
      ({ id, data }: { id: number; data: Partial<QuadTypePayload> }) =>
         updateQuadsType(id, data),
      "Erro ao salvar quadrinho"
   );

export const useDeleteQuadsType = () =>
   useGravarQuads(
      (id: number) => deleteQuadsType(id),
      "Erro ao excluir quadrinho"
   );
