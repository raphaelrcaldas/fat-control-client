"use client";

import { useEffect, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { HiChevronDown, HiChevronRight } from "react-icons/hi";
import { cn } from "@/lib/utils";
import {
   Popover,
   PopoverContent,
   PopoverTitle,
   PopoverTrigger,
} from "@/components/ui/popover";
import { Tooltip } from "@/components/ui/tooltip";
import type { FilteredNavItem } from "./filtrarNavItems";
import SidebarItem, { ATUAL, estaEm, LINHA } from "./sidebarItem";

interface SidebarCollapseProps {
   item: FilteredNavItem;
   pathname: string;
   /** No trilho: os itens abrem num balão ao lado. */
   soIcone: boolean;
   onNavigate?: () => void;
}

/** Grupo do menu. Só o da tela atual nasce aberto. */
export default function SidebarCollapse({
   item,
   pathname,
   soIcone,
   onNavigate,
}: SidebarCollapseProps) {
   const Icon = item.icon;
   const filhos = item.children ?? [];
   const atual = filhos.some((f) => estaEm(pathname, f.path));
   const [aberto, setAberto] = useState(atual);
   const [balao, setBalao] = useState(false);

   useEffect(() => {
      if (atual) setAberto(true);
   }, [atual]);

   const lista = (onClick?: () => void) =>
      filhos.map((f) => (
         <li key={f.path}>
            <SidebarItem
               item={f}
               isActive={estaEm(pathname, f.path)}
               onClick={onClick}
               isChild
            />
         </li>
      ));

   if (soIcone) {
      return (
         <Popover open={balao} onOpenChange={setBalao}>
            <Tooltip content={item.label} side="right" disabled={balao}>
               <PopoverTrigger
                  aria-current={atual || undefined}
                  className={cn(
                     LINHA,
                     "data-popup-open:bg-slate-200",
                     atual && [ATUAL, "before:-left-2"]
                  )}
               >
                  <Icon aria-hidden />
                  <span className="sr-only">{item.label}</span>
                  <HiChevronRight
                     aria-hidden
                     className="absolute right-0 size-3!"
                  />
               </PopoverTrigger>
            </Tooltip>
            <PopoverContent side="right" align="start" className="w-56">
               <PopoverTitle className="border-primary-600 border-t-2 px-3 py-2 tracking-wide text-slate-700 uppercase">
                  {item.label}
               </PopoverTitle>
               <ul className="space-y-px border-t border-slate-200 p-1">
                  {lista(() => setBalao(false))}
               </ul>
            </PopoverContent>
         </Popover>
      );
   }

   return (
      <Collapsible.Root open={aberto} onOpenChange={setAberto}>
         <Collapsible.Trigger
            aria-current={(atual && !aberto) || undefined}
            className={cn(
               LINHA,
               atual && "text-primary-700 [&>svg]:text-primary-600 font-bold",
               // Recolhido, a tela atual sai de vista: o grupo a representa.
               atual && !aberto && "bg-primary-50"
            )}
         >
            <Icon aria-hidden />
            <span className="flex-1 truncate">{item.label}</span>
            <HiChevronDown
               aria-hidden
               className={cn("transition-transform", !aberto && "-rotate-90")}
            />
         </Collapsible.Trigger>
         <Collapsible.Panel className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 data-ending-style:h-0 data-starting-style:h-0">
            <ul className="ml-5 space-y-px border-l border-slate-200 pb-1 pl-2">
               {lista(onNavigate)}
            </ul>
         </Collapsible.Panel>
      </Collapsible.Root>
   );
}
