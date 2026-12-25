"use client";

import { FaLock } from "react-icons/fa6";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ForbiddenPage() {
   return (
      <div className="mx-auto w-full max-w-md py-10">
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
               <a href="/" className={buttonVariants({ size: "xs" })}>
                  Voltar ao início
               </a>
            }
         />
      </div>
   );
}
