"use client";

import { Button } from "flowbite-react";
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
      <div className="flex h-screen flex-col items-center justify-center text-center">
         <h1 className="text-xl font-bold text-gray-700">Acesso Negado</h1>
         <p className="text-sm uppercase">
            Você não tem permissão para acessar esta página.
         </p>
         {comAcoes && (
            <div className="mt-4 flex gap-2">
               {/* Recarga de verdade: remonta o AuthProvider, que reavalia a org */}
               <Button
                  size="sm"
                  className="text-xs"
                  color="primary"
                  onClick={() => window.location.reload()}
               >
                  Tentar novamente
               </Button>
               <Button
                  size="sm"
                  className="text-xs"
                  color="light"
                  onClick={() => {
                     clearSessionCookies();
                     window.location.href = "/";
                  }}
               >
                  Sair
               </Button>
            </div>
         )}
      </div>
   );
}
