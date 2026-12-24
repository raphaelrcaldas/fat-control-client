"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useCallback, useMemo, useState } from "react";
import { Badge, Button, Label, TextInput } from "flowbite-react";
import {
   HiExclamationCircle,
   HiFilter,
   HiSearch,
   HiUserAdd,
   HiUsers,
} from "react-icons/hi";
import clsx from "clsx";
import { Pagination } from "@/components/Pagination";
import { MultiSelect } from "@/components/MultiSelect";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SearchableSelect } from "@/components/SearchableSelect";
import { SelectDaUrl } from "@/components/SelectDaUrl";
import { postoGradRecords } from "services/routes/postos";
import { quadroOptions } from "@/constants/militar/quadros";
import { especialidadeOptions } from "@/constants/militar/especialidades";
import { useUsers } from "@/hooks/queries";
import { exportUsers, type UserPublic } from "services/routes/users";
import { PermBased, usePermBased } from "../hooks/usePermBased";
import { useExportCart } from "@/components/export/useExportCart";
import { ExportCartBar } from "@/components/export/ExportCartBar";
import { ExportCartDrawer } from "@/components/export/ExportCartDrawer";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import { usersExportColumns } from "./exportColumns";
import { UserCreateModal } from "./components/UserCreateModal";
import { UserTable } from "./components/UserTable";
import { UserCard } from "./components/UserCard";
import { UsersListSkeleton } from "./components/UsersListSkeleton";
import { useUsersFilters, PER_PAGE_OPTIONS } from "./hooks/useUsersFilters";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";

// Opções dos MultiSelects
const PG_OPTIONS = postoGradRecords.map((pg) => ({
   value: pg.short,
   label: pg.mid,
}));

const STATUS_OPTIONS = [
   { label: "Ativos", value: "true" },
   { label: "Inativos", value: "false" },
];

export default function UsersPage() {
   const {
      filterName,
      filterPG,
      filterQuadro,
      filterEsp,
      filterActive,
      currentPage,
      perPage,
      hasFilters,
      queryParams,
      setSearch,
      setPG,
      setQuadro,
      setEsp,
      setActive,
      setPage,
      setPerPage,
      clearFilters,
   } = useUsersFilters();

   // Filtros avancados sao os que o disclosure esconde no celular; o recorte
   // ativo/inativo entra na conta porque, fechado o painel, o contador do botao
   // e a unica pista de que a lista nao esta no padrao. Conta o que a tela
   // MOSTRA (escolhas otimistas), nao a URL comitada: o "Limpar" zera o
   // contador na hora, nao so depois do commit.
   const filtrosAvancados =
      filterPG.length +
      (filterQuadro ? 1 : 0) +
      (filterEsp ? 1 : 0) +
      (filterActive ? 0 : 1);
   const [filtersOpen, setFiltersOpen] = useState(filtrosAvancados > 0);
   const compacto = useAbaixoDe("lg");

   const [showCreateModal, setShowCreateModal] = useState(false);
   const [showCartDrawer, setShowCartDrawer] = useState(false);
   const [showExportModal, setShowExportModal] = useState(false);

   // Carrinho de exportacao: guarda o objeto inteiro, entao a selecao
   // sobrevive a paginacao e a troca de filtro sem nenhuma busca extra na
   // hora de gerar a planilha.
   const cart = useExportCart<UserPublic>((user) => user.id);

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
   const totalUsers = data?.total ?? 0;
   // Pagina e tamanho das LINHAS em tela (os da resposta): so o "Mostrando"
   // os usa, para o intervalo bater com as linhas apagadas que seguem na tela
   // ate a navegacao comitar e a resposta nova chegar. O paginador segue a
   // URL (`currentPage`): com a pagina dos dados a pastilha voltava a pagina
   // antiga ate os dados chegarem.
   const paginaExibida = data?.page ?? currentPage;
   const porPaginaExibido = data?.per_page ?? perPage;

   // Quanto da seleção está fora da página visível — é o que o usuário não
   // consegue ver e por isso precisa ser dito.
   const selectedOffPage =
      cart.count - usuarios.filter((user) => cart.has(user.id)).length;

   // keepPreviousData: na 1ª carga mostra skeleton; no refetch esmaece o
   // conteúdo anterior sem overlay (regra de refetch suave).
   const softLoading = isFetching && !isLoading;

   return (
      // `lg:pb-24` reservado SEMPRE no desktop, e nao so com o carrinho
      // cheio: condicional, marcar o primeiro militar empurraria a pagina
      // inteira para cima. Ate `lg` nao ha barra de carrinho, nem folga.
      <div className="flex flex-col space-y-2 lg:pb-24">
         {/* Masthead */}
         <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <span
               aria-hidden
               className="bg-primary-600 absolute top-0 left-0 h-full w-1"
            />
            <div className="relative flex items-center justify-between gap-4">
               <div className="flex min-w-0 items-center gap-4">
                  <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                     <HiUsers className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                     {/* primary-600, não 500: o 500 reprova contraste AA sobre
                         branco (axe serious) — vale também para o canônico */}
                     <p className="text-primary-600 font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                        Cadastro
                     </p>
                     <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                        Usuários
                     </h1>
                  </div>
               </div>

               <PermBased resource="users" requiredPerm="create">
                  <Button
                     color="primary"
                     size="sm"
                     onClick={() => setShowCreateModal(true)}
                     className="text-xs font-semibold whitespace-nowrap"
                  >
                     <HiUserAdd className="h-4 w-4 sm:mr-2" />
                     <span className="sr-only sm:not-sr-only">
                        Novo Usuário
                     </span>
                  </Button>
               </PermBased>
            </div>
         </header>

         <div className="overflow-hidden rounded border border-slate-200 bg-white shadow">
            {/* Barra de busca e filtros. `lg` (não `md`): no tablet a linha
                única esmagava a busca a ~77px — largura de meio placeholder.
                O `border-b` é o que separa a barra do cabeçalho da tabela, como
                em /ops/trip. */}
            <div className="flex flex-col border-b border-slate-200 p-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-3">
               <div className="flex flex-1 gap-3 lg:min-w-60">
                  <div className="flex-1">
                     <TextInput
                        icon={HiSearch}
                        type="search"
                        aria-label="Buscar usuário"
                        placeholder="Buscar por nome de guerra ou nome completo..."
                        value={filterName}
                        onChange={(e) => setSearch(e.target.value)}
                        sizing="sm"
                        // O `sm` do Flowbite só reduz a fonte a partir de 640px.
                        theme={CAMPO_COMPACTO}
                     />
                  </div>
                  {/* `h-auto`: estica até a altura da busca, ao lado. */}
                  <Button
                     color="light"
                     className="h-auto shrink-0 text-xs lg:hidden"
                     onClick={() => setFiltersOpen((open) => !open)}
                     aria-expanded={filtersOpen}
                     aria-controls="users-filters"
                  >
                     <HiFilter className="mr-1 h-4 w-4" />
                     Filtros
                     {filtrosAvancados > 0 && (
                        <Badge color="primary" className="ml-1.5">
                           {filtrosAvancados}
                        </Badge>
                     )}
                  </Button>
               </div>

               {/* A altura anima por `grid-template-rows` (0fr → 1fr): com
                   `max-height` a duração vira função de um palpite de altura. */}
               <div
                  className={clsx(
                     "grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none lg:contents",
                     filtersOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  )}
               >
                  <div className="overflow-hidden lg:contents">
                     {/* `inert` só abaixo de `lg`: no desktop `filtersOpen` é
                         falso e mesmo assim os filtros estão visíveis. */}
                     <div
                        id="users-filters"
                        inert={compacto && !filtersOpen}
                        className="flex flex-col gap-3 pt-3 lg:contents"
                     >
                        <MultiSelect
                           options={PG_OPTIONS}
                           selected={filterPG}
                           onChange={setPG}
                           placeholder="Todos P/G"
                           sizing="sm"
                           className="w-full lg:w-40"
                        />
                        <SearchableSelect
                           options={quadroOptions}
                           value={filterQuadro}
                           onChange={setQuadro}
                           placeholder="Todos Quadros"
                           clearable
                           sizing="sm"
                           className="w-full lg:w-40"
                        />
                        <SearchableSelect
                           options={especialidadeOptions}
                           value={filterEsp}
                           onChange={setEsp}
                           placeholder="Todas Especialidades"
                           clearable
                           sizing="sm"
                           className="w-full lg:w-40"
                        />
                        <SegmentedControl
                           options={STATUS_OPTIONS}
                           value={String(filterActive) as "true" | "false"}
                           onChange={(value) => setActive(value === "true")}
                           ariaLabel="Situação do usuário"
                           sizing="sm"
                           className="w-full self-start lg:w-auto"
                        />
                     </div>
                  </div>
               </div>
            </div>

            {/* Conteúdo */}
            {isLoading ? (
               <UsersListSkeleton rows={perPage <= 25 ? 25 : 50} />
            ) : isError && !data ? (
               // Falha sem lista em tela: "Nenhum usuário cadastrado" seria
               // mentira depois de um erro de rede
               <div
                  role="alert"
                  className="flex h-64 flex-col items-center justify-center gap-3 px-4 text-center"
               >
                  <HiExclamationCircle
                     className="h-10 w-10 text-red-600"
                     aria-hidden
                  />
                  <div>
                     <h2 className="text-base font-semibold text-gray-900">
                        Não foi possível carregar os usuários
                     </h2>
                     <p className="text-xs text-gray-500">
                        Verifique a conexão e tente novamente.
                     </p>
                  </div>
                  <Button
                     color="light"
                     size="sm"
                     className="text-xs"
                     onClick={() => refetch()}
                     disabled={isFetching}
                  >
                     Tentar novamente
                  </Button>
               </div>
            ) : usuarios.length === 0 && isPlaceholderData ? (
               // Lista vazia que é a da consulta ANTERIOR (keepPreviousData):
               // depois do "Limpar" ela ainda é a do filtro antigo, e nem
               // "Nenhum encontrado" nem "Nenhum cadastrado" valem até a
               // resposta nova chegar.
               <UsersListSkeleton rows={perPage <= 25 ? 25 : 50} />
            ) : usuarios.length === 0 ? (
               <div className="flex h-64 flex-col items-center justify-center">
                  <div className="mb-4 rounded-full bg-gray-100 p-4">
                     <HiUsers className="h-10 w-10 text-gray-400" />
                  </div>
                  <h2 className="mb-2 text-base font-semibold text-gray-900">
                     {hasFilters
                        ? "Nenhum usuário encontrado"
                        : "Nenhum usuário cadastrado"}
                  </h2>
                  <p className="mb-4 max-w-md text-center text-xs text-gray-500">
                     {hasFilters
                        ? "Não encontramos resultados com os filtros aplicados. Tente ajustar os filtros."
                        : podeCriar
                          ? "Comece adicionando o primeiro usuário ao sistema."
                          : "Os usuários cadastrados aparecem aqui."}
                  </p>
                  {hasFilters ? (
                     <Button
                        color="light"
                        size="sm"
                        className="text-xs"
                        onClick={clearFilters}
                     >
                        Limpar filtros
                     </Button>
                  ) : (
                     <PermBased resource="users" requiredPerm="create">
                        <Button
                           color="primary"
                           size="sm"
                           className="text-xs"
                           onClick={() => setShowCreateModal(true)}
                        >
                           <HiUserAdd className="mr-2 h-4 w-4" />
                           Adicionar Primeiro Usuário
                        </Button>
                     </PermBased>
                  )}
               </div>
            ) : (
               <div
                  className={clsx(
                     "transition-opacity duration-200",
                     softLoading ? "opacity-50" : "opacity-100"
                  )}
               >
                  {/* Refetch (ex.: troca de página) que falhou com dado em
                      tela: mantém a lista e avisa */}
                  {isError && (
                     <p
                        role="status"
                        className="mx-2 mt-2 flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
                     >
                        <span className="min-w-0 flex-1 truncate">
                           Não foi possível atualizar a lista
                        </span>
                        <button
                           type="button"
                           onClick={() => refetch()}
                           disabled={isFetching}
                           className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 disabled:opacity-50"
                        >
                           Tentar novamente
                        </button>
                     </p>
                  )}

                  {/* Parte da seleção pode estar fora da página visível — e o
                      que o usuário não vê precisa ser dito, senão o contador
                      da barra parece errado. */}
                  {selectedOffPage > 0 && (
                     <p
                        role="status"
                        className="hidden px-4 py-2 text-xs text-slate-500 lg:block"
                     >
                        {selectedOffPage}{" "}
                        {selectedOffPage === 1
                           ? "selecionado em outra página"
                           : "selecionados em outras páginas"}
                     </p>
                  )}

                  {/* Tabela Desktop */}
                  <UserTable usuarios={usuarios} cart={cart} />

                  {/* Cards até lg: no tablet a tabela estourava 237px e
                      escondia a coluna de ação atrás de scroll sem indício. */}
                  <div className="space-y-2 p-2 lg:hidden">
                     {usuarios.map((user) => (
                        <UserCard key={user.id} user={user} />
                     ))}
                  </div>

                  {/* Footer com Paginação */}
                  <nav
                     className={clsx(
                        "flex flex-col items-start justify-between space-y-3 p-4 lg:flex-row lg:items-center lg:space-y-0",
                        softLoading && "pointer-events-none"
                     )}
                     aria-label="Navegação da tabela"
                  >
                     {/* Faixa de contagem + tamanho da pagina: so no
                         desktop. No celular ela era o dobro da altura do
                         paginador para dizer o que o proprio paginador ja diz
                         ("Pagina 2 de 3"), e empurrava a navegacao para fora
                         da tela. */}
                     <div className="hidden items-center gap-4 lg:flex">
                        <span className="text-xs font-normal text-gray-500">
                           Mostrando{" "}
                           <span className="font-semibold text-gray-900">
                              {(paginaExibida - 1) * porPaginaExibido + 1}-
                              {Math.min(
                                 paginaExibida * porPaginaExibido,
                                 totalUsers
                              )}
                           </span>{" "}
                           de{" "}
                           <span className="font-semibold text-gray-900">
                              {totalUsers}
                           </span>
                        </span>
                        <div className="flex items-center gap-2">
                           <Label
                              htmlFor="perPage"
                              className="text-xs text-gray-500"
                           >
                              Por página:
                           </Label>
                           <SelectDaUrl
                              id="perPage"
                              sizing="sm"
                              value={perPage}
                              onChange={(value) => setPerPage(Number(value))}
                              className="w-20"
                           >
                              {PER_PAGE_OPTIONS.map((option) => (
                                 <option key={option} value={option}>
                                    {option}
                                 </option>
                              ))}
                           </SelectDaUrl>
                        </div>
                     </div>
                     {totalPages > 1 && (
                        <Pagination
                           currentPage={currentPage}
                           totalPages={totalPages}
                           onPageChange={setPage}
                        />
                     )}
                  </nav>
               </div>
            )}
         </div>

         <UserCreateModal show={showCreateModal} setShow={setShowCreateModal} />

         <ExportCartBar
            cart={cart}
            getId={(user) => user.id}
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
            getId={(user) => user.id}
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
