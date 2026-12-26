"use client";

import { Menu } from "@base-ui/react/menu";
import type { IconType } from "react-icons";
import { HiDotsHorizontal } from "react-icons/hi";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

export interface MenuAction {
   label: string;
   icon: IconType;
   onSelect: () => void;
   /** Apaga ou descarta: em vermelho, depois de uma linha. */
   danger?: boolean;
}

/** Botão "⋯" com as ações menos usadas. Sem nenhuma ação, não aparece. */
export function ActionMenu({
   label = "Mais ações",
   actions,
}: {
   label?: string;
   actions: MenuAction[];
}) {
   if (actions.length === 0) return null;
   return (
      <Menu.Root modal={false}>
         <Menu.Trigger
            aria-label={label}
            title={label}
            className={buttonVariants({
               variant: "outline",
               size: "xs",
               className: "w-8 px-0",
            })}
         >
            <HiDotsHorizontal aria-hidden />
         </Menu.Trigger>
         <Menu.Portal>
            <Menu.Positioner
               align="end"
               sideOffset={4}
               collisionPadding={8}
               className="z-50"
            >
               <Menu.Popup className="bg-popover text-popover-foreground border-border min-w-48 rounded border py-1 text-xs shadow-lg outline-hidden">
                  {actions.map(({ label, icon: Icon, onSelect, danger }) => (
                     <Menu.Item
                        key={label}
                        onClick={onSelect}
                        className={cn(
                           "data-highlighted:bg-muted flex cursor-default items-center gap-2.5 px-3.5 py-2.5 outline-hidden",
                           danger &&
                              "text-destructive border-border not-first:mt-1 not-first:border-t"
                        )}
                     >
                        <Icon
                           aria-hidden
                           className={cn("size-4", !danger && "text-slate-500")}
                        />
                        {label}
                     </Menu.Item>
                  ))}
               </Menu.Popup>
            </Menu.Positioner>
         </Menu.Portal>
      </Menu.Root>
   );
}
