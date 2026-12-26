"use client";

import type { ReactNode } from "react";
import type { IconType } from "react-icons";

interface EmptyStateProps {
   icon: IconType;
   title: string;
   /** Elemento do título — "h1" quando o EmptyState é o conteúdo da página */
   titleAs?: "p" | "h1" | "h2";
   description?: string;
   action?: ReactNode;
   /** Dentro de um card: sem moldura própria e com altura de lista. */
   embedded?: boolean;
}

export function EmptyState({
   icon: Icon,
   title,
   titleAs: Title = "p",
   description,
   action,
   embedded = false,
}: EmptyStateProps) {
   return (
      <div
         className={
            embedded
               ? "flex min-h-96 flex-col items-center justify-center p-7 text-center"
               : "rounded border border-slate-200 bg-white p-7 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800"
         }
      >
         <Icon className="mx-auto mb-4 h-10 w-10 text-gray-400 dark:text-gray-500" />
         <Title className="text-sm font-medium text-gray-600 dark:text-gray-300">
            {title}
         </Title>
         {description && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
               {description}
            </p>
         )}
         {action && <div className="mt-3">{action}</div>}
      </div>
   );
}
