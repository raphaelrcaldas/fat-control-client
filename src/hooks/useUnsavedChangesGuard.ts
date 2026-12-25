"use client";

import { useEffect } from "react";

interface Options {
   enabled: boolean;
   message?: string;
}

// Há edição aberta enquanto houver guarda ligado: quem sai do app por fora do
// React (troca de organização, Sair) pergunta por aqui ANTES de mexer na sessão.
const ativos = new Set<{ message: string }>();
let saidaConfirmada = false;

/** `false` = há edição aberta e a pessoa preferiu ficar. */
export function confirmarSaida(): boolean {
   const [guarda] = ativos;
   return !guarda || window.confirm(guarda.message);
}

/**
 * Chamar imediatamente antes de recarregar, depois de `confirmarSaida`: o
 * `beforeunload` não pergunta de novo. Só aqui, e não no aceite, para uma
 * troca que falhe no meio seguir protegida.
 */
export function liberarSaida() {
   saidaConfirmada = true;
}

export function useUnsavedChangesGuard({
   enabled,
   message = "Há mudanças não salvas. Sair mesmo assim?",
}: Options) {
   useEffect(() => {
      if (!enabled) return;

      const guarda = { message };
      ativos.add(guarda);
      saidaConfirmada = false;

      const onBeforeUnload = (e: BeforeUnloadEvent) => {
         if (saidaConfirmada) return;
         e.preventDefault();
         e.returnValue = "";
         return "";
      };

      const onLinkClick = (event: MouseEvent) => {
         const anchor = (event.target as HTMLElement | null)?.closest(
            "a"
         ) as HTMLAnchorElement | null;
         if (!anchor) return;
         if (!anchor.href) return;
         if (anchor.target === "_blank") return;
         if (anchor.dataset.noGuard === "true") return;
         if (event.defaultPrevented) return;
         if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;

         let url: URL;
         try {
            url = new URL(anchor.href, window.location.origin);
         } catch {
            return;
         }
         if (url.origin !== window.location.origin) return;
         if (
            url.pathname === window.location.pathname &&
            url.search === window.location.search
         )
            return;

         if (!window.confirm(message)) {
            event.preventDefault();
            event.stopPropagation();
         }
      };

      // Voltar e avançar do navegador dentro do app não disparam nenhum dos
      // dois acima. O `history.go` do `useVoltar` não é `userInitiated`, e o
      // botão já perguntou. Entre documentos, quem pergunta é o
      // `beforeunload`. Mesmo critério de destino do clique em link: busca
      // diferente (`?tab=`) também pode desmontar a edição.
      const onTraverse = (event: NavigateEvent) => {
         if (
            event.navigationType !== "traverse" ||
            !event.userInitiated ||
            !event.cancelable ||
            !event.destination.sameDocument ||
            event.defaultPrevented
         )
            return;

         const url = new URL(event.destination.url);
         if (
            url.pathname === window.location.pathname &&
            url.search === window.location.search
         )
            return;

         if (!window.confirm(message)) event.preventDefault();
      };

      window.addEventListener("beforeunload", onBeforeUnload);
      document.addEventListener("click", onLinkClick, true);
      // Navegador sem a Navigation API segue sem a pergunta no voltar.
      window.navigation?.addEventListener("navigate", onTraverse);
      return () => {
         ativos.delete(guarda);
         window.navigation?.removeEventListener("navigate", onTraverse);
         window.removeEventListener("beforeunload", onBeforeUnload);
         document.removeEventListener("click", onLinkClick, true);
      };
   }, [enabled, message]);
}
