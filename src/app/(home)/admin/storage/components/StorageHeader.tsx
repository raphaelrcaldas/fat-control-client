"use client";

import { Badge } from "flowbite-react";
import { MdStorage } from "react-icons/md";
import { HiRefresh } from "react-icons/hi";
import clsx from "clsx";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { formatHoraLocal } from "@/../utils/dateHandler";

interface StorageHeaderProps {
   bucketCount?: number;
   lastUpdated?: number;
   isFetching: boolean;
   onRefresh: () => void;
}

export function StorageHeader({
   bucketCount,
   lastUpdated,
   isFetching,
   onRefresh,
}: StorageHeaderProps) {
   const updatedAt = lastUpdated ? formatHoraLocal(lastUpdated) : null;
   const buckets =
      bucketCount === undefined
         ? null
         : `${bucketCount} ${bucketCount === 1 ? "bucket" : "buckets"}`;

   return (
      <PageHeader
         tone="system"
         icon={MdStorage}
         section="Administração"
         title="Storage"
         note={
            // No celular esta linha é o único indicador de volume: o Badge só
            // aparece a partir de sm
            <>
               {buckets && <span className="sm:hidden">{buckets}</span>}
               {updatedAt && (
                  <>
                     {buckets && <span className="sm:hidden"> · </span>}
                     atualizado às {updatedAt}
                  </>
               )}
            </>
         }
      >
         {buckets && (
            <Badge color="gray" size="sm" className="hidden sm:block">
               {buckets}
            </Badge>
         )}
         <HeaderAction
            icon={HiRefresh}
            label="Atualizar"
            aria-label="Atualizar estatísticas do storage"
            variant="outline"
            onClick={onRefresh}
            disabled={isFetching}
            iconClassName={clsx(isFetching && "animate-spin")}
         />
      </PageHeader>
   );
}
