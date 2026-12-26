/**
 * Aviso (não-bloqueante) sobre o histórico de promoções:
 * - sem registros: incentiva o cadastro do histórico de carreira;
 * - com registros divergentes: alerta que p_g/ult_promo não conferem.
 */

import type { UserFull } from "services/routes/users";
import { formatDateFull } from "utils/dateHandler";
import { Alert } from "@/components/ui/alert";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { postoGradRecords } from "@/constants/militar/postos";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useUserPromos } from "@/hooks/queries";

export function PromoHistoryNotice({
   user,
   userId,
}: {
   user: UserFull;
   userId: number;
}) {
   const {
      data: promosData,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useUserPromos(userId);

   const { hasPerm } = usePermBased();

   // Sem skeleton de propósito: o aviso é condicional (na maioria dos
   // cadastros nem aparece), e reservar espaço deixaria um vão em branco.
   if (isLoading) return null;

   // Falha sem histórico: dizer "Nenhuma promoção registrada" seria mentira.
   if (!promosData) {
      if (!isError) return null;
      return (
         <StaleNotice
            message="Não foi possível verificar o histórico de promoções"
            onRetry={() => refetch()}
            retrying={isFetching}
         />
      );
   }

   const promos = promosData;

   if (promos.length === 0) {
      return (
         <Alert tone="info">
            <span className="font-semibold">Nenhuma promoção registrada.</span>
            {hasPerm("users", "update") &&
               " Registre-as na aba Promoções para manter a antiguidade e os cálculos do sistema consistentes."}
         </Alert>
      );
   }

   const latest = promos[0]; // já ordenado por data_promo desc
   const pgMismatch = user.p_g !== latest.p_g;
   const dateMismatch =
      (user.ult_promo || null) !== (latest.data_promo || null);

   if (!pgMismatch && !dateMismatch) return null;

   const posto =
      postoGradRecords.find((p) => p.short === latest.p_g)?.mid || latest.p_g;

   return (
      <Alert tone="warning">
         <p className="font-semibold">
            Cadastro divergente do histórico de promoções
         </p>
         <ul className="mt-1 list-inside list-disc space-y-0.5">
            {pgMismatch && (
               <li>
                  Posto/Graduação atual difere da última promoção registrada (
                  {posto.toUpperCase()}).
               </li>
            )}
            {dateMismatch && (
               <li>
                  Última Promoção não confere com a data do histórico (
                  {formatDateFull(latest.data_promo)}).
               </li>
            )}
         </ul>
      </Alert>
   );
}
