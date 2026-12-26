"use client";

import { useCallback, useMemo, useState } from "react";
import { HiUserAdd, HiUsers } from "react-icons/hi";
import clsx from "clsx";
import { Pagination } from "@/components/ui/pagination";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { OffPageNotice } from "@/components/lista/MilitarRow";
import { useUnidadeOptions, useUsers } from "@/hooks/queries";
import { exportUsers, type UserPublic } from "services/routes/users";
import { PermBased, usePermBased } from "../hooks/usePermBased";
import {
   selecaoDaPagina,
   useExportCart,
} from "@/components/export/useExportCart";
import { ExportCartBar } from "@/components/export/ExportCartBar";
import { ExportCartDrawer } from "@/components/export/ExportCartDrawer";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { usersExportColumns } from "./exportColumns";
import { UserFilters } from "./components/UserFilters";
import { UserFormModal } from "./components/UserFormModal";
import { UserTable } from "./components/UserTable";
import { UserCard } from "./components/UserCard";
import { UsersListSkeleton } from "./components/UsersListSkeleton";
import { useUsersFilters, PER_PAGE_OPTIONS } from "./hooks/useUsersFilters";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

const getUserId = (user: UserPublic) => user.id;

export default function UsersPage() {
   const filtros = useUsersFilters();
   const {
      currentPage,
      perPage,
      perPageExibido,
      hasFilters,
      queryParams,
      setPage,
      setPerPage,
      clearFilters,
   } = filtros;

   const [showCreateModal, setShowCreateModal] = useState(false);
   const [showCartDrawer, setShowCartDrawer] = useState(false);
   const [showExportModal, setShowExportModal] = useState(false);

   // Carrinho de exportacao: guarda o objeto inteiro, entao a selecao
   // sobrevive a paginacao e a troca de filtro sem nenhuma busca extra na
   // hora de gerar a planilha.
   const cart = useExportCart<UserPublic>(getUserId, compareByAntiguidade);

   // `users.export` e ortogonal a `users.view`: e o privilegio de tirar PII
   // do sistema, nao o de enxergar a listagem.
   const { hasPerm } = usePermBased();
   const podeHidratar = hasPerm("users", "export");
   const podeCriar = hasPerm("users", "create");
   const exportColumns = useMemo(
      () => usersExportColumns(podeHidratar),
      [podeHidratar]
   );

   // Uma requisicao, no clique de exportar. O `id` casa as duas metades: o
   // que veio da listagem e o que so existe no cadastro completo.
   const hydrate = useCallback(async (linhas: UserPublic[]) => {
      const completos = await exportUsers(linhas.map((u) => u.id));
      const porId = new Map(completos.map((u) => [u.id, u]));
      return linhas.map((u) => ({ ...u, ...porId.get(u.id) }));
   }, []);

   const { data, isLoading, isFetching, isPlaceholderData, isError, refetch } =
      useUsers(queryParams);

   const usuarios = data?.items ?? [];
   const totalPages = data?.pages ?? 1;
   const total = data?.total ?? 0;

   const unidades = useUnidadeOptions();
   const nomeDaUnidade = ({ unidade }: UserPublic) =>
      unidades.find((u) => u.value === unidade)?.label ?? unidade;

   const selecao = selecaoDaPagina(cart, usuarios, getUserId);

   // keepPreviousData: na 1ª carga mostra skeleton; no refetch esmaece o
   // conteúdo anterior sem overlay (regra de refetch suave).
   const softLoading = isFetching && !isLoading;

   return (
      // `lg:pb-24` reservado SEMPRE no desktop, e nao so com o carrinho
      // cheio: condicional, marcar o primeiro militar empurraria a pagina
      // inteira para cima. Ate `lg` nao ha barra de carrinho, nem folga.
      <div className="flex flex-col space-y-2 lg:pb-24">
         <PageHeader
            icon={HiUsers}
            section="Cadastro"
            title="Usuários"
            note={
               isLoading
                  ? "Carregando…"
                  : !isError &&
                    `${total} ${queryParams.active ? "ativos" : "inativos"}`
            }
         >
            <PermBased resource="users" requiredPerm="create">
               <HeaderAction
                  icon={HiUserAdd}
                  label="Novo Usuário"
                  onClick={() => setShowCreateModal(true)}
               />
            </PermBased>
         </PageHeader>

         <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            <UserFilters
               filtros={filtros}
               resultado={
                  isError || isFetching
                     ? "Ver usuários"
                     : `Ver ${total} ${total === 1 ? "usuário" : "usuários"}`
               }
            />

            <OffPageNotice
               quantidade={isLoading ? 0 : selecao.foraDaPagina}
               className="hidden lg:block"
            />

            {/* Conteúdo */}
            {isLoading ? (
               <UsersListSkeleton rows={perPage} />
            ) : isError && !data ? (
               // Falha sem lista em tela: "Nenhum usuário cadastrado" seria
               // mentira depois de um erro de rede
               <ErrorState
                  embedded
                  title="Não foi possível carregar os usuários"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : usuarios.length === 0 && isPlaceholderData ? (
               // Lista vazia que é a da consulta ANTERIOR (keepPreviousData):
               // depois do "Limpar" ela ainda é a do filtro antigo, e nem
               // "Nenhum encontrado" nem "Nenhum cadastrado" valem até a
               // resposta nova chegar.
               <UsersListSkeleton rows={perPage} />
            ) : usuarios.length === 0 ? (
               <EmptyState
                  embedded
                  icon={HiUsers}
                  titleAs="h2"
                  title={
                     hasFilters
                        ? "Nenhum usuário encontrado"
                        : "Nenhum usuário cadastrado"
                  }
                  description={
                     hasFilters
                        ? "Não encontramos resultados com os filtros aplicados. Tente ajustar os filtros."
                        : podeCriar
                          ? "Comece adicionando o primeiro usuário ao sistema."
                          : "Os usuários cadastrados aparecem aqui."
                  }
                  action={
                     hasFilters && (
                        <Button
                           variant="outline"
                           size="xs"
                           onClick={clearFilters}
                        >
                           Limpar filtros
                        </Button>
                     )
                  }
               />
            ) : (
               <>
                  <div
                     className={clsx(
                        "transition-opacity duration-200",
                        softLoading ? "opacity-50" : "opacity-100"
                     )}
                  >
                     {/* Refetch (ex.: troca de página) que falhou com dado em
                      tela: mantém a lista e avisa */}
                     {isError && (
                        <StaleNotice
                           className="mx-2 mt-2"
                           onRetry={refetch}
                           retrying={isFetching}
                        />
                     )}

                     {/* Tabela Desktop */}
                     <UserTable
                        usuarios={usuarios}
                        cart={cart}
                        nomeDaUnidade={nomeDaUnidade}
                        selection={selecao}
                     />

                     {/* Até `lg`: no tablet a tabela estourava a largura e
                         escondia a seta de detalhes. */}
                     <ul className="divide-y divide-slate-100 lg:hidden">
                        {usuarios.map((user) => (
                           <li key={user.id}>
                              <UserCard
                                 user={user}
                                 unidade={nomeDaUnidade(user)}
                              />
                           </li>
                        ))}
                     </ul>
                  </div>
                  {/* Footer com Paginação */}
                  <Pagination
                     className="border-t border-slate-100 p-3"
                     currentPage={currentPage}
                     totalPages={totalPages}
                     onPageChange={setPage}
                     contagem={data}
                     porPagina={{
                        value: perPageExibido,
                        options: PER_PAGE_OPTIONS,
                        onChange: setPerPage,
                     }}
                     atualizando={softLoading}
                  />
               </>
            )}
         </div>

         <UserFormModal
            show={showCreateModal}
            onClose={() => setShowCreateModal(false)}
         />

         <ExportCartBar
            cart={cart}
            getId={getUserId}
            getLabel={(user) => `${user.p_g} ${user.nome_guerra}`}
            onReview={() => setShowCartDrawer(true)}
            onExport={() => setShowExportModal(true)}
            noun={{ one: "militar", many: "militares" }}
            hidden={showCartDrawer || showExportModal}
         />

         <ExportCartDrawer
            show={showCartDrawer}
            onClose={() => setShowCartDrawer(false)}
            cart={cart}
            getId={getUserId}
            getLabel={(user) => ({
               primary: `${user.p_g} ${user.nome_guerra}`,
               secondary: user.nome_completo ?? undefined,
            })}
            onExport={() => {
               setShowCartDrawer(false);
               setShowExportModal(true);
            }}
            title="Militares selecionados"
            noun={{ one: "militar", many: "militares" }}
         />

         <ExportColumnsModal
            show={showExportModal}
            onClose={() => setShowExportModal(false)}
            rows={cart.items}
            columns={exportColumns}
            hydrate={hydrate}
            fileBaseName="usuarios"
            sheetName="Usuários"
         />
      </div>
   );
}
