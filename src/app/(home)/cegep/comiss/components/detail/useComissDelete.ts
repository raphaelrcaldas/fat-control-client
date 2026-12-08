"use client";

import { useState } from "react";
import { ComissWithMiss, DeletePreview } from "services/routes/cegep/comiss";
import { formatHoraLocal } from "utils/dateHandler";
import { useDeleteComiss } from "@/hooks/queries";
import { useToast } from "@/app/context/toast";

/**
 * Máquina de estados da exclusão de um comissionamento, em duas fases:
 * 1ª submissão (sem `confirm`) pode retornar um preview das missões afetadas;
 * a 2ª submissão (`confirm: true`) efetiva a exclusão. O modal chama `submit()` (o hook decide a fase)
 * ou `recheck()` (refaz a prévia no modo só-prévia, que nunca exclui).
 */
export function useComissDelete(comiss: ComissWithMiss, onDeleted: () => void) {
   const { push } = useToast();
   const [isOpen, setIsOpen] = useState(false);
   const [deletePreview, setDeletePreview] = useState<DeletePreview | null>(
      null
   );
   // Hora (HH:mm) da última revalidação que seguiu recusada; alimenta o aviso
   // "Verificado às ..." do modal. Vazio quando o estado muda.
   const [verifiedAt, setVerifiedAt] = useState<string | null>(null);

   const deleteMutation = useDeleteComiss();
   const isDeleting = deleteMutation.isPending;

   const open = () => setIsOpen(true);

   const cancel = () => {
      if (isDeleting) return;
      setIsOpen(false);
      setDeletePreview(null);
      setVerifiedAt(null);
   };

   const onError = (err: Error) => {
      push({
         title: "Erro",
         message: err?.message || "Erro ao excluir comissionamento",
         type: "error",
         // O 409 do E8 lista uma missão por linha.
         duration: 12000,
      });
   };

   // Só `submit` pode excluir: resposta sem `data` é exclusão.
   const submit = () => {
      if (!comiss?.id) return;
      // A prévia atual fica na tela até a resposta chegar.
      const confirm = !!deletePreview;

      deleteMutation.mutate(
         confirm ? { id: comiss.id, confirm: true } : { id: comiss.id },
         {
            onSuccess: (result) => {
               // 1ª fase: backend devolveu preview das missões afetadas.
               if (!confirm && result.data) {
                  setDeletePreview(result.data);
                  return;
               }

               push({
                  message:
                     result.message || "Comissionamento excluido com sucesso",
                  type: "success",
               });
               setIsOpen(false);
               setDeletePreview(null);
               setVerifiedAt(null);
               onDeleted();
            },
            onError,
         }
      );
   };

   // Revalida com a prévia em tela (exclusão recusada: o usuário reabriu o
   // comissionamento fechado e quer verificar de novo). Modo só-prévia: nunca
   // exclui, então nunca fecha o modal nem chama `onDeleted`.
   const recheck = () => {
      if (!comiss?.id) return;
      setVerifiedAt(null);

      deleteMutation.mutate(
         { id: comiss.id, preview: true },
         {
            onSuccess: (result) => {
               const data = result.data;
               if (data && data.missoes_count > 0) {
                  setDeletePreview(data);
                  setVerifiedAt(formatHoraLocal(new Date()));
                  return;
               }
               // Sem missões: volta ao estado inicial ("Sim, excluir").
               setDeletePreview(null);
            },
            onError,
         }
      );
   };

   return {
      isOpen,
      isDeleting,
      deletePreview,
      verifiedAt,
      open,
      cancel,
      submit,
      recheck,
   };
}
