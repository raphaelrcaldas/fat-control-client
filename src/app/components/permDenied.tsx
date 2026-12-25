"use client";

import { FaLock } from "react-icons/fa6";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { clearSessionCookies } from "@/lib/sessionCookies";

interface PermDeniedProps {
   /**
    * Mostra "Tentar novamente" e "Sair". Só para a negação de nível de app
    * (perfil sem role, no AuthProvider), onde o usuário não tem para onde ir.
    * Nas negações de página, o menu continua disponível — fica desligado.
    */
   comAcoes?: boolean;
}

export default function PermDenied({ comAcoes = false }: PermDeniedProps) {
   return (
      <div
         className={clsx(
            "mx-auto w-full max-w-md py-10",
            comAcoes && "flex min-h-screen flex-col justify-center px-4"
         )}
      >
         <EmptyState
            icon={FaLock}
            title="Acesso negado"
            titleAs="h1"
            description="Você não tem permissão para acessar esta página."
            action={
               comAcoes && (
                  <div className="flex justify-center gap-2">
                     {/* Recarga de verdade: remonta o AuthProvider, que
                         reavalia a org */}
                     <Button size="xs" onClick={() => window.location.reload()}>
                        Tentar novamente
                     </Button>
                     <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                           clearSessionCookies();
                           window.location.href = "/";
                        }}
                     >
                        Sair
                     </Button>
                  </div>
               )
            }
         />
      </div>
   );
}
