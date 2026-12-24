"use client";

import { useState } from "react";
import clsx from "clsx";
import { HiOfficeBuilding, HiPlus } from "react-icons/hi";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useDadosBancarios, useDadosBancariosOrfaos } from "@/hooks/queries";
import { DadosBancariosToolbar } from "./components/DadosBancariosToolbar";
import { OrfaosAlert } from "./components/OrfaosAlert";
import { EmptyState } from "./components/EmptyState";
import ListDadosBancarios from "./components/listDadosBancarios";
import ListDadosBancariosSkeleton from "./components/ListDadosBancariosSkeleton";
import DetailDadosBancarios from "./components/detailDadosBancarios";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

export default function DadosBancariosPage() {
   const [searchUser, setSearchUser] = useState("");
   const [showCreate, setShowCreate] = useState(false);

   const debouncedSearch = useDebouncedValue(searchUser, 300).trim();

   // Só quem pode limpar vê o alerta; sem a permissão, nem busca os órfãos.
   const { hasPerm } = usePermBased();
   const {
      data: orfaos,
      isError: isOrfaosError,
      isFetching: isOrfaosFetching,
      refetch: refetchOrfaos,
   } = useDadosBancariosOrfaos({
      enabled: hasPerm("cegep.dados_bancarios", "delete"),
   });

   const {
      data: dadosBancarios = [],
      isLoading,
      isFetching,
      isError,
      refetch,
   } = useDadosBancarios({
      search: debouncedSearch || undefined,
   });

   const clearSearch = () => setSearchUser("");

   return (
      <div className="space-y-2">
         <PageHeader
            icon={HiOfficeBuilding}
            section="CEGEP"
            title="Dados Bancários"
            note={
               <span title="Gerencie contas correntes dos militares">
                  Gerencie contas correntes dos militares
               </span>
            }
         >
            <PermBased resource="cegep.dados_bancarios" requiredPerm="create">
               <HeaderAction
                  icon={HiPlus}
                  label="Cadastrar"
                  onClick={() => setShowCreate(true)}
               />
            </PermBased>
         </PageHeader>

         <DadosBancariosToolbar
            search={searchUser}
            onSearchChange={setSearchUser}
            total={dadosBancarios.length}
            isLoading={isLoading}
            isError={isError && dadosBancarios.length === 0}
         />

         <PermBased resource="cegep.dados_bancarios" requiredPerm="delete">
            <OrfaosAlert
               orfaos={orfaos}
               isError={isOrfaosError}
               isFetching={isOrfaosFetching}
               onRetry={() => refetchOrfaos()}
            />
         </PermBased>

         <section
            className={clsx(
               "transition-opacity",
               isFetching && !isLoading && "opacity-50"
            )}
         >
            {isLoading ? (
               <ListDadosBancariosSkeleton />
            ) : isError && dadosBancarios.length === 0 ? (
               // Erro nunca vira "nenhum registro": sem dado, mostra a falha.
               <ErrorState
                  title="Não foi possível carregar os dados bancários"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : dadosBancarios.length === 0 ? (
               <EmptyState
                  search={debouncedSearch}
                  onClear={clearSearch}
                  onCreate={() => setShowCreate(true)}
               />
            ) : (
               <div className="space-y-2">
                  {isError && (
                     <StaleNotice onRetry={refetch} retrying={isFetching} />
                  )}
                  <ListDadosBancarios dados={dadosBancarios} />
               </div>
            )}
         </section>

         {showCreate && (
            <DetailDadosBancarios
               show={showCreate}
               onClose={() => setShowCreate(false)}
            />
         )}
      </div>
   );
}
