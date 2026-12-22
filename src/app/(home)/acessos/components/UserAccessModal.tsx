"use client";

import { useState } from "react";
import { Button } from "flowbite-react";
import { FaUserPen, FaUserPlus } from "react-icons/fa6";
import type { RoleDetail } from "services/routes/security/roles";
import type { Tenant } from "services/routes/tenants";
import type { UserPublic } from "services/routes/users";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SearchUser } from "src/app/(home)/users/components/searchUser";
import { useAccessForm } from "../hooks/useAccessForm";
import { orgLabel } from "../helpers/tenantLabel";
import type { AccessRow } from "../helpers/types";
import { AccessTargetFields } from "./AccessTargetFields";
import { RemoveAccessDescription } from "./RemoveAccessDescription";
import { RoleChecklist, RoleChecklistSkeleton } from "./RoleChecklist";
import { RoleModalShell } from "./RoleModalShell";

export function UserAccessModal({
   row,
   roles,
   tenants,
   onClose,
}: {
   /** Linha em edição; `null` abre o fluxo de adicionar */
   row: AccessRow | null;
   roles: RoleDetail[];
   tenants: Tenant[];
   onClose: () => void;
}) {
   const form = useAccessForm({ row, roles, tenants, onSaved: onClose });
   const [searching, setSearching] = useState(false);
   const [confirmRemove, setConfirmRemove] = useState(false);
   const { orgId, base, user } = form;

   return (
      <>
         <RoleModalShell
            // Com outro modal por cima, o Escape e o clique fora são dele
            onClose={() => {
               if (!searching && !confirmRemove) onClose();
            }}
            icon={form.isAdd ? FaUserPlus : FaUserPen}
            title={
               user ? (
                  <span className="uppercase">{user.label}</span>
               ) : (
                  "Adicionar acesso"
               )
            }
            error={form.error}
            errorAction={
               form.conflict && (
                  <Button
                     size="xs"
                     color="light"
                     className="mt-2"
                     onClick={form.reload}
                     disabled={form.isReading}
                  >
                     Recarregar
                  </Button>
               )
            }
            isSaving={form.isSaving}
            confirmDisabled={!form.canSave}
            onConfirm={() =>
               form.draftIds.length === 0 ? setConfirmRemove(true) : form.save()
            }
         >
            {form.isAdd ? (
               <AccessTargetFields
                  user={user}
                  orgId={orgId}
                  tenants={tenants}
                  disabled={form.isSaving}
                  onSearch={() => setSearching(true)}
                  onPickOrg={form.pickOrg}
               />
            ) : (
               <p className="truncate text-sm text-slate-600">
                  Organização: <strong>{orgLabel(orgId, tenants)}</strong>
               </p>
            )}

            {form.locked && (
               <p className="text-sm text-slate-600">
                  Você não pode alterar o próprio perfil.
               </p>
            )}

            {form.baseError ? (
               <div role="alert" className="space-y-2">
                  <p className="text-sm text-red-700">
                     Não foi possível carregar os perfis atuais.
                  </p>
                  <Button
                     size="xs"
                     color="light"
                     onClick={form.retry}
                     disabled={form.isReading}
                  >
                     Tentar novamente
                  </Button>
               </div>
            ) : form.isLoadingBase ? (
               <RoleChecklistSkeleton
                  rows={roles.length}
                  isSystemScope={orgId === null}
               />
            ) : (
               base && (
                  <RoleChecklist
                     options={form.options}
                     checkedIds={form.draftIds}
                     isSystemScope={orgId === null}
                     disabled={form.locked || form.isSaving}
                     onToggle={form.toggle}
                  />
               )
            )}

            {form.isAdd && (
               <SearchUser
                  show={searching}
                  setShow={setSearching}
                  setUser={(u: UserPublic) =>
                     form.pickUser({
                        id: u.id,
                        label: `${u.posto.short} ${u.nome_guerra}`,
                     })
                  }
               />
            )}
         </RoleModalShell>

         <ConfirmModal
            show={confirmRemove}
            title="Remover todo o acesso?"
            description={
               <RemoveAccessDescription
                  userName={user?.label ?? ""}
                  orgName={orgLabel(orgId, tenants)}
                  roles={base ?? []}
               />
            }
            onClose={() => setConfirmRemove(false)}
            onConfirm={() => {
               setConfirmRemove(false);
               form.save();
            }}
            confirmButtonText="Sim, remover"
         />
      </>
   );
}
