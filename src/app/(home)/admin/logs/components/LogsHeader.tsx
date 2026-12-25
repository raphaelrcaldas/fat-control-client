"use client";

import { Badge } from "flowbite-react";
import { HiClipboardList, HiRefresh } from "react-icons/hi";
import clsx from "clsx";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";

interface LogsHeaderProps {
   /** `null` = carga falhou: some a contagem em vez de anunciar "0 registros" */
   count: number | null;
   lastUpdated?: number;
   isFetching: boolean;
   onRefresh: () => void;
}

export function LogsHeader({
   count,
   lastUpdated,
   isFetching,
   onRefresh,
}: LogsHeaderProps) {
   const updatedAt = lastUpdated
      ? new Date(lastUpdated).toLocaleTimeString("pt-BR", {
           hour: "2-digit",
           minute: "2-digit",
        })
      : null;
   const registros =
      count === null
         ? null
         : `${count} ${count === 1 ? "registro" : "registros"}`;

   return (
      <PageHeader
         tone="system"
         icon={HiClipboardList}
         section="Administração"
         title="Logs"
         note={
            // No celular esta linha é o único indicador de volume: o Badge só
            // aparece a partir de sm
            <>
               {registros && <span className="sm:hidden">{registros}</span>}
               {updatedAt && (
                  <>
                     {registros && <span className="sm:hidden"> · </span>}
                     atualizado às {updatedAt}
                  </>
               )}
            </>
         }
      >
         {registros && (
            <Badge color="gray" size="sm" className="hidden sm:block">
               {registros}
            </Badge>
         )}
         <HeaderAction
            icon={HiRefresh}
            label="Atualizar"
            aria-label="Atualizar registros"
            variant="outline"
            onClick={onRefresh}
            disabled={isFetching}
            iconClassName={clsx(isFetching && "animate-spin")}
         />
      </PageHeader>
   );
}
