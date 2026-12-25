import { useCallback, useState } from "react";

/**
 * Marcações das janelas do PAOP sobre um conjunto que pode mudar com a janela
 * aberta. Guarda só o que a pessoa mudou: o resto segue o que está no plano, e
 * o que outra pessoa incluiu não é removido ao salvar.
 */
export function useMarcacoes(noPlano: number[], fixos: number[] = []) {
   const [escolhas, setEscolhas] = useState<Record<number, boolean>>({});

   const marcados = [
      ...new Set([...noPlano, ...Object.keys(escolhas).map(Number)]),
   ].filter(
      (id) => fixos.includes(id) || (escolhas[id] ?? noPlano.includes(id))
   );

   const alterado =
      marcados.length !== noPlano.length ||
      noPlano.some((id) => !marcados.includes(id));

   function alternar(id: number) {
      const marcar = !marcados.includes(id);
      setEscolhas((atual) => {
         const { [id]: _anterior, ...resto } = atual;
         // Voltar ao que está no plano não é escolha: se ficasse guardada,
         // removeria o item que outra pessoa incluísse depois.
         return marcar === noPlano.includes(id)
            ? resto
            : { ...resto, [id]: marcar };
      });
   }

   const limpar = useCallback(() => setEscolhas({}), []);

   return { marcados, alterado, alternar, limpar };
}
