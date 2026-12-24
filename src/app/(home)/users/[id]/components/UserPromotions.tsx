/**
 * Histórico de promoções (progressão de carreira) do usuário.
 * Permite visualizar, adicionar e remover promoções.
 * A validação de hierarquia (progressão ascendente) é feita no backend.
 */

import { useState } from "react";
import { Button, Label, Select, Spinner, TextInput } from "flowbite-react";
import clsx from "clsx";
import { HiPlus, HiTrash, HiArrowUp } from "react-icons/hi";
import { postoGradRecords } from "@/constants/militar/postos";
import {
   useUserPromos,
   useCreateUserPromo,
   useDeleteUserPromo,
} from "@/hooks/queries";
import { PermBased, usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { formatDateFull } from "utils/dateHandler";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { PostoAvatar } from "@/components/posto/PostoAvatar";
import { UserPromotionsSkeleton } from "./UserPromotionsSkeleton";

// postos ordenados por antiguidade (menor ant = graduação superior)
const pgOptions = [...postoGradRecords]
   .sort((a, b) => a.ant - b.ant)
   .map((pg) => ({ value: pg.short, label: pg.mid }));

// Campos e botão dividem a linha: uma altura só para os três.
const ALTURA_CONTROLE = "h-[38px] sm:h-[32px]";

function AddPromoForm({ userId }: { userId: number }) {
   const [pg, setPg] = useState("");
   const [data, setData] = useState("");
   const createPromo = useCreateUserPromo();
   const { push } = useToast();

   async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
      e.preventDefault();
      if (!pg || !data) {
         push({ message: "Preencha graduação e data", type: "error" });
         return;
      }

      try {
         const result = await createPromo.mutateAsync({
            id: userId,
            data: { p_g: pg, data_promo: data },
         });
         if (result.ok) {
            push({ message: "Promoção registrada", type: "success" });
            setPg("");
            setData("");
         } else {
            push({
               message: result.message || "Erro ao registrar promoção",
               type: "error",
            });
         }
      } catch (err: any) {
         push({ message: err?.message || "Erro ao registrar", type: "error" });
      }
   }

   return (
      <form
         onSubmit={handleSubmit}
         className="flex items-end gap-2 rounded border border-slate-200 bg-gray-50 p-2 sm:gap-3 sm:p-3.5"
      >
         <div className="min-w-0 flex-1 sm:w-[180px] sm:flex-none">
            <Label
               htmlFor="promo-pg"
               className="mb-1 block text-xs font-medium tracking-wide text-gray-500 uppercase"
            >
               Graduação
            </Label>
            <Select
               id="promo-pg"
               sizing="sm"
               theme={{
                  field: {
                     select: {
                        base: ALTURA_CONTROLE,
                        sizes: { sm: "p-2 text-xs" },
                     },
                  },
               }}
               value={pg}
               onChange={(e) => setPg(e.target.value)}
            >
               <option value="" disabled>
                  Selecione...
               </option>
               {pgOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                     {opt.label}
                  </option>
               ))}
            </Select>
         </div>
         <div className="min-w-0 flex-1 sm:w-[180px] sm:flex-none">
            <Label
               htmlFor="promo-data"
               className="mb-1 block text-xs font-medium tracking-wide text-gray-500 uppercase"
            >
               Data<span className="sr-only sm:not-sr-only"> da Promoção</span>
            </Label>
            <TextInput
               id="promo-data"
               type="date"
               sizing="sm"
               theme={{
                  field: {
                     input: {
                        base: ALTURA_CONTROLE,
                        sizes: { sm: "p-2 text-xs" },
                     },
                  },
               }}
               value={data}
               onChange={(e) => setData(e.target.value)}
            />
         </div>
         <Button
            type="submit"
            color="primary"
            size="xs"
            disabled={createPromo.isPending}
            aria-busy={createPromo.isPending}
            className={clsx("shrink-0", ALTURA_CONTROLE)}
         >
            {createPromo.isPending ? (
               <>
                  <Spinner size="sm" color="white" className="sm:mr-1.5" />
                  <span className="sr-only sm:not-sr-only">Adicionando…</span>
               </>
            ) : (
               <>
                  <HiPlus className="h-4 w-4 sm:mr-1.5" />
                  <span className="sr-only sm:not-sr-only">Adicionar</span>
               </>
            )}
         </Button>
      </form>
   );
}

function PromoRow({
   userId,
   promoId,
   pgShort,
   dataPromo,
}: {
   userId: number;
   promoId: number;
   pgShort: string;
   dataPromo: string;
}) {
   const [confirmando, setConfirmando] = useState(false);
   const deletePromo = useDeleteUserPromo();
   const { push } = useToast();

   const posto = postoGradRecords.find((p) => p.short === pgShort);
   const label = posto ? posto.mid : pgShort;

   async function handleDelete() {
      try {
         const result = await deletePromo.mutateAsync({ id: userId, promoId });
         if (result.ok) {
            push({ message: "Promoção removida", type: "success" });
         } else {
            push({
               message: result.message || "Erro ao remover",
               type: "error",
            });
         }
      } catch (err: any) {
         push({ message: err?.message || "Erro ao remover", type: "error" });
      } finally {
         setConfirmando(false);
      }
   }

   return (
      <div className="group flex items-center gap-3 px-4 py-3">
         <PostoAvatar posto={pgShort} decorativo className="size-8" />
         <div className="min-w-0 flex-1">
            <p className="text-xs leading-tight font-semibold text-gray-900 capitalize">
               {label}
            </p>
            <p className="text-xs text-gray-500">{formatDateFull(dataPromo)}</p>
         </div>
         <PermBased resource="users" requiredPerm="update">
            <button
               type="button"
               onClick={() => setConfirmando(true)}
               className="shrink-0 rounded p-1.5 text-gray-500 opacity-0 transition-all group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus-visible:opacity-100 pointer-coarse:opacity-100"
               aria-label="Remover promoção"
            >
               <HiTrash className="h-4 w-4" />
            </button>
            <ConfirmModal
               show={confirmando}
               title="Remover promoção"
               description={
                  <>
                     A promoção a{" "}
                     <strong className="capitalize">{label}</strong>, de{" "}
                     {formatDateFull(dataPromo)}, será removida do histórico.
                  </>
               }
               confirmButtonText="Remover"
               isLoading={deletePromo.isPending}
               onClose={() => setConfirmando(false)}
               onConfirm={handleDelete}
            />
         </PermBased>
      </div>
   );
}

export function UserPromotions({ userId }: { userId: number }) {
   const {
      data: promosData,
      isLoading,
      error,
      isFetching,
      refetch,
   } = useUserPromos(userId);
   const promos = promosData ?? [];
   const { hasPerm } = usePermBased();
   const canManage = hasPerm("users", "update");

   if (isLoading) {
      return <UserPromotionsSkeleton comFormulario={canManage} />;
   }

   // Erro sem dado: "Nenhuma promoção registrada" seria mentira. Com o
   // histórico já em cache o erro não derruba a aba (cai na lista abaixo).
   if (error && !promosData) {
      return (
         <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 py-14"
         >
            <p className="text-sm font-medium text-red-600">
               {error instanceof Error
                  ? error.message
                  : "Erro ao carregar promoções"}
            </p>
            <Button
               color="light"
               size="xs"
               onClick={() => refetch()}
               disabled={isFetching}
            >
               Tentar novamente
            </Button>
         </div>
      );
   }

   return (
      <div className="space-y-4">
         {canManage && <AddPromoForm userId={userId} />}

         <div className="rounded border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-2.5">
               <h2 className="flex items-center gap-2 text-xs font-bold text-gray-900">
                  <HiArrowUp className="text-primary-600 h-4 w-4" />
                  Progressão de Carreira
               </h2>
            </div>
            {promos.length === 0 ? (
               <p className="px-4 py-7 text-center text-xs text-gray-500">
                  Nenhuma promoção registrada para este militar.
               </p>
            ) : (
               <div className="divide-y divide-slate-100">
                  {promos.map((promo) => (
                     <PromoRow
                        key={promo.id}
                        userId={userId}
                        promoId={promo.id}
                        pgShort={promo.p_g}
                        dataPromo={promo.data_promo}
                     />
                  ))}
               </div>
            )}
         </div>
      </div>
   );
}
