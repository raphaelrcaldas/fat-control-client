import {
   useQuery,
   useMutation,
   useQueryClient,
   keepPreviousData,
} from "@tanstack/react-query";
import {
   getUsers,
   getUserById,
   getUserLogs,
   addUser,
   updateUser,
   resetPassword,
   deleteUser,
   getUserPromos,
   addUserPromo,
   deleteUserPromo,
   GetUsersParams,
   UserCreate,
   UserUpdate,
   UserPromoCreate,
} from "services/routes/users";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ApiError } from "services/Api";

// ========================================
// Query Keys - Centralizadas
// ========================================

export const userKeys = {
   all: ["users"] as const,
   lists: () => [...userKeys.all, "list"] as const,
   list: (filters?: GetUsersParams) => [...userKeys.lists(), filters] as const,
   details: () => [...userKeys.all, "detail"] as const,
   detail: (id: number) => [...userKeys.details(), id] as const,
   logs: (id: number) => [...userKeys.detail(id), "logs"] as const,
   promos: (id: number) => [...userKeys.detail(id), "promos"] as const,
};

// ========================================
// Queries
// ========================================

/**
 * Lista paginada de usuários com filtros
 */
export function useUsers(params?: GetUsersParams) {
   return useQuery({
      queryKey: userKeys.list(params),
      queryFn: ({ signal }) => getUsers(params, signal),
      placeholderData: keepPreviousData,
      staleTime: 0,
   });
}

/**
 * Busca de usuários para comboboxes/modais de seleção.
 * Ativada apenas com 2+ caracteres; mantém resultados anteriores
 * durante o refetch para evitar flicker (keepPreviousData).
 */
export function useUserSearch(search: string) {
   const term = search.trim();
   const params: GetUsersParams = {
      search: term,
      active: true,
      per_page: 10,
   };

   return useQuery({
      queryKey: userKeys.list(params),
      queryFn: ({ signal }) => getUsers(params, signal),
      enabled: term.length >= 2,
      staleTime: 60_000,
      placeholderData: keepPreviousData,
   });
}

/**
 * Detalhes completos de um usuário
 */
export function useUser(id: number | null | undefined) {
   return useQuery({
      queryKey: userKeys.detail(id!),
      queryFn: () => getUserById(id!),
      enabled: !!id,
      // `ApiError` e o backend RESPONDENDO (404, 403): repetir nao muda a
      // resposta e so atrasa a tela — com o retry padrao da v5 sao 4 GETs e
      // ~7s de skeleton antes de mostrar qualquer coisa. Falha de rede, que
      // nao vira ApiError, continua com as 3 tentativas.
      retry: (tentativa, erro) => !(erro instanceof ApiError) && tentativa < 3,
   });
}

/**
 * Logs de auditoria de um usuário (lista completa do backend, sem
 * paginação). Só consulta com `users.view` — o backend não abre exceção para
 * o próprio usuário, e sem a permissão o 403 levaria a seção a erro.
 */
export function useUserLogs(id: number | null | undefined) {
   const { hasPerm } = usePermBased();

   return useQuery({
      queryKey: userKeys.logs(id!),
      queryFn: ({ signal }) => getUserLogs(id!, signal),
      enabled: !!id && hasPerm("users", "view"),
   });
}

// ========================================
// Mutations
// ========================================

/**
 * Criar novo usuário.
 *
 * Falha vira `ApiError` para preservar o dict `errors` do 422 (campo →
 * mensagem), consumido em `userErrors` para marcar os inputs do formulário.
 */
export function useCreateUser() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (data: UserCreate) => {
         const result = await addUser(data);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao cadastrar usuário",
               result.errors
            );
         }
         return result;
      },
      onSuccess: () => {
         // Invalida todas as listas de usuários
         queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      },
   });
}

/**
 * Atualizar usuário existente (PATCH parcial; ver useCreateUser sobre o erro).
 */
export function useUpdateUser() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async ({ id, data }: { id: number; data: UserUpdate }) => {
         const result = await updateUser(id, data);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao atualizar usuário",
               result.errors
            );
         }
         return result;
      },
      onSuccess: (_, { id }) => {
         // Invalida o detalhe específico, lista e logs
         queryClient.invalidateQueries({ queryKey: userKeys.detail(id) });
         queryClient.invalidateQueries({ queryKey: userKeys.lists() });
         queryClient.invalidateQueries({ queryKey: userKeys.logs(id) });
      },
   });
}

/**
 * Deletar usuário
 */
export function useDeleteUser() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (userId: number) => {
         const result = await deleteUser(userId);
         // Sem isto o `onSuccess` rodava TAMBEM quando a exclusao falhava (um
         // usuario com vinculo devolve `ok: false`, nao um erro de rede) — e o
         // cache era limpo como se o registro tivesse sumido.
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao excluir usuário",
               result.errors
            );
         }
         return result;
      },
      onSuccess: (_, userId) => {
         queryClient.invalidateQueries({ queryKey: userKeys.lists() });
         // `remove`, e nao `invalidate`: invalidar manda BUSCAR de novo, e o
         // registro acabou de deixar de existir. Como a tela de detalhe ainda
         // esta montada nesse instante, o refetch ia direto para um 404.
         // E so o detalhe do excluido — o dos outros usuarios nao mudou.
         queryClient.removeQueries({ queryKey: userKeys.detail(userId) });
      },
   });
}

/**
 * Redefinir senha de usuário (ver useDeleteUser sobre o erro: sem o throw o
 * `onSuccess` rodava também em 403/404, invalidando logs de uma ação que na
 * verdade falhou).
 */
export function useResetPassword() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (userId: number) => {
         const result = await resetPassword(userId);
         if (!result.ok) {
            throw new ApiError(
               result.message ?? "Erro ao redefinir senha",
               result.errors
            );
         }
         return result;
      },
      onSuccess: (_, userId) => {
         // Invalida logs pois reset de senha gera log
         queryClient.invalidateQueries({ queryKey: userKeys.logs(userId) });
      },
   });
}

// ========================================
// Promoções (histórico de carreira)
// ========================================

/**
 * Histórico de promoções de um usuário
 */
export function useUserPromos(id: number | null | undefined) {
   return useQuery({
      queryKey: userKeys.promos(id!),
      queryFn: () => getUserPromos(id!),
      enabled: !!id,
   });
}

/**
 * Registrar uma promoção no histórico
 */
export function useCreateUserPromo() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: ({ id, data }: { id: number; data: UserPromoCreate }) =>
         addUserPromo(id, data),
      onSuccess: (_, { id }) => {
         // O detalhe inclui promoções e logs; a `ult_promo` muda junto.
         queryClient.invalidateQueries({ queryKey: userKeys.detail(id) });
         queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      },
   });
}

/**
 * Remover uma promoção do histórico
 */
export function useDeleteUserPromo() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: ({ id, promoId }: { id: number; promoId: number }) =>
         deleteUserPromo(id, promoId),
      onSuccess: (_, { id }) => {
         // O detalhe inclui promoções e logs; a `ult_promo` muda junto.
         queryClient.invalidateQueries({ queryKey: userKeys.detail(id) });
         queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      },
   });
}
