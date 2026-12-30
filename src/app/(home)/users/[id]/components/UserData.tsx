import type { UserFull } from "services/routes/users";
import { DataList, DetailSection } from "@/components/detalhe/DetailSection";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { formatCpf, formatPhone, formatSaram } from "@/constants/formats";
import { useUnidadeOptions } from "@/hooks/queries";
import { formatDateFull } from "utils/dateHandler";
import { PromoHistoryNotice } from "./PromoHistoryNotice";
import { USER_FIELD_LABELS } from "./userFieldLabels";

const link = (prefixo: "tel" | "mailto", valor?: string | null) =>
   valor && (
      <a
         href={`${prefixo}:${valor}`}
         // 24px de alvo; a margem devolve a altura de texto à linha.
         className="text-primary-700 -my-1 inline-flex min-h-6 items-center underline-offset-2 hover:underline"
      >
         {prefixo === "tel" ? formatPhone(valor) : valor}
      </a>
   );

/** Aba "Dados cadastrais". Sem `user`, os valores ficam em esqueleto. */
export function UserData({
   user,
   userId,
   onEdit,
}: {
   user?: UserFull;
   userId: number;
   /** Leva a preencher o campo pedido; ausente para quem não pode editar. */
   onEdit?: (campo: string) => void;
}) {
   const unidades = useUnidadeOptions();
   const { hasPerm } = usePermBased();
   const loading = !user;
   const pendentes = user?.campos_pendentes ?? [];
   // O CPF não se edita aqui: não serve de destino. A última promoção leva à
   // aba Promoções, para quem pode registrar, quando não falta mais nada.
   const primeiro =
      pendentes.find((campo) => campo !== "cpf" && campo !== "ult_promo") ??
      (hasPerm("users", "update")
         ? pendentes.find((campo) => campo === "ult_promo")
         : undefined);

   return (
      <>
         {loading && (
            <span role="status" className="sr-only">
               Carregando dados cadastrais…
            </span>
         )}
         {user && (
            <div className="space-y-2 px-3.5 pt-3.5 empty:hidden sm:px-4.5">
               {pendentes.length > 0 && (
                  <Alert tone="warning" className="items-center py-2">
                     <div className="flex items-center justify-between gap-3">
                        <p>
                           <span className="font-semibold">
                              Falta preencher:
                           </span>{" "}
                           {pendentes
                              .map((campo) => USER_FIELD_LABELS[campo] ?? campo)
                              .join(", ")}
                        </p>
                        {onEdit && primeiro && (
                           <Button
                              variant="outline"
                              size="xs"
                              onClick={() => onEdit(primeiro)}
                           >
                              Preencher
                           </Button>
                        )}
                     </div>
                  </Alert>
               )}
               <PromoHistoryNotice userId={userId} />
            </div>
         )}
         <DetailSection title="Dados pessoais">
            <DataList
               loading={loading}
               items={[
                  {
                     label: "Nome completo",
                     value: user?.nome_completo && (
                        <span className="capitalize">{user.nome_completo}</span>
                     ),
                     wide: true,
                  },
                  { label: "CPF", value: formatCpf(user?.cpf ?? "") },
                  {
                     label: "Nascimento",
                     value: user?.nasc && formatDateFull(user.nasc),
                  },
                  { label: "Telefone", value: link("tel", user?.telefone) },
                  {
                     label: "Email pessoal",
                     value: link("mailto", user?.email_pess),
                     wide: true,
                  },
               ]}
            />
         </DetailSection>
         <DetailSection title="Dados militares">
            <DataList
               loading={loading}
               items={[
                  {
                     label: "Posto/Graduação",
                     value: user && (
                        <span className="capitalize">
                           {user.posto?.mid ?? user.p_g}
                        </span>
                     ),
                  },
                  { label: "Quadro", value: user?.quadro?.toUpperCase() },
                  { label: "Especialidade", value: user?.esp?.toUpperCase() },
                  {
                     label: "Nome de guerra",
                     value: user && (
                        <span className="capitalize">{user.nome_guerra}</span>
                     ),
                  },
                  { label: "SARAM", value: formatSaram(user?.saram ?? "") },
                  { label: "ID FAB", value: user?.id_fab },
                  {
                     label: "Unidade",
                     value:
                        unidades.find((u) => u.value === user?.unidade)
                           ?.label ?? user?.unidade?.toUpperCase(),
                  },
                  { label: "Antiguidade no Quadro", value: user?.ant_rel },
                  {
                     label: "Data de praça",
                     value: user?.data_praca && formatDateFull(user.data_praca),
                  },
                  {
                     label: "Última promoção",
                     value: user?.ult_promo && formatDateFull(user.ult_promo),
                  },
                  {
                     label: "Email Zimbra",
                     value: link("mailto", user?.email_fab),
                     wide: true,
                  },
               ]}
            />
         </DetailSection>
      </>
   );
}
