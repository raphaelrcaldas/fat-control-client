"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";

/** Linha do menu, de item ou de grupo. O ícone fica no mesmo lugar com o menu
 *  aberto e no trilho. */
export const LINHA =
   "focus-visible:ring-primary relative flex min-h-10 w-full items-center gap-2.5 rounded px-3 text-left text-sm font-medium text-slate-700 outline-hidden transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-inset lg:min-h-8 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-slate-500";

/** Onde a pessoa está: fundo e barra na cor da marca. */
export const ATUAL =
   "bg-primary-100 text-primary-800 hover:bg-primary-100 hover:text-primary-800 before:bg-primary-600 font-bold before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-full [&>svg]:text-primary-700";

/** A tela do item ou uma aberta a partir dela. */
export const estaEm = (pathname: string, path: string) =>
   pathname === path || pathname.startsWith(path + "/");

interface SidebarItemProps {
   item: { icon: IconType; label: string; path: string };
   isActive: boolean;
   /** Item de grupo: menor que os do primeiro nível. */
   isChild?: boolean;
   /** No trilho: o nome vira dica. */
   soIcone?: boolean;
   onClick?: () => void;
}

export default function SidebarItem({
   item,
   isActive,
   isChild,
   soIcone,
   onClick,
}: SidebarItemProps) {
   const Icon = item.icon;

   return (
      <Tooltip content={item.label} side="right" disabled={!soIcone}>
         {/* Link, e não `router.push`: o guarda de mudanças não salvas intercepta
             cliques em `<a>`, e a tela pode ser aberta em outra aba. Sem
             prefetch: são dezenas de itens à vista. */}
         <Link
            href={item.path}
            prefetch={false}
            aria-current={isActive ? "page" : undefined}
            onClick={onClick}
            className={cn(
               LINHA,
               isChild && "text-xs font-normal text-slate-600",
               isActive && [ATUAL, soIcone && "before:-left-2"]
            )}
         >
            <Icon aria-hidden />
            <span className={soIcone ? "sr-only" : "truncate"}>
               {item.label}
            </span>
         </Link>
      </Tooltip>
   );
}
