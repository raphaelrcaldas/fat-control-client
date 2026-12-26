import { useUserLogs } from "@/hooks/queries/useUsers";
import { Historico } from "@/components/audit/Historico";
import {
   formatUserAuditFieldValue,
   USER_AUDIT_ACTION_LABELS,
   USER_ROLE_AUDIT_FIELD_LABELS,
} from "./userAuditFormat";
import { USER_FIELD_LABELS } from "./userFieldLabels";

/**
 * Rótulos da trilha: os campos do cadastro mais os que só aparecem nos
 * eventos de perfil. Os dois mapas não colidem — `role` e `organizacao` não
 * existem em `USER_FIELD_LABELS`.
 */
const AUDIT_FIELD_LABELS = {
   ...USER_FIELD_LABELS,
   ...USER_ROLE_AUDIT_FIELD_LABELS,
};

export function UserAudit({ userId }: { userId?: number }) {
   const { data, isError, isFetching, refetch } = useUserLogs(userId);

   return (
      <Historico
         logs={data}
         isError={isError}
         onRetry={refetch}
         isRetrying={isFetching}
         fieldLabels={AUDIT_FIELD_LABELS}
         formatFieldValue={formatUserAuditFieldValue}
         actionLabels={USER_AUDIT_ACTION_LABELS}
      />
   );
}
