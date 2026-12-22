import { useState } from "react";
import type { Role } from "services/routes/security/roles";
import type { Tenant } from "services/routes/tenants";
import { useToast } from "@/app/context/toast";
import { useAuth } from "@/app/context/auth";
import { useSetUserRoles, useUserAccess } from "@/hooks/queries/useRoles";
import { sameIds } from "../helpers/access";
import { orgLabel } from "../helpers/tenantLabel";
import type { AccessRow, AccessUser } from "../helpers/types";

interface UseAccessFormArgs {
   /** Linha em edição; `null` é o fluxo de adicionar */
   row: AccessRow | null;
   roles: Role[];
   tenants: Tenant[];
   onSaved: () => void;
}

/** Estado do modal de acesso: base lida, marcações, gravação e conflito. */
export function useAccessForm({
   row,
   roles,
   tenants,
   onSaved,
}: UseAccessFormArgs) {
   const { push } = useToast();
   const { userId: currentUserId, activeOrg } = useAuth();
   const mutation = useSetUserRoles();
   const isAdd = row === null;

   const [user, setUser] = useState<AccessUser | null>(
      row && {
         id: row.user.id,
         label: `${row.user.p_g} ${row.user.nome_guerra}`,
      }
   );
   const [orgId, setOrgId] = useState<string | null>(
      row ? row.organizacaoId : activeOrg
   );
   // Base: o que a tela mostra como atual. Fixada ao abrir ou ao ler, para um
   // refetch de fundo não trocar o `role_ids_atuais` por baixo das marcações.
   const [base, setBase] = useState<Role[] | null>(row ? row.roles : null);
   const [draftIds, setDraftIds] = useState<number[]>(
      row ? row.roles.map((r) => r.id) : []
   );
   const [conflict, setConflict] = useState(false);
   const [error, setError] = useState("");

   const access = useUserAccess(user?.id ?? null, orgId, isAdd);

   function rebase(current: Role[] | null) {
      setBase(current);
      setDraftIds(current?.map((r) => r.id) ?? []);
      setConflict(false);
      setError("");
   }

   if (isAdd && base === null && access.data && !access.isFetching) {
      rebase(access.data);
   }

   function pickUser(next: AccessUser) {
      if (next.id === user?.id) return;
      setUser(next);
      rebase(null);
   }

   function pickOrg(next: string | null) {
      setOrgId(next);
      rebase(null);
   }

   function toggle(roleId: number) {
      setDraftIds((ids) =>
         ids.includes(roleId)
            ? ids.filter((id) => id !== roleId)
            : [...ids, roleId]
      );
      if (!conflict) setError("");
   }

   // Perfil que o militar tem e o catálogo não traz continua visível: salvar
   // nunca apaga o que a tela não mostrou.
   const options = [
      ...roles,
      ...(base ?? []).filter((b) => !roles.some((r) => r.id === b.id)),
   ];
   const baseIds = base?.map((r) => r.id) ?? [];
   const dirty = base !== null && !sameIds(baseIds, draftIds);
   const locked =
      user !== null &&
      user.id === currentUserId &&
      (!isAdd || baseIds.length > 0);

   async function save() {
      if (!user || !base) return;
      setError("");
      try {
         const result = await mutation.mutateAsync({
            userId: user.id,
            organizacao_id: orgId,
            role_ids: draftIds,
            role_ids_atuais: baseIds,
         });
         if (result.ok) {
            // A lista só mostra a org ativa: o toast diz onde foi gravado
            push({
               type: "success",
               message:
                  orgId === activeOrg
                     ? (result.message ?? "Acesso atualizado")
                     : `Acesso gravado em ${orgLabel(orgId, tenants)}. Ele não aparece nesta lista, que mostra ${
                          activeOrg === null
                             ? "só os vínculos de Sistema"
                             : "só a organização atual"
                       }.`,
            });
            onSaved();
         } else if (result.status === 409) {
            setConflict(true);
            setError("Os perfis deste militar mudaram.");
         } else {
            setError(result.message || "Erro ao salvar o acesso");
         }
      } catch {
         setError("Erro ao salvar o acesso. Tente novamente.");
      }
   }

   /** Descarta as marcações e adota o que está gravado. */
   async function reload() {
      const result = await access.refetch();
      if (result.isError || !result.data) {
         setError("Não foi possível recarregar os perfis.");
         return;
      }
      rebase(result.data);
   }

   return {
      isAdd,
      user,
      orgId,
      base,
      draftIds,
      options,
      locked,
      conflict,
      error,
      canSave: dirty && !locked && !conflict,
      isLoadingBase: isAdd && user !== null && base === null,
      baseError: isAdd && base === null && access.isError,
      isReading: access.isFetching,
      isSaving: mutation.isPending,
      pickUser,
      pickOrg,
      toggle,
      save,
      reload,
      retry: () => access.refetch(),
   };
}
