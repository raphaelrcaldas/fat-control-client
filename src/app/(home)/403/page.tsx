"use client";

import { Button } from "flowbite-react";
import { FaLock } from "react-icons/fa6";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ForbiddenPage() {
   return (
      <div className="mx-auto max-w-md py-10">
         <EmptyState
            icon={FaLock}
            title="Acesso negado"
            titleAs="h1"
            description="Você não tem permissão para acessar esta página no contexto atual. Verifique a organização ativa ou seu perfil de acesso."
            action={
               // Voltar para casa é navegação, não ação destrutiva: `primary`
               // (herda o tema da org), nunca `red`. Âncora, não `<Link>`: a
               // recarga de verdade remonta o AuthProvider, que reavalia a org
               // ativa (e reemite o token se ela foi revogada).
               <Button
                  as="a"
                  href="/"
                  color="primary"
                  size="sm"
                  className="text-xs"
               >
                  Voltar ao início
               </Button>
            }
         />
      </div>
   );
}
