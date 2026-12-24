import { useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

interface Origem {
   passos: number;
   pathname: string;
}

/**
 * Última tela DIFERENTE desta no histórico da aba, ou `null` se a pessoa
 * chegou por link direto. Trocar de aba interna (`?tab=`) também cria entrada
 * no histórico, e por isso entradas com o mesmo caminho são puladas.
 */
function acharOrigem(): Origem | null {
   const navegacao = window.navigation;
   // Navegador sem a Navigation API: `history.length` conta também páginas de
   // fora, e voltar às cegas poderia sair do sistema.
   if (!navegacao?.currentEntry) return null;
   // `entries()` traz só as páginas deste site, em sequência: o voltar nunca
   // sai do sistema.
   const entradas = navegacao.entries();
   const atual = navegacao.currentEntry.index;
   for (let i = atual - 1; i >= 0; i--) {
      const url = entradas[i].url;
      if (!url) continue;
      const { pathname } = new URL(url);
      if (pathname !== window.location.pathname) {
         return { passos: atual - i, pathname };
      }
   }
   return null;
}

const semInscricao = () => () => {};

/**
 * Voltar para a tela de origem, com os filtros que ela tinha; em acesso por
 * link direto, para `href` (a lista a que a tela pertence).
 *
 * `vaiParaHref` diz se o destino é a própria lista, para o botão poder nomeá-lo.
 */
export function useVoltar(href: string) {
   const router = useRouter();

   const voltar = useCallback(() => {
      const origem = acharOrigem();
      if (origem) window.history.go(-origem.passos);
      else router.push(href);
   }, [router, href]);

   const vaiParaHref = useSyncExternalStore(
      semInscricao,
      () => {
         const origem = acharOrigem();
         return !origem || origem.pathname === href.split("?")[0];
      },
      () => true
   );

   return { voltar, vaiParaHref };
}
