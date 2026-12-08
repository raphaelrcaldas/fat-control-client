"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ExportColumn } from "./exportTypes";

/**
 * Escolha de colunas do usuario: quais entram e em que ordem.
 *
 * Vale so enquanto o modal esta aberto: cada abertura comeca sem coluna
 * opcional marcada e na ordem do catalogo. Nada e gravado no navegador —
 * lembrar a escolha da exportacao anterior fazia coluna aparecer marcada
 * sem o usuario ter pedido.
 */
export function useColumnPrefs<T>(columns: ExportColumn<T>[], open: boolean) {
   const optionalColumns = useMemo(
      () => columns.filter((c) => !c.required),
      [columns]
   );

   const [checked, setChecked] = useState<Set<string>>(() => new Set());
   /** Ordem escolhida; chave que falta aqui vai para o fim, na ordem do
    *  catalogo. */
   const [order, setOrder] = useState<string[]>([]);

   // So `open` nas deps, e nao o catalogo: tela que monta as colunas por
   // factory (`/ops/trip` precisa do rotulo da funcao, que vem de hook)
   // devolve um array NOVO a cada render do pai, e qualquer refetch do
   // react-query desmarcaria no meio da interacao a coluna recem-escolhida.
   useEffect(() => {
      if (!open) return;
      setChecked(new Set());
      setOrder([]);
   }, [open]);

   /** Marca ou desmarca um conjunto de uma vez ("todas" da secao ou geral). */
   const setMany = useCallback((keys: string[], value: boolean) => {
      setChecked((prev) => {
         const next = new Set(prev);
         for (const key of keys) {
            if (value) next.add(key);
            else next.delete(key);
         }
         return next;
      });
   }, []);

   const toggle = useCallback((key: string) => {
      setChecked((prev) => {
         const next = new Set(prev);
         if (next.has(key)) next.delete(key);
         else next.add(key);
         return next;
      });
   }, []);

   /** Colunas efetivas: fixas + marcadas, na ordem que o usuario remanejou. */
   const activeColumns = useMemo(() => {
      const active = columns.filter((c) => c.required || checked.has(c.key));

      // Coluna que a ordem remanejada nao conhece (marcada depois do
      // arrasto) herda a vaga logo APOS a sua vizinha de catalogo — nao vai
      // para o fim da fila.
      const salvo = new Map(order.map((key, i) => [key, i * 1000]));
      const posicao = new Map<string, number>();
      let ultima = -1000;
      for (const column of columns) {
         const p = salvo.get(column.key);
         if (p !== undefined) {
            ultima = p;
         } else {
            ultima += 1;
         }
         posicao.set(column.key, ultima);
      }

      return [...active].sort(
         (a, b) => (posicao.get(a.key) ?? 0) - (posicao.get(b.key) ?? 0)
      );
   }, [columns, checked, order]);

   return {
      optionalColumns,
      activeColumns,
      checked,
      toggle,
      setMany,
      setOrder,
   };
}
