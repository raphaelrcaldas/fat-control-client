"use client";

import type { ReactNode } from "react";
import { Alert, Button } from "flowbite-react";
import { HiExclamation } from "react-icons/hi";

interface OrfaosBannerProps {
   /** Total de órfãos; `<= 0` não renderiza nada (salvo `isError`). */
   count: number;
   /**
    * Frase completa do banner, montada pela tela (com o número em `<strong>`
    * e a concordância de `contar`/`plural`), inclusive o ponto final.
    */
   message: ReactNode;
   onReview: () => void;
   /** Erro da query SEM dado em cache: vira banner de falha com retry. */
   isError?: boolean;
   errorMessage?: string;
   onRetry?: () => void;
   /** `isFetching` da query: desabilita "Tentar novamente" durante o refetch. */
   isRetrying?: boolean;
}

/**
 * Banner comum das telas com limpeza de órfãos (registros de militares
 * inativos). Só apresenta: a query, a permissão e o modal ficam na tela.
 * "Nenhum órfão" e "não deu para verificar" são estados diferentes.
 */
export default function OrfaosBanner({
   count,
   message,
   onReview,
   isError = false,
   errorMessage = "Não foi possível verificar os registros de militares inativos.",
   onRetry,
   isRetrying = false,
}: OrfaosBannerProps) {
   if (isError) {
      return (
         <Alert color="failure" icon={HiExclamation} className="p-3.5 text-xs">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
               <span>{errorMessage}</span>
               {onRetry && (
                  <Button
                     color="light"
                     size="xs"
                     className="self-start sm:self-auto"
                     onClick={onRetry}
                     disabled={isRetrying}
                  >
                     Tentar novamente
                  </Button>
               )}
            </div>
         </Alert>
      );
   }

   if (count <= 0) return null;

   return (
      <Alert
         color="warning"
         icon={HiExclamation}
         withBorderAccent
         className="p-3.5 text-xs"
      >
         <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <span>{message}</span>
            {/* `light`, nunca `yellow`: o yellow do Flowbite é texto branco
                sobre yellow-400 (~1,8:1) e reprova AA. */}
            <Button
               color="light"
               size="xs"
               className="self-start sm:self-auto"
               onClick={onReview}
            >
               Revisar e limpar
            </Button>
         </div>
      </Alert>
   );
}
