import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FaArrowRightToBracket } from "react-icons/fa6";
import { useAuth } from "@/app/context/auth";
import { UserSearch } from "@/app/(home)/users/components/searchUser";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ErrorState } from "@/components/ui/ErrorState";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/Skeleton";
import { useSetUserRoles, useUserAccess } from "@/hooks/queries/useRoles";
import type { Role } from "services/routes/security/roles";
import type { Tenant } from "services/routes/tenants";
import { isAdminRole, roleLabel } from "../helpers/access";
import { orgLabel, tenantLabel } from "../helpers/tenantLabel";
import type { AccessRow } from "../helpers/types";
import { useDevLogin } from "../hooks/useDevLogin";

const schema = z.object({
   role_ids: z
      .array(z.number())
      .min(1, "Marque ao menos um perfil. Para tirar todos, remova o acesso."),
});

const focar = (el: HTMLElement | null) => el?.focus();

/** Acesso de um militar numa organização: o da linha ou, sem ela, um novo. */
export function AcessoModal({
   row,
   perfis,
   tenants,
   onClose,
}: {
   row: AccessRow | null;
   perfis: Role[];
   tenants: Tenant[];
   onClose: () => void;
}) {
   const { userId, activeOrg } = useAuth();
   const gravacao = useSetUserRoles();
   const devLogin = useDevLogin();
   const busca = useRef<HTMLInputElement>(null);
   const [militar, setMilitar] = useState(
      row && { id: row.user.id, pg: row.user.p_g, nome: row.user.nome_guerra }
   );
   const [orgId, setOrgId] = useState(row ? row.organizacaoId : activeOrg);
   const acesso = useUserAccess(militar?.id, orgId, row?.roles);
   const atuais = acesso.data ?? [];
   const idsAtuais = atuais.map((r) => r.id).sort((a, b) => a - b);
   const form = useForm({
      resolver: zodResolver(schema),
      // Outra leitura (troca, ou conflito) recomeça do que está gravado. Leitura
      // igual à anterior não recomeça: por isso as trocas chamam `reset`.
      values: { role_ids: idsAtuais },
   });

   // Sem perfil na organização, o administrador do Sistema pode se dar acesso.
   const proprio =
      militar?.id === userId && (row !== null || atuais.length > 0);
   const gravar = async (role_ids: number[]) => {
      try {
         return await gravacao.mutateAsync({
            userId: militar!.id,
            organizacao_id: orgId,
            role_ids,
            role_ids_atuais: idsAtuais,
         });
      } catch (erro) {
         // A recusa pode ser porque o acesso mudou: a janela segue aberta, com o
         // que está gravado.
         await acesso.refetch();
         throw erro;
      }
   };
   const nome = militar && (
      <>
         <span className="uppercase">{militar.pg}</span>{" "}
         <span className="capitalize">{militar.nome}</span>
      </>
   );
   // Perfil que o militar tem e o catálogo não traz continua à vista: salvar
   // nunca apaga o que a tela não mostrou.
   const opcoes = [
      ...perfis,
      ...atuais.filter((a) => !perfis.some((p) => p.id === a.id)),
   ];

   return (
      <JanelaCadastro
         titulo={row ? nome : "Adicionar acesso"}
         form={form}
         novo={!row}
         rotulos={{ role_ids: "Perfis" }}
         salvar={({ role_ids }) => gravar(role_ids)}
         salvo={
            orgId === activeOrg
               ? "Acesso atualizado"
               : `Acesso gravado em ${orgLabel(orgId, tenants)}. Ele não aparece nesta lista, que mostra ${
                    activeOrg === null
                       ? "só os vínculos de Sistema"
                       : "só a organização atual"
                 }.`
         }
         exclusao={
            atuais.length > 0 && !proprio
               ? {
                    titulo: "Remover todo o acesso?",
                    descricao: (
                       <>
                          <strong>{nome}</strong> perderá, em{" "}
                          <strong>{orgLabel(orgId, tenants)}</strong>:{" "}
                          {atuais.map((r) => roleLabel(r.name)).join(", ")}.
                       </>
                    ),
                    botao: "Remover acesso",
                    excluir: () => gravar([]),
                    excluido: "Acesso removido",
                 }
               : undefined
         }
         onClose={onClose}
      >
         {row ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
               <p>
                  Organização: <strong>{orgLabel(orgId, tenants)}</strong>
               </p>
               {/* O endpoint só responde fora de produção. */}
               {process.env.NODE_ENV !== "production" && (
                  <Button
                     variant="outline"
                     size="sm"
                     onClick={() => devLogin.requestLogin(row.user.id)}
                  >
                     <FaArrowRightToBracket />
                     Entrar como (dev)
                  </Button>
               )}
            </div>
         ) : !militar ? (
            <UserSearch
               inputRef={busca}
               onSelect={(u) =>
                  setMilitar({
                     id: u.id,
                     pg: u.posto.short,
                     nome: u.nome_guerra,
                  })
               }
            />
         ) : (
            <>
               <div className="flex items-center justify-between gap-2 text-xs">
                  <strong className="min-w-0 truncate text-slate-800">
                     {nome}
                  </strong>
                  <Button
                     ref={focar}
                     variant="outline"
                     size="sm"
                     onClick={() => {
                        form.reset({ role_ids: [] });
                        flushSync(() => setMilitar(null));
                        busca.current?.focus();
                     }}
                  >
                     Trocar militar
                  </Button>
               </div>
               <Field id="acesso-org" label="Organização">
                  <NativeSelect
                     value={orgId ?? ""}
                     // Administrador de unidade só opera a própria.
                     disabled={activeOrg !== null}
                     onChange={(e) => {
                        form.reset({ role_ids: [] });
                        setOrgId(e.target.value || null);
                     }}
                  >
                     {activeOrg === null && (
                        <option value="">Sistema (global)</option>
                     )}
                     {tenants
                        .filter((t) =>
                           activeOrg === null
                              ? t.active
                              : t.organizacao_id === activeOrg
                        )
                        .map((t) => (
                           <option
                              key={t.organizacao_id}
                              value={t.organizacao_id}
                           >
                              {tenantLabel(t)}
                           </option>
                        ))}
                  </NativeSelect>
               </Field>
            </>
         )}

         {proprio && (
            <p className="text-xs text-slate-600">
               Você não pode alterar o próprio perfil.
            </p>
         )}

         {!militar ? null : acesso.isError && !acesso.data ? (
            <ErrorState
               embedded
               compact
               title="Não foi possível carregar os perfis atuais"
               onRetry={acesso.refetch}
               retrying={acesso.isFetching}
            />
         ) : (
            <Controller
               control={form.control}
               name="role_ids"
               render={({ field, fieldState: { error } }) => (
                  <fieldset
                     aria-describedby={error && "acesso-erro"}
                     className="text-xs"
                  >
                     <legend className="mb-1 font-semibold text-slate-800">
                        Perfis
                     </legend>
                     {orgId === null && (
                        <p className="pb-1 text-slate-600">
                           No contexto Sistema, só Administrador.
                        </p>
                     )}
                     {!acesso.data && (
                        <span role="status" className="sr-only">
                           Carregando perfis atuais…
                        </span>
                     )}
                     <div className="divide-y divide-slate-100">
                        {opcoes.map((perfil) => {
                           const marcado = field.value.includes(perfil.id);
                           return (
                              <label
                                 key={perfil.id}
                                 className="flex cursor-pointer items-center gap-2.5 py-1.5"
                              >
                                 {acesso.data ? (
                                    <Checkbox
                                       checked={marcado}
                                       disabled={
                                          proprio ||
                                          // Desmarcar o que está fora da regra
                                          // é permitido.
                                          (orgId === null &&
                                             !isAdminRole(perfil) &&
                                             !marcado)
                                       }
                                       onCheckedChange={(sim) =>
                                          field.onChange(
                                             [
                                                ...field.value.filter(
                                                   (id) => id !== perfil.id
                                                ),
                                                ...(sim ? [perfil.id] : []),
                                             ].sort((a, b) => a - b)
                                          )
                                       }
                                       aria-label={roleLabel(perfil.name)}
                                       title={perfil.description}
                                    />
                                 ) : (
                                    <Skeleton className="size-[20px] shrink-0" />
                                 )}
                                 <span className="min-w-0">
                                    <span className="block truncate font-medium text-slate-800">
                                       {roleLabel(perfil.name)}
                                    </span>
                                    <span
                                       className="block truncate text-slate-600"
                                       title={perfil.description}
                                    >
                                       {perfil.description}
                                    </span>
                                 </span>
                              </label>
                           );
                        })}
                     </div>
                     {error && (
                        <p
                           id="acesso-erro"
                           role="alert"
                           className="pt-1 text-red-600"
                        >
                           {error.message}
                        </p>
                     )}
                  </fieldset>
               )}
            />
         )}

         <ConfirmModal
            show={devLogin.showModal}
            title="Entrar como este usuário?"
            description="Você será redirecionado e terá as mesmas permissões dele."
            isLoading={devLogin.isLoggingIn}
            onClose={() => devLogin.setShowModal(false)}
            onConfirm={devLogin.confirmLogin}
            icon={FaArrowRightToBracket}
            tone="default"
            confirmButtonText="Entrar"
         />
      </JanelaCadastro>
   );
}
