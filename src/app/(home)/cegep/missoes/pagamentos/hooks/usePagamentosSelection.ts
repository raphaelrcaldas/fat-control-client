"use client";

import { useCallback, useState } from "react";
import { PagamentoRecord } from "services/routes/cegep/financeiro";

const NENHUM: ReadonlySet<number> = new Set();

const somar = (records: PagamentoRecord[]) => ({
   quantidade: records.length,
   // Em centavos: a soma em ponto flutuante acumula resto.
   valorSoma:
      records.reduce(
         (soma, r) => soma + Math.round(Number(r.missao.valor_total) * 100),
         0
      ) / 100,
   diariasSoma: records.reduce(
      (soma, r) => soma + Number(r.missao.diarias ?? 0),
      0
   ),
});

/**
 * Seleção dos registros da página aberta. Só os ids são estado; marcados, somas
 * e o "todos" saem deles e da lista em tela, então a lista recarregada mantém a
 * seleção, com os valores novos.
 *
 * `recorte` identifica a consulta (página e filtros): mudou, a seleção zera.
 */
export function usePagamentosSelection(
   records: PagamentoRecord[] | null,
   recorte: string
) {
   const [selecao, setSelecao] = useState({ recorte, ids: NENHUM });

   // Ajuste durante o render (e não em efeito): nenhum quadro mostra a soma de
   // outra consulta. Quem sumiu da lista não volta marcado se reaparecer.
   if (selecao.recorte !== recorte) {
      setSelecao({ recorte, ids: NENHUM });
   } else if (records && selecao.ids.size > 0) {
      const presentes = records.filter((r) => selecao.ids.has(r.user_mis.id));
      if (presentes.length !== selecao.ids.size) {
         setSelecao({
            recorte,
            ids: new Set(presentes.map((r) => r.user_mis.id)),
         });
      }
   }

   const ids = selecao.recorte === recorte ? selecao.ids : NENHUM;
   const soma = somar((records ?? []).filter((r) => ids.has(r.user_mis.id)));
   const { quantidade } = soma;
   const todos = quantidade > 0 && quantidade === records?.length;

   // Estável: com até 1000 linhas em tela, marcar uma só redesenha a dela.
   const marcar = useCallback((id: number, marcado: boolean) => {
      setSelecao((atual) => {
         const novos = new Set(atual.ids);
         if (marcado) novos.add(id);
         else novos.delete(id);
         return { ...atual, ids: novos };
      });
   }, []);

   const limpar = () => setSelecao({ recorte, ids: NENHUM });

   const marcarTodos = (marcado: boolean) =>
      setSelecao({
         recorte,
         ids: marcado
            ? new Set((records ?? []).map((r) => r.user_mis.id))
            : NENHUM,
      });

   return {
      ids,
      ...soma,
      /** A soma com a página toda marcada: a maior que a faixa vai mostrar. */
      maximo: somar(records ?? []),
      todos,
      parcial: quantidade > 0 && !todos,
      marcar,
      marcarTodos,
      limpar,
   };
}
