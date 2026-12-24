"use client";

import { Button } from "flowbite-react";
import { HiExclamationCircle } from "react-icons/hi";
import clsx from "clsx";

interface ErrorStateProps {
   /** "Não foi possível carregar…", sem ponto final. */
   title: string;
   /** Erro da consulta: a mensagem dele vira o motivo. */
   error?: unknown;
   onRetry: () => void;
   retrying?: boolean;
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
   embedded = false,
   compact = false,
}: ErrorStateProps) {
   const motivo = error instanceof Error ? error.message : "";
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
         <Button
            color="light"
            size="xs"
            className="mt-3"
            onClick={() => onRetry()}
            disabled={retrying}
         >
            Tentar novamente
         </Button>
      </div>
   );
}
