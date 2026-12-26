"use client";

import { useMemo } from "react";
import { FaUserShield } from "react-icons/fa6";
import { HiSearch } from "react-icons/hi";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { juntarConsultas } from "@/hooks/juntarConsultas";
import { useRoles, useUsersRoles } from "@/hooks/queries/useRoles";
import { useTenants } from "@/hooks/queries/useTenants";
import { normalizeOrgTheme } from "@/lib/orgTheme";
import { AcessoModal } from "./components/AcessoModal";
import { RoleBadge } from "./components/RoleBadge";
import { ScopeBadge } from "./components/ScopeBadge";
import { groupAccess, roleLabel } from "./helpers/access";
import type { AccessRow } from "./helpers/types";
import { useUserRoleFilter } from "./hooks/useUserRoleFilter";

function Usuario({ user }: { user: AccessRow["user"] }) {
   return (
      <span className="flex items-center gap-2 text-xs">
         <span
            className="truncate font-medium text-slate-800"
            title={user.nome_completo ?? undefined}
         >
            <span className="uppercase">{user.p_g}</span>{" "}
            <span className="capitalize">{user.nome_guerra}</span>
         </span>
         {!user.active && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
               Inativo
            </span>
         )}
      </span>
   );
}

function Perfis({ roles }: { roles: AccessRow["roles"] }) {
   return (
      <span className="flex flex-wrap gap-1">
         {roles.map((role) => (
            <RoleBadge key={role.id} roleName={role.name} />
         ))}
      </span>
   );
}

/** Perfis de cada militar na organização ativa. */
export default function AcessosPage() {
   const vinculos = useUsersRoles();
   const perfis = useRoles();
   const tenants = useTenants();

   const rows = useMemo(
      () => groupAccess(vinculos.data ?? []),
      [vinculos.data]
   );
   const filtro = useUserRoleFilter(rows);

   return (
      <ListaCadastro
         tone="brand"
         icon={FaUserShield}
         title="Acessos"
         nome="os acessos"
         termo={["usuário", "usuários"]}
         consulta={juntarConsultas(
            [vinculos, perfis, tenants],
            () => filtro.filteredRows
         )}
         filtros={
            <div className="flex gap-2">
               <div className="min-w-0 flex-1 md:max-w-80">
                  <Input
                     icon={HiSearch}
                     type="search"
                     aria-label="Buscar por nome, posto ou perfil"
                     placeholder="Buscar nome, posto ou perfil"
                     value={filtro.filterName}
                     onChange={(e) => filtro.setFilterName(e.target.value)}
                  />
               </div>
               <div className="w-32 md:w-60">
                  <NativeSelect
                     aria-label="Perfil"
                     value={filtro.roleFilter ?? ""}
                     onChange={(e) =>
                        filtro.setRoleFilter(Number(e.target.value) || null)
                     }
                  >
                     <option value="">Todos os perfis</option>
                     {filtro.roleOptions.map(({ id, name, count }) => (
                        <option key={id} value={id}>
                           {roleLabel(name)} ({count})
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>
         }
         chave={(row) => row.key}
         rotulo={({ user }) => `${user.p_g} ${user.nome_guerra}`}
         colunas={[
            {
               label: "Usuário",
               esqueleto: "w-32",
               celula: ({ user }) => <Usuario user={user} />,
            },
            {
               label: "Perfil",
               className: "w-1/2 whitespace-normal",
               esqueleto: "w-40",
               celula: ({ roles }) => <Perfis roles={roles} />,
            },
            {
               label: "Escopo",
               esqueleto: "w-16",
               celula: ({ organizacaoId }) => {
                  const tenant = tenants.data?.find(
                     (t) => t.organizacao_id === organizacaoId
                  );
                  return (
                     <ScopeBadge
                        sigla={tenant?.organizacao.sigla ?? organizacaoId}
                        tema={
                           tenant ? normalizeOrgTheme(tenant.tema) : undefined
                        }
                     />
                  );
               },
            },
         ]}
         linha={({ user, roles }) => (
            <span className="min-w-0 flex-1 space-y-1">
               <Usuario user={user} />
               <Perfis roles={roles} />
            </span>
         )}
         linhasNoCelular={2}
         novo="Adicionar"
         vazio={
            filtro.filterName || filtro.roleFilter
               ? {
                    title: "Nenhum usuário encontrado",
                    description: "Nenhum resultado para o filtro atual.",
                    action: (
                       <Button
                          variant="outline"
                          size="sm"
                          onClick={filtro.clearFilters}
                       >
                          Limpar filtro
                       </Button>
                    ),
                 }
               : {
                    title: "Nenhum usuário com acesso",
                    description: "Adicione o primeiro acesso.",
                 }
         }
         janela={(row, onClose) => (
            <AcessoModal
               row={row}
               perfis={perfis.data!}
               tenants={tenants.data!}
               onClose={onClose}
            />
         )}
      />
   );
}
