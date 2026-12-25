"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/ErrorState";

// Error boundary do segmento (home): erros de runtime não derrubam o shell
// (navbar/sidebar do layout continuam de pé) e o usuário pode tentar de novo
export default function HomeError({
   error,
}: {
   error: Error & { digest?: string };
}) {
   useEffect(() => {
      console.error("Erro não tratado na página:", error);
   }, [error]);

   // A mensagem do erro é técnica: vai para o console, não para a tela.
   return (
      <ErrorState
         title="Algo deu errado nesta página"
         error="Tente novamente. Se o problema persistir, contate o administrador."
         // Recarrega de verdade: `reset` redesenha com o mesmo dado em cache,
         // e o erro volta.
         onRetry={() => window.location.reload()}
      />
   );
}
