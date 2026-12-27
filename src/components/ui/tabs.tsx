"use client";

import type { ReactNode } from "react";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";

/** Abas de uma página. No celular dividem a largura por igual, e as que não
 *  cabem descem para outra linha. O painel
 *  escondido desmonta; `keepMounted` guarda o que está aberto nele. */
export function Tabs<T extends string>({
   label,
   value,
   onChange,
   tabs,
}: {
   /** Nome do conjunto, para o leitor de tela. */
   label: string;
   value: T;
   onChange: (value: T) => void;
   tabs: readonly {
      key: T;
      label: ReactNode;
      content: ReactNode;
      keepMounted?: boolean;
   }[];
}) {
   return (
      <TabsPrimitive.Root value={value} onValueChange={onChange}>
         <TabsPrimitive.List
            aria-label={label}
            className="border-border flex flex-wrap border-b sm:px-3.5"
         >
            {tabs.map((tab) => (
               <TabsPrimitive.Tab
                  key={tab.key}
                  value={tab.key}
                  className="focus-visible:ring-primary data-active:border-primary-500 data-active:text-primary-700 border-b-2 border-transparent px-1.5 py-2.5 text-xs font-medium whitespace-nowrap text-slate-500 outline-hidden hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-inset max-sm:flex-1 sm:px-3.5"
               >
                  {tab.label}
               </TabsPrimitive.Tab>
            ))}
         </TabsPrimitive.List>
         {tabs.map((tab) => (
            <TabsPrimitive.Panel
               key={tab.key}
               value={tab.key}
               keepMounted={tab.keepMounted}
               className="focus-visible:ring-primary outline-hidden focus-visible:ring-2 focus-visible:ring-inset"
            >
               {tab.content}
            </TabsPrimitive.Panel>
         ))}
      </TabsPrimitive.Root>
   );
}

/** Leva o foco à aba aberta (ou à do seletor) quando quem acionou some da tela:
 *  sem isto ele cairia no `body`. */
export function focarAba(seletor = '[role="tab"][aria-selected="true"]') {
   document.querySelector<HTMLElement>(seletor)?.focus({ preventScroll: true });
}
