"use client";

import { Badge } from "flowbite-react";
import { FaPlus, FaUserShield } from "react-icons/fa6";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";

interface AcessosHeaderProps {
   /** Usuários visíveis (após o filtro) */
   count?: number;
   /** Total de usuários; difere de `count` quando há filtro ativo */
   total?: number;
   onAdd: () => void;
   /** Perfis/organizações ainda não carregaram (ou falharam): o modal abriria sem perfis */
   addDisabled?: boolean;
}

export function AcessosHeader({
   count,
   total,
   onAdd,
   addDisabled = false,
}: AcessosHeaderProps) {
   return (
      <PageHeader icon={FaUserShield} section="Administração" title="Acessos">
         {count !== undefined && total !== undefined && (
            <Badge
               color="primary"
               size="sm"
               className="px-2 py-1 whitespace-nowrap"
            >
               <span aria-hidden className="sm:hidden">
                  {count === total ? count : `${count}/${total}`}
               </span>
               <span className="sr-only sm:not-sr-only">
                  {count === total ? count : `${count} de ${total}`}{" "}
                  {total === 1 ? "usuário" : "usuários"}
               </span>
            </Badge>
         )}
         <HeaderAction
            icon={FaPlus}
            label="Adicionar"
            onClick={onAdd}
            disabled={addDisabled}
         />
      </PageHeader>
   );
}
