import { useUserLogs } from "@/hooks/queries/useUsers";
import { HiClock } from "react-icons/hi";
import { Historico } from "@/components/audit/Historico";
import { StaleNotice } from "@/components/ui/StaleNotice";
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
   const {
      data: logsData,
      isLoading,
      error,
      isFetching,
      refetch,
   } = useUserLogs(userId);
   const rawLogs = logsData ?? [];

   if (!userId) return null;

   const aviso = !!error && !!logsData && (
      <StaleNotice
         message="Não foi possível atualizar o histórico"
         onRetry={() => refetch()}
         retrying={isFetching}
      />
   );

   // Enquanto carrega, `Historico` mostra o esqueleto da trilha na mesma
   // moldura do resultado; o estado vazio só vale depois da resposta (ou com
   // trilha vazia em cache e refetch falho, caso em que o aviso acompanha).
   if (!isLoading && (!error || !!logsData) && !rawLogs.length) {
      return (
         <div className="space-y-2">
            {aviso}
            <div className="flex flex-col items-center justify-center py-14">
               <div className="mb-4 rounded-full bg-gray-100 p-3.5">
                  <HiClock className="h-10 w-10 text-gray-400" />
               </div>
               <h2 className="mb-2 text-base font-semibold text-gray-900">
                  Nenhum histórico encontrado
               </h2>
               <p className="text-center text-sm text-gray-500">
                  Ainda não há registro de alterações para este usuário.
               </p>
            </div>
         </div>
      );
   }

   return (
      <div className="space-y-2">
         {aviso}
         <Historico
            logs={rawLogs}
            isLoading={isLoading}
            isError={!!error && !logsData}
            onRetry={() => refetch()}
            isRetrying={isFetching}
            fieldLabels={AUDIT_FIELD_LABELS}
            formatFieldValue={formatUserAuditFieldValue}
            actionLabels={USER_AUDIT_ACTION_LABELS}
            title="Histórico de Alterações"
            maxHeight="max-h-[600px]"
         />
      </div>
   );
}
