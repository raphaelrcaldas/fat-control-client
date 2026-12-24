import { memo } from "react";
import clsx from "clsx";
import {
   Badge,
   Button,
   Select,
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
   TextInput,
   Tooltip,
} from "flowbite-react";
import {
   FaArrowRightToBracket,
   FaMagnifyingGlass,
   FaRegTrashCan,
   FaUserPen,
   FaUserSlash,
   FaUsers,
} from "react-icons/fa6";
import { HiRefresh } from "react-icons/hi";
import type { Tenant } from "services/routes/tenants";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { normalizeOrgTheme } from "@/lib/orgTheme";
import { roleLabel, type RoleFilterOption } from "../helpers/access";
import type { AccessRow } from "../helpers/types";
import { ProfileChips } from "./ProfileChips";
import { ScopeBadge } from "./ScopeBadge";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

interface UsersTableProps {
   rows: AccessRow[];
   filterName: string;
   /** Perfil filtrado (id) e as opções presentes na lista, com contagem */
   roleFilter: number | null;
   roleOptions: RoleFilterOption[];
   currentUserId: number | null;
   isUpdating: boolean;
   /** Catálogo de perfis indisponível: o modal de edição abriria sem opções */
   editDisabled?: boolean;
   tenants: Tenant[];
   /** "Logar como" é utilitário de dev — só aparece fora de produção. */
   showDevLogin: boolean;
   onFilterChange: (value: string) => void;
   onRoleFilterChange: (value: number | null) => void;
   /** Limpa busca e perfil de uma vez */
   onClearFilters: () => void;
   onRefresh: () => void;
   onEdit: (row: AccessRow) => void;
   onDevLogin: (userId: number) => void;
   onRemove: (row: AccessRow) => void;
}

/** A seta do select é background a 12px da direita: o padding do tamanho sm
 *  apaga o `pr-10` da base (twMerge), então o padding direito volta aqui. */
export const SELECT_THEME = {
   field: { select: { sizes: { sm: "py-2 pl-2 pr-7 text-xs" } } },
};

export const UsersTable = memo(function UsersTable({
   rows,
   filterName,
   roleFilter,
   roleOptions,
   currentUserId,
   isUpdating,
   editDisabled = false,
   tenants,
   showDevLogin,
   onFilterChange,
   onRoleFilterChange,
   onClearFilters,
   onRefresh,
   onEdit,
   onDevLogin,
   onRemove,
}: UsersTableProps) {
   const mobile = useAbaixoDe("sm");
   const tenantById = new Map(tenants.map((t) => [t.organizacao_id, t]));
   const hasFilter = filterName.trim() !== "" || roleFilter !== null;

   return (
      <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
         {/* Toolbar: busca + perfil + atualizar. Uma linha só no mobile: a busca
             cede (flex-1 min-w-0), o select tem largura fixa e estreita (o
             texto da opção trunca no select nativo) e o botão não encolhe */}
         <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 p-3.5">
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               icon={FaMagnifyingGlass}
               className="min-w-0 flex-1"
               value={filterName}
               onChange={(e) => onFilterChange(e.target.value)}
               aria-label="Buscar por nome, posto ou perfil"
               placeholder={
                  mobile ? "Buscar…" : "Buscar por nome, posto ou perfil..."
               }
            />
            <Select
               sizing="sm"
               className="w-[112px] shrink-0 sm:w-[200px]"
               aria-label="Filtrar por perfil"
               theme={SELECT_THEME}
               value={roleFilter ?? ""}
               onChange={(e) =>
                  onRoleFilterChange(
                     e.target.value ? Number(e.target.value) : null
                  )
               }
            >
               <option value="">Todos</option>
               {roleOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                     {roleLabel(o.name)} ({o.count})
                  </option>
               ))}
            </Select>
            <Tooltip content="Atualizar lista">
               <Button
                  className="h-[34px] shrink-0 px-3 sm:px-4"
                  size="sm"
                  color="light"
                  onClick={onRefresh}
                  disabled={isUpdating}
                  aria-label="Atualizar lista"
               >
                  <HiRefresh className={isUpdating ? "animate-spin" : ""} />
               </Button>
            </Tooltip>
         </div>

         <div className="overflow-x-auto">
            <Table hoverable theme={{ root: { base: "text-xs" } }}>
               <TableHead>
                  <TableRow>
                     <TableHeadCell className="px-2 sm:px-5">
                        Usuário
                     </TableHeadCell>
                     <TableHeadCell className="px-2 sm:px-5">
                        Perfil
                     </TableHeadCell>
                     <TableHeadCell className="hidden px-5 sm:table-cell">
                        Escopo
                     </TableHeadCell>
                     <TableHeadCell className="px-2 text-center sm:px-6">
                        Ações
                     </TableHeadCell>
                  </TableRow>
               </TableHead>
               <TableBody className="divide-y divide-slate-200">
                  {rows.length === 0 ? (
                     <TableRow>
                        <TableCell colSpan={4} className="py-12 text-center">
                           <div className="flex flex-col items-center gap-2">
                              <FaUsers className="text-4xl text-gray-300" />
                              <p className="font-medium text-gray-600">
                                 {hasFilter
                                    ? "Nenhum usuário encontrado"
                                    : "Nenhum usuário com acesso"}
                              </p>
                              {hasFilter && (
                                 <Button
                                    size="xs"
                                    color="light"
                                    onClick={onClearFilters}
                                 >
                                    Limpar filtro
                                 </Button>
                              )}
                           </div>
                        </TableCell>
                     </TableRow>
                  ) : (
                     rows.map((row) => {
                        const userName = `${row.user.p_g} ${row.user.nome_guerra}`;
                        const isSelf = row.user.id === currentUserId;
                        const canEdit = !isUpdating && !editDisabled && !isSelf;
                        const tenant = row.organizacaoId
                           ? tenantById.get(row.organizacaoId)
                           : undefined;
                        return (
                           <TableRow
                              key={row.key}
                              className={clsx(
                                 "bg-white hover:bg-gray-50",
                                 canEdit && "cursor-pointer"
                              )}
                              // Atalho de ponteiro; o teclado usa o botão editar
                              onClick={(e) => {
                                 const alvo = e.target as HTMLElement;
                                 if (!canEdit || alvo.closest("button")) return;
                                 // O modal devolve o foco a quem o tinha
                                 e.currentTarget
                                    .querySelector<HTMLElement>("[data-editar]")
                                    ?.focus();
                                 onEdit(row);
                              }}
                           >
                              <TableCell className="px-2 font-medium sm:px-6">
                                 <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                                    <span
                                       className={clsx(
                                          "min-w-0 truncate text-gray-900 uppercase sm:max-w-none",
                                          // Inativo: o ícone e o gap saem do
                                          // orçamento do nome, para a coluna
                                          // não alargar
                                          row.user.active
                                             ? "max-w-[115px]"
                                             : "max-w-[95px]"
                                       )}
                                       title={userName.toUpperCase()}
                                    >
                                       {userName}
                                    </span>
                                    {!row.user.active && (
                                       <>
                                          {/* Mobile: só o ícone; o texto vai
                                              para o leitor de tela */}
                                          <span
                                             className="inline-flex shrink-0 sm:hidden"
                                             title="Usuário inativo"
                                          >
                                             <FaUserSlash
                                                aria-hidden
                                                className="size-3.5 text-amber-600"
                                             />
                                             <span className="sr-only">
                                                (inativo)
                                             </span>
                                          </span>
                                          <Badge
                                             color="warning"
                                             className="hidden shrink-0 sm:inline-flex"
                                          >
                                             Inativo
                                          </Badge>
                                       </>
                                    )}
                                 </div>
                              </TableCell>
                              <TableCell className="px-2 sm:px-5">
                                 <ProfileChips
                                    roles={row.roles}
                                    userName={userName}
                                 />
                              </TableCell>
                              <TableCell className="hidden px-5 sm:table-cell">
                                 <ScopeBadge
                                    sigla={
                                       row.organizacaoId
                                          ? (tenant?.organizacao.sigla ??
                                            row.organizacaoId)
                                          : null
                                    }
                                    tema={
                                       tenant
                                          ? normalizeOrgTheme(tenant.tema)
                                          : undefined
                                    }
                                 />
                              </TableCell>
                              <TableCell className="px-1.5 sm:px-5">
                                 <div className="flex justify-center gap-1 sm:gap-2">
                                    <Tooltip
                                       content={
                                          isSelf
                                             ? "Você não pode alterar o próprio perfil"
                                             : "Editar acesso"
                                       }
                                    >
                                       <Button
                                          size="xs"
                                          className="h-7 px-1.5 sm:px-2.5"
                                          color="light"
                                          data-editar
                                          onClick={() => onEdit(row)}
                                          disabled={!canEdit}
                                          aria-label={
                                             isSelf
                                                ? "Você não pode alterar o próprio perfil"
                                                : `Editar acesso de ${userName}`
                                          }
                                       >
                                          <FaUserPen className="size-3.5 text-gray-600" />
                                       </Button>
                                    </Tooltip>
                                    {showDevLogin && (
                                       <Tooltip content="Login como usuário (dev)">
                                          <Button
                                             size="xs"
                                             className="h-7 px-1.5 sm:px-2.5"
                                             color="light"
                                             onClick={() =>
                                                onDevLogin(row.user.id)
                                             }
                                             aria-label={`Login como ${userName} (dev)`}
                                          >
                                             <FaArrowRightToBracket className="size-3.5 text-blue-600" />
                                          </Button>
                                       </Tooltip>
                                    )}
                                    <Tooltip
                                       content={
                                          isSelf
                                             ? "Você não pode remover o próprio acesso"
                                             : "Remover acesso"
                                       }
                                    >
                                       <Button
                                          size="xs"
                                          className="h-7 px-1.5 sm:px-2.5"
                                          color="light"
                                          disabled={isSelf}
                                          onClick={() => onRemove(row)}
                                          aria-label={
                                             isSelf
                                                ? "Você não pode remover o próprio acesso"
                                                : `Remover acesso de ${userName}`
                                          }
                                       >
                                          <FaRegTrashCan className="size-3.5 text-red-600" />
                                       </Button>
                                    </Tooltip>
                                 </div>
                              </TableCell>
                           </TableRow>
                        );
                     })
                  )}
               </TableBody>
            </Table>
         </div>
      </div>
   );
});
