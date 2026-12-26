import {
   useQuery,
   useMutation,
   useQueryClient,
   type QueryClient,
} from "@tanstack/react-query";
import {
   extrairAta,
   uploadAta,
   getAtasByUser,
   deleteAta,
} from "services/routes/aeromedica/atas";
import type { DadosConfirmados } from "services/routes/aeromedica/atas";
import { cartoesSaudeKeys } from "./useCartoesSaude";
import { storageKeys } from "./useStorage";
import { indispKeys } from "./useIndisps";
import { escalaKeys } from "./useEscala";

// ========================================
// Query Keys
// ========================================

export const atasKeys = {
   all: ["atas"] as const,
   byUser: (userId: number) => [...atasKeys.all, "user", userId] as const,
};

// ========================================
// Queries
// ========================================

export function useAtasByUser(userId: number | undefined) {
   return useQuery({
      queryKey: atasKeys.byUser(userId ?? 0),
      queryFn: async ({ signal }) => {
         return getAtasByUser(userId!, signal);
      },
      enabled: !!userId,
      staleTime: 5 * 60_000,
   });
}

// ========================================
// Mutations
// ========================================

/** Atas do militar e lista de cartões, que muda com elas (CEMAL, clipe, cartão
 *  criado pela ata). Quem grava espera as duas: a janela não pode oferecer
 *  "cadastrar" um cartão que a ata acabou de criar. */
const atualizarListas = (queryClient: QueryClient) =>
   Promise.all([
      queryClient.invalidateQueries({ queryKey: atasKeys.all }),
      queryClient.invalidateQueries({ queryKey: cartoesSaudeKeys.lists() }),
   ]);

export function useExtrairAta() {
   return useMutation({
      mutationFn: async ({ userId, file }: { userId: number; file: File }) => {
         return extrairAta(userId, file);
      },
   });
}

export function useUploadAta() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async ({
         userId,
         file,
         dados,
      }: {
         userId: number;
         file: File;
         dados: DadosConfirmados;
      }) => {
         return uploadAta(userId, file, dados);
      },
      onSuccess: () => {
         // O anexo entra na mesma trilha de auditoria do cartão.
         queryClient.invalidateQueries({
            queryKey: cartoesSaudeKeys.historicos(),
         });
         // O upload adiciona bytes ao bucket: atualiza as stats de storage.
         queryClient.invalidateQueries({
            queryKey: storageKeys.all,
         });
         queryClient.invalidateQueries({ queryKey: indispKeys.all });
         queryClient.invalidateQueries({ queryKey: escalaKeys.all });
         return atualizarListas(queryClient);
      },
   });
}

export function useDeleteAta() {
   const queryClient = useQueryClient();

   return useMutation({
      mutationFn: async (ataId: number) => {
         await deleteAta(ataId);
      },
      onSuccess: () => {
         queryClient.invalidateQueries({
            queryKey: storageKeys.all,
         });
         // A remoção entra na mesma trilha de auditoria do cartão.
         queryClient.invalidateQueries({
            queryKey: cartoesSaudeKeys.historicos(),
         });
         queryClient.invalidateQueries({ queryKey: indispKeys.all });
         queryClient.invalidateQueries({ queryKey: escalaKeys.all });
         return atualizarListas(queryClient);
      },
   });
}
