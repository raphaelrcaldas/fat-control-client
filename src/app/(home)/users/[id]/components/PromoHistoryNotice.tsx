import type { UserFull } from "services/routes/users";
import { formatDateFull } from "utils/dateHandler";
import { Alert } from "@/components/ui/alert";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { getPostoByShort } from "@/constants/militar/postos";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useUserPromos } from "@/hooks/queries";

const nomeDoPosto = (p_g: string) =>
   (getPostoByShort(p_g)?.mid ?? p_g).toUpperCase();

/** Alerta no topo da página, em qualquer aba: posto atual diferente do da
 *  última promoção registrada. */
export function PostoDivergenteNotice({
   user,
   userId,
}: {
   user: UserFull;
   userId: number;
}) {
   const { data: promos } = useUserPromos(userId);
   const latest = promos?.[0]; // já ordenado por data_promo desc
   if (!latest || user.p_g === latest.p_g) return null;

   return (
      <div className="px-3.5 py-3.5 sm:px-4.5">
         <Alert tone="warning">
            <p className="font-semibold">
               Posto atual diverge da última promoção
            </p>
            <p className="mt-1">
               Cadastro: {nomeDoPosto(user.p_g)}. Última promoção registrada:{" "}
               {nomeDoPosto(latest.p_g)}, em {formatDateFull(latest.data_promo)}
               .
            </p>
         </Alert>
      </div>
   );
}

/** Aviso da aba "Dados cadastrais": sem registros, incentiva o cadastro do
 *  histórico de carreira. */
export function PromoHistoryNotice({ userId }: { userId: number }) {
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

   if (promosData.length === 0) {
      return (
         <Alert tone="info">
            <span className="font-semibold">Nenhuma promoção registrada.</span>
            {hasPerm("users", "update") &&
               " Registre-as na aba Promoções para manter a antiguidade e os cálculos do sistema consistentes."}
         </Alert>
      );
   }

   return null;
}
