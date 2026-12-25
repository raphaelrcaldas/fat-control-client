"use client";

import type { ReactNode } from "react";
import { HiExclamationCircle } from "react-icons/hi";
import clsx from "clsx";
import { Button } from "./button";

interface ErrorStateProps {
   /** "Não foi possível carregar…", sem ponto final. */
   title: string;
   /** Erro da consulta (a mensagem dele vira o motivo) ou o motivo já escrito. */
   error?: unknown;
   onRetry: () => void;
   retrying?: boolean;
   /** Segundo botão, ao lado de "Tentar novamente". */
   acao?: ReactNode;
   /** Dentro de um card que já tem moldura. */
   embedded?: boolean;
   /** Janelas e painéis pequenos. */
   compact?: boolean;
}

/**
 * Falha de carga sem nenhum dado para mostrar. Com dado anterior em tela, use
 * `StaleNotice`; registro que não existe é `EmptyState`, sem nova tentativa.
 */
export function ErrorState({
   title,
   error,
   onRetry,
   retrying = false,
   acao,
   embedded = false,
   compact = false,
}: ErrorStateProps) {
   const motivo =
      error instanceof Error
         ? error.message
         : typeof error === "string"
           ? error
           : "";
   // O serviço às vezes devolve a própria frase do título
   const repetido = motivo.replace(/\.$/, "") === title;

   return (
      <div
         role="alert"
         className={clsx(
            "flex flex-col items-center gap-1 bg-white px-4 text-center whitespace-normal",
            compact ? "py-6" : "py-10",
            !embedded && "rounded border border-slate-200 shadow-sm"
         )}
      >
         <HiExclamationCircle
            aria-hidden
            className={clsx("mb-1 text-red-500", compact ? "size-7" : "size-9")}
         />
         <p
            className={clsx(
               "font-semibold text-red-800",
               compact ? "text-xs" : "text-sm"
            )}
         >
            {title}
         </p>
         {motivo && !repetido && (
            <p className="max-w-md text-xs text-slate-500">{motivo}</p>
         )}
         <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button
               variant="outline"
               size="xs"
               onClick={() => onRetry()}
               disabled={retrying}
               aria-busy={retrying}
            >
               Tentar novamente
            </Button>
            {acao}
         </div>
      </div>
   );
}
