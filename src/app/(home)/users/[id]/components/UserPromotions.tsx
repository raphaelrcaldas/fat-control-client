/**
 * Progressão de carreira do militar, da promoção mais recente à mais antiga.
 * A ordem dos postos (sempre subindo) quem confere é o backend.
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { HiPlus, HiTrash } from "react-icons/hi";
import type { UserPromoCreate } from "services/routes/users";
import { useToast } from "@/app/context/toast";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { DetailSection } from "@/components/detalhe/DetailSection";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/ErrorState";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getPostoByShort, postoOptions } from "@/constants/militar/postos";
import {
   useCreateUserPromo,
   useDeleteUserPromo,
   useUserPromos,
} from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { formatDateFull, todayIso } from "utils/dateHandler";

const nomeDoPosto = (pg: string) => getPostoByShort(pg)?.mid ?? pg;

/** Tempo completo entre duas datas ISO: "6 anos e 2 meses". Vazio se a segunda
 *  vem antes da primeira. */
function tempoEntre(inicio: string, fim: string): string {
   const [a1, m1, d1] = inicio.split("-").map((n) => parseInt(n, 10));
   const [a2, m2, d2] = fim.split("-").map((n) => parseInt(n, 10));
   const total = (a2 - a1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
   if (total < 0) return "";
   if (total === 0) return "menos de 1 mês";
   const anos = Math.floor(total / 12);
   const meses = total % 12;
   return [
      anos && `${anos} ${anos === 1 ? "ano" : "anos"}`,
      meses && `${meses} ${meses === 1 ? "mês" : "meses"}`,
   ]
      .filter(Boolean)
      .join(" e ");
}

function NovaPromocaoModal({
   userId,
   show,
   onClose,
}: {
   userId: number;
   show: boolean;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { mutateAsync, isPending } = useCreateUserPromo();
   const {
      register,
      handleSubmit,
      reset,
      formState: { errors, isDirty },
   } = useForm<UserPromoCreate>({ defaultValues: { p_g: "", data_promo: "" } });

   function fechar() {
      onClose();
      reset();
   }

   async function salvar(data: UserPromoCreate) {
      try {
         const result = await mutateAsync({ id: userId, data });
         if (!result.ok) throw new Error(result.message);
         push({ message: "Promoção registrada", type: "success" });
         fechar();
      } catch (err: unknown) {
         push({
            message:
               (err instanceof Error && err.message) ||
               "Erro ao registrar promoção",
            type: "error",
         });
      }
   }

   return (
      <Dialog
         open={show}
         onOpenChange={fechar}
         dismissible={!isPending}
         closeOnOutsideClick={!isDirty}
      >
         <DialogContent>
            <DialogHeader>
               <DialogTitle>Registrar promoção</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(salvar)} noValidate>
               <DialogBody className="grid grid-cols-2 gap-3.5">
                  <Field
                     id="promo-pg"
                     label="Posto/Graduação"
                     required
                     error={errors.p_g}
                  >
                     <NativeSelect
                        {...register("p_g", { required: "Obrigatório" })}
                     >
                        <option value="">Selecione</option>
                        {postoOptions.map((opt) => (
                           <option key={opt.value} value={opt.value}>
                              {opt.label}
                           </option>
                        ))}
                     </NativeSelect>
                  </Field>
                  <Field
                     id="promo-data"
                     label="Data"
                     required
                     error={errors.data_promo}
                  >
                     <Input
                        type="date"
                        max={todayIso()}
                        {...register("data_promo", {
                           required: "Obrigatório",
                           validate: (data) =>
                              data <= todayIso() || "Não pode ser futura",
                        })}
                     />
                  </Field>
               </DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     disabled={isPending}
                     onClick={fechar}
                  >
                     Cancelar
                  </Button>
                  <Button
                     size="sm"
                     type="submit"
                     disabled={isPending}
                     aria-busy={isPending}
                  >
                     {isPending && <Spinner />}
                     {isPending ? "Salvando…" : "Registrar"}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}

export function UserPromotions({ userId }: { userId: number }) {
   const { data, isLoading, error, isFetching, refetch } =
      useUserPromos(userId);
   const promos = data ?? [];
   const { hasPerm } = usePermBased();
   const canManage = hasPerm("users", "update");
   const { push } = useToast();
   const excluir = useDeleteUserPromo();
   const [adicionando, setAdicionando] = useState(false);
   const [removendo, setRemovendo] = useState<(typeof promos)[number] | null>(
      null
   );

   async function remover() {
      if (!removendo) return;
      try {
         const result = await excluir.mutateAsync({
            id: userId,
            promoId: removendo.id,
         });
         if (!result.ok) throw new Error(result.message);
         push({ message: "Promoção removida", type: "success" });
      } catch (err: unknown) {
         push({
            message: (err instanceof Error && err.message) || "Erro ao remover",
            type: "error",
         });
      } finally {
         setRemovendo(null);
      }
   }

   // Erro sem dado: "Nenhuma promoção registrada" seria mentira. Com o
   // histórico já em cache o erro não derruba a aba (cai na lista abaixo).
   if (error && !data) {
      return (
         <ErrorState
            embedded
            title="Não foi possível carregar as promoções"
            error={error}
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   return (
      <DetailSection
         title="Progressão de carreira"
         actions={
            canManage && (
               <Button
                  variant="outline"
                  size="xs"
                  disabled={isLoading}
                  onClick={() => setAdicionando(true)}
               >
                  <HiPlus aria-hidden />
                  Promoção
               </Button>
            )
         }
      >
         {isLoading ? (
            <div role="status" className="space-y-4 pl-6">
               <span className="sr-only">Carregando promoções…</span>
               {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-8 w-36" />
               ))}
            </div>
         ) : promos.length === 0 ? (
            <p className="text-xs text-slate-500">
               Nenhuma promoção registrada para este militar.
            </p>
         ) : (
            <ol>
               {promos.map((promo, i) => {
                  const atual = i === 0;
                  const tempo = tempoEntre(
                     promo.data_promo,
                     atual ? todayIso() : promos[i - 1].data_promo
                  );
                  return (
                     <li
                        key={promo.id}
                        className="group relative flex items-start gap-3 pb-4 pl-6 text-xs last:pb-0"
                     >
                        <span
                           aria-hidden
                           className="absolute top-3 bottom-[-4px] left-[5px] w-px bg-slate-200 group-last:hidden"
                        />
                        <span
                           aria-hidden
                           className={cn(
                              "absolute top-1 left-0 size-[11px] rounded-full border-2",
                              atual
                                 ? "border-primary-600 bg-primary-600"
                                 : "border-slate-300 bg-white"
                           )}
                        />
                        {/* Caixa fixa: os nomes alinham mesmo com insígnia baixa ou posto
                            sem insígnia. */}
                        <span className="flex h-8 w-9 shrink-0 items-center">
                           <PostoInsignia
                              posto={promo.p_g}
                              decorativo
                              className="w-9"
                           />
                        </span>
                        <div className="min-w-0 flex-1">
                           <p className="font-semibold text-slate-900 capitalize">
                              {nomeDoPosto(promo.p_g)}
                           </p>
                           <p className="text-slate-500">
                              {formatDateFull(promo.data_promo)}
                           </p>
                        </div>
                        <span className="py-1 text-slate-500">
                           {atual && tempo ? `há ${tempo}` : tempo}
                        </span>
                        {canManage && (
                           <Button
                              variant="ghost"
                              className="size-6 p-0 hover:text-red-600"
                              aria-label={`Remover promoção a ${nomeDoPosto(promo.p_g)}`}
                              title="Remover promoção"
                              onClick={() => setRemovendo(promo)}
                           >
                              <HiTrash aria-hidden />
                           </Button>
                        )}
                     </li>
                  );
               })}
            </ol>
         )}

         <NovaPromocaoModal
            userId={userId}
            show={adicionando}
            onClose={() => setAdicionando(false)}
         />
         <ConfirmModal
            show={!!removendo}
            title="Remover promoção?"
            description={
               removendo && (
                  <>
                     A promoção a{" "}
                     <strong className="capitalize">
                        {nomeDoPosto(removendo.p_g)}
                     </strong>
                     , de {formatDateFull(removendo.data_promo)}, será removida
                     do histórico.
                  </>
               )
            }
            confirmButtonText="Remover"
            isLoading={excluir.isPending}
            onClose={() => setRemovendo(null)}
            onConfirm={remover}
         />
      </DetailSection>
   );
}
