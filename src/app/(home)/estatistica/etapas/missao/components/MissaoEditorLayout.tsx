"use client";

import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/utils";

/**
 * Altura do topo do editor a partir de lg: cabeçalho e topo da sidebar usam a
 * mesma, para as bordas inferiores formarem uma linha só.
 */
export const EDITOR_TOP_H = "lg:h-26";

/**
 * Desfazer e salvar tiram da tela o botão que tinha o foco: em vez de cair no
 * <body>, ele vai para o conteúdo. No próximo ciclo, com a tela já redesenhada.
 */
export function focarConteudoSePerdido(ref: RefObject<HTMLElement | null>) {
   setTimeout(() => {
      if (document.activeElement === document.body)
         ref.current?.focus({ preventScroll: true });
   });
}

type Props = {
   header: ReactNode;
   sidebar: ReactNode;
   content: ReactNode;
   contentRef?: RefObject<HTMLDivElement | null>;
   /** Largura da lateral, quando os nomes pedem mais que os 320px. */
   sidebarClassName?: string;
};

export function MissaoEditorLayout({
   header,
   sidebar,
   content,
   contentRef,
   sidebarClassName,
}: Props) {
   return (
      // dvh (nao vh): no mobile a barra de enderenco encolhe a viewport e o
      // `vh` continua medindo a altura maxima, jogando o rodape do editor pra
      // fora da tela. O desconto e o do shell do (home): navbar + padding
      // do <main> (p-1 => 0.5rem; md:p-2 => 1rem).
      <div className="flex h-[calc(100dvh-var(--altura-topo)-(--spacing(2)))] min-h-0 flex-col overflow-hidden border border-slate-200 bg-gray-50 shadow md:h-[calc(100dvh-var(--altura-topo)-(--spacing(4)))]">
         <div className="flex min-h-0">
            {/* shrink-0: sem ele o flex espremia a coluna de 320px */}
            <div
               className={cn(
                  "hidden h-full min-h-0 w-80 shrink-0 lg:block",
                  sidebarClassName
               )}
            >
               {sidebar}
            </div>
            <div className="flex min-h-0 w-full min-w-0 flex-col">
               {header}
               {/* div, não <main>: o layout do (home) já provê o main da página
                   (main aninhado/duplicado reprova landmarks no axe) */}
               {/* `relative`: sem ele, o texto `sr-only` do conteúdo se ancora fora
                   daqui e faz a página inteira rolar, escondendo o cabeçalho */}
               <div
                  ref={contentRef}
                  tabIndex={-1}
                  className="relative flex-1 overflow-y-auto py-5 outline-none"
               >
                  {/* `@container`: em 1024px, com menu e lateral, sobram ~460px
                      aqui, menos que num tablet */}
                  <div className="@container mx-auto flex max-w-5xl flex-col gap-4">
                     {content}
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
