"use client";

import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { StaleNotice } from "@/components/ui/StaleNotice";

interface OrfaosBannerProps {
   /** Total de órfãos; `<= 0` não renderiza nada (salvo `isError`). */
   count: number;
   /**
    * Frase completa do banner, montada pela tela (com o número em `<strong>`
    * e a concordância de `contar`/`plural`), inclusive o ponto final.
    */
   message: ReactNode;
   onReview: () => void;
   tone?: "warning" | "info";
   textoBotao?: string;
   /** Erro da query SEM dado em cache: vira banner de falha com retry. */
   isError?: boolean;
   errorMessage?: string;
   onRetry: () => void;
   /** `isFetching` da query: desabilita "Tentar novamente" durante o refetch. */
   isRetrying?: boolean;
}

/**
 * Banner comum das telas com limpeza de registros: os de militares inativos e a
 * equalização de quadrinhos. Só apresenta: a query, a permissão e o modal ficam na tela.
 * "Nenhum órfão" e "não deu para verificar" são estados diferentes.
 */
export default function OrfaosBanner({
   count,
   message,
   onReview,
   tone = "warning",
   textoBotao = "Revisar e limpar",
   isError = false,
   errorMessage = "Não foi possível verificar os registros de militares inativos",
   onRetry,
   isRetrying = false,
}: OrfaosBannerProps) {
   if (isError) {
      return (
         <StaleNotice
            role="alert"
            message={errorMessage}
            onRetry={onRetry}
            retrying={isRetrying}
         />
      );
   }

   if (count <= 0) return null;

   return (
      <Alert tone={tone} className="items-center py-2">
         <div className="flex items-center justify-between gap-3">
            <span>{message}</span>
            <Button variant="outline" size="xs" onClick={onReview}>
               {textoBotao}
            </Button>
         </div>
      </Alert>
   );
}
