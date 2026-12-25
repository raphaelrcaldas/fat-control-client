"use client";

import { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { getRoleTheme } from "@/constants/admin/roles";
import { useAuth } from "@/app/context/auth";
import SidebarItem from "./sidebarItem";
import SidebarCollapse from "./sidebarCollapse";
import { navItems } from "./navItems";
import { PiSignOut } from "react-icons/pi";
import { Button } from "flowbite-react";
import LoadingOverlay from "./loadingOverlay";
import { useRoleBased } from "../../hooks/useRoleBased";
import { usePermBased } from "../../hooks/usePermBased";
import { filtrarNavItems } from "./filtrarNavItems";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { confirmarSaida } from "@/hooks/useUnsavedChangesGuard";

interface SidebarProps {
   isOpen: boolean;
   isMobile: boolean;
   onClose: () => void;
   onLogout: () => void;
}

export default function SidebarWithFooter({
   isOpen,
   isMobile,
   onClose,
   onLogout,
}: SidebarProps) {
   const pathname = usePathname();
   const { user, userPg, roles, activeOrg } = useAuth();
   const perfis = roles.map((r) => getRoleTheme(r).label).join(", ");
   const { hasRole } = useRoleBased();
   const { hasPerm } = usePermBased();
   // Contexto "Sistema" = sem org ativa (control plane do admin de sistema).
   // Apenas admin pode ter active_org NULL.
   const isSystemContext = activeOrg === null;
   const useOverlay = isMobile;
   const [isLoggingOut, setIsLoggingOut] = useState(false);

   const handleLogout = async () => {
      if (!confirmarSaida()) return;
      setIsLoggingOut(true);
      await onLogout();
      // O loading será removido quando o componente desmontar após o logout
   };

   const filteredNavItems = useMemo(
      () => filtrarNavItems(navItems, { hasRole, hasPerm, isSystemContext }),
      [hasRole, hasPerm, isSystemContext]
   );

   return (
      <>
         {isLoggingOut && <LoadingOverlay message="Saindo..." />}
         <aside
            className={clsx(
               useOverlay ? "fixed" : "sticky",
               "top-16 bottom-0 left-0 z-40 shrink-0",
               "flex flex-col overflow-hidden bg-white shadow-xl",
               "transition-all duration-200 ease-in-out",
               isOpen ? "w-56" : useOverlay ? "w-56" : "w-0",
               useOverlay && (isOpen ? "translate-x-0" : "-translate-x-full")
            )}
         >
            {/* Área de navegação com scroll */}
            <nav
               aria-label="Navegação principal"
               className="flex-1 space-y-1 overflow-y-auto p-1"
            >
               {filteredNavItems.map((item, index) => {
                  if (item.type === "item") {
                     return (
                        <SidebarItem
                           key={item.path || index}
                           item={item}
                           isMobile={isMobile}
                           isActive={pathname === item.path}
                           onClick={onClose}
                        />
                     );
                  }

                  if (item.type === "collapse") {
                     return (
                        <SidebarCollapse
                           key={item.label + index}
                           item={item}
                           isMobile={isMobile}
                           pathname={pathname}
                           onClick={onClose}
                        />
                     );
                  }

                  return null;
               })}
            </nav>

            {/* Footer com info do usuário */}
            <div className="shrink-0 border-t border-gray-200 bg-gray-50 px-2 py-3">
               <div className="flex items-center gap-2">
                  <PostoInsignia
                     posto={userPg}
                     className="w-10"
                     superficie="var(--color-gray-50)"
                  />
                  <div className="min-w-0 flex-1">
                     <div className="truncate text-xs font-medium text-gray-800 uppercase">
                        {user}
                     </div>
                     <div
                        className="truncate text-xs text-gray-500 uppercase"
                        title={perfis}
                     >
                        {perfis}
                     </div>
                  </div>
                  <Button
                     className="p-1"
                     onClick={handleLogout}
                     color="alternative"
                     disabled={isLoggingOut}
                     aria-label="Sair"
                     title="Sair"
                  >
                     <PiSignOut size={21} aria-hidden />
                  </Button>
               </div>
            </div>
         </aside>
      </>
   );
}
