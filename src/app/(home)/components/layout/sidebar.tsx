"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { PiSignOut } from "react-icons/pi";
import { getRoleTheme } from "@/constants/admin/roles";
import { useAuth } from "@/app/context/auth";
import { cn } from "@/lib/utils";
import { confirmarSaida } from "@/hooks/useUnsavedChangesGuard";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Tooltip } from "@/components/ui/tooltip";
import { useRoleBased } from "../../hooks/useRoleBased";
import { usePermBased } from "../../hooks/usePermBased";
import { filtrarNavItems, type FilteredNavItem } from "./filtrarNavItems";
import LoadingOverlay from "./loadingOverlay";
import { Marca } from "./marca";
import { navItems } from "./navItems";
import SidebarCollapse from "./sidebarCollapse";
import SidebarItem, { estaEm } from "./sidebarItem";

interface SidebarProps {
   /** No computador: aberto, ou recolhido num trilho de ícones. */
   expandido: boolean;
   /** Gaveta do celular. */
   gavetaAberta: boolean;
   onFecharGaveta: () => void;
   onLogout: () => void;
}

/** Menu principal: no computador, aberto ou num trilho de ícones; abaixo de
 *  `lg`, numa gaveta. */
export default function Sidebar({
   expandido,
   gavetaAberta,
   onFecharGaveta,
   onLogout,
}: SidebarProps) {
   const [saindo, setSaindo] = useState(false);

   // A gaveta não existe em tela larga (celular ou tablet girado).
   useEffect(() => {
      if (!gavetaAberta) return;
      const aoRedimensionar = () => {
         if (window.innerWidth >= 1024) onFecharGaveta();
      };
      window.addEventListener("resize", aoRedimensionar);
      return () => window.removeEventListener("resize", aoRedimensionar);
   }, [gavetaAberta, onFecharGaveta]);

   const sair = () => {
      if (!confirmarSaida()) return;
      onFecharGaveta();
      // Fica até o componente desmontar, depois do logout.
      setSaindo(true);
      onLogout();
   };

   return (
      <>
         {saindo && <LoadingOverlay message="Saindo..." />}

         <aside
            className={cn(
               "hidden shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white transition-[width] duration-200 lg:flex",
               expandido ? "w-56" : "w-14"
            )}
         >
            <Navegacao soIcone={!expandido} />
            <Usuario soIcone={!expandido} onSair={sair} saindo={saindo} />
         </aside>

         <Dialog open={gavetaAberta} onOpenChange={onFecharGaveta}>
            <DialogContent side="left" className="max-w-72">
               <DialogHeader className="items-center border-slate-200 py-2.5 pr-2 pl-3">
                  <DialogTitle>
                     <Marca />
                  </DialogTitle>
               </DialogHeader>
               <Navegacao onNavigate={onFecharGaveta} />
               <Usuario onSair={sair} saindo={saindo} />
            </DialogContent>
         </Dialog>
      </>
   );
}

function Navegacao({
   soIcone = false,
   onNavigate,
}: {
   soIcone?: boolean;
   onNavigate?: () => void;
}) {
   const pathname = usePathname();
   const { activeOrg } = useAuth();
   const { hasRole } = useRoleBased();
   const { hasPerm } = usePermBased();
   // Sem org ativa = contexto Sistema, exclusivo do admin de sistema.
   const isSystemContext = activeOrg === null;
   const itens = useMemo(
      () => filtrarNavItems(navItems, { hasRole, hasPerm, isSystemContext }),
      [hasRole, hasPerm, isSystemContext]
   );

   const linha = (item: FilteredNavItem) => (
      <li key={item.label}>
         {item.path ? (
            <SidebarItem
               item={{ ...item, path: item.path }}
               isActive={estaEm(pathname, item.path)}
               soIcone={soIcone}
               onClick={onNavigate}
            />
         ) : (
            <SidebarCollapse
               item={item}
               pathname={pathname}
               soIcone={soIcone}
               onNavigate={onNavigate}
            />
         )}
      </li>
   );
   const gestao = itens.filter((i) => i.gestao);

   return (
      <nav
         aria-label="Navegação principal"
         className="flex min-h-0 flex-1 [scrollbar-width:thin] flex-col overflow-x-hidden overflow-y-auto overscroll-contain p-2"
      >
         <ul className="space-y-px">
            {itens.filter((i) => !i.gestao).map(linha)}
         </ul>
         {gestao.length > 0 && (
            <ul className="mt-auto space-y-px pt-1.5">
               <li aria-hidden className="mb-1.5 border-t border-slate-200" />
               {gestao.map(linha)}
            </ul>
         )}
      </nav>
   );
}

function Usuario({
   soIcone,
   onSair,
   saindo,
}: {
   soIcone?: boolean;
   onSair: () => void;
   saindo: boolean;
}) {
   const { user, userPg, roles } = useAuth();
   const perfis = roles.map((r) => getRoleTheme(r).label).join(", ");

   return (
      <div
         className={cn(
            "flex shrink-0 items-center gap-2.5 border-t border-slate-200 bg-slate-50 py-2",
            soIcone ? "flex-col" : "pr-2 pl-3"
         )}
      >
         <PostoInsignia
            posto={userPg}
            className="w-8"
            superficie="var(--color-slate-50)"
         />
         {!soIcone && (
            <div className="min-w-0 flex-1 text-xs uppercase">
               <div
                  className="truncate font-semibold text-slate-800"
                  title={user}
               >
                  {user}
               </div>
               <div className="truncate text-slate-500" title={perfis}>
                  {perfis}
               </div>
            </div>
         )}
         <Tooltip content="Sair" side="right" disabled={!soIcone}>
            <Button
               variant="ghost"
               size="icon"
               onClick={onSair}
               disabled={saindo}
               aria-label="Sair"
               title={soIcone ? undefined : "Sair"}
            >
               <PiSignOut aria-hidden className="size-5" />
            </Button>
         </Tooltip>
      </div>
   );
}
