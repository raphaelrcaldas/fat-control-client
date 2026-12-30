"use client";

import { useState } from "react";

export type SortDirection = "asc" | "desc";

export interface SortConfig<K extends string> {
   key: K;
   direction: SortDirection;
}

/**
 * Estado de ordenação de tabela: mantém `key`/`direction` e alterna a direção
 * ao reclicar a mesma coluna.
 *
 * Nasceu nas tabelas do comissionamento e mora aqui porque não tem nada de
 * comiss: é primitiva de tabela, usada também pelo efetivo da operação.
 */
export function useSortConfig<K extends string>(initial: SortConfig<K>) {
   const [sortConfig, setSortConfig] = useState<SortConfig<K>>(initial);

   const requestSort = (key: K) =>
      setSortConfig((prev) => ({
         key,
         direction:
            prev.key === key && prev.direction === "asc" ? "desc" : "asc",
      }));

   return { sortConfig, requestSort };
}

/**
 * Comparador genérico com tratamento de null/undefined (nulos sempre ao fim,
 * independente da direção). Substitui a lógica repetida nas duas tabelas.
 */
export function compareValues(
   a: unknown,
   b: unknown,
   direction: SortDirection
): number {
   if (a === b) return 0;
   if (a == null) return direction === "asc" ? 1 : -1;
   if (b == null) return direction === "asc" ? -1 : 1;
   if (a < b) return direction === "asc" ? -1 : 1;
   return direction === "asc" ? 1 : -1;
}
