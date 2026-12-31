"use client";

import { useCallback, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { clearSessionCookies } from "@/lib/sessionCookies";
import { usePersistedState } from "@/hooks/usePersistedState";
import Navbar from "./components/layout/navbar";
import Sidebar from "./components/layout/sidebar";
import PageTransition from "./components/layout/page-transition";
import { QuadsProvider } from "./context/quads";
import { AuthProvider } from "../context/auth";
import { getQueryClient } from "@/lib/queryClient";
import { liberarSaida } from "@/hooks/useUnsavedChangesGuard";
import { SaudacaoAnoNovo } from "./ano-novo/saudacaoAnoNovo";

interface RootLayoutProps {
   children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
   const [menuExpandido, setMenuExpandido] = usePersistedState(
      "sidebar:desktopOpen",
      true
   );
   const [menuAberto, setMenuAberto] = useState(false);
   const router = useRouter();
   const pathname = usePathname();

   const handleLogout = async () => {
      // O menu já perguntou pela edição aberta.
      liberarSaida();
      getQueryClient().clear();
      clearSessionCookies();
      router.refresh();
   };

   const fecharMenu = useCallback(() => setMenuAberto(false), []);

   return (
      <AuthProvider>
         <QuadsProvider>
            <div className="flex h-dvh flex-col overflow-hidden bg-gray-50">
               <Navbar
                  menuExpandido={menuExpandido}
                  onAlternarMenu={() => setMenuExpandido(!menuExpandido)}
                  onAbrirMenu={() => setMenuAberto(true)}
               />

               <div className="flex min-h-0 flex-1 overflow-hidden">
                  <Sidebar
                     expandido={menuExpandido}
                     gavetaAberta={menuAberto}
                     onFecharGaveta={fecharMenu}
                     onLogout={handleLogout}
                  />

                  <main className="flex-1 overflow-auto p-1 md:p-2">
                     <PageTransition key={pathname}>{children}</PageTransition>
                  </main>
               </div>
            </div>
         </QuadsProvider>
         <SaudacaoAnoNovo />
      </AuthProvider>
   );
}
