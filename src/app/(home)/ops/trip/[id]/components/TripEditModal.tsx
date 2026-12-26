import { useForm } from "react-hook-form";
import type { TripDetail, UpdateTripData } from "services/routes/trips";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { usePatchTrip } from "@/hooks/queries/useTrips";
import { formatSaveError } from "utils/apiErrors";
import { TripFields } from "../../components/TripFields";
import type { TripFormFields } from "../../types/trip.types";
import { TRIP_FIELD_LABELS } from "./tripFieldLabels";

/** Edição do tripulante; envia só o que mudou. Parte do `trip` da montagem: use
 *  uma `key` nova a cada abertura. */
export function TripEditModal({
   show,
   onClose,
   trip,
   tripId,
}: {
   show: boolean;
   onClose: () => void;
   trip: TripDetail;
   tripId: number;
}) {
   const { push } = useToast();
   const { mutateAsync, isPending } = usePatchTrip();
   const {
      register,
      handleSubmit,
      watch,
      formState: { errors, isDirty, defaultValues },
   } = useForm<TripFormFields>({
      defaultValues: {
         trig: trip.trig.toUpperCase(),
         func: trip.func,
         oper: trip.oper,
         proj: trip.proj ?? "",
         data_op: trip.data_op ?? "",
      },
   });

   async function salvar(data: TripFormFields) {
      const mudou = Object.fromEntries(
         Object.entries(data)
            .filter(
               ([campo, valor]) =>
                  valor !== defaultValues?.[campo as keyof TripFormFields]
            )
            .map(([campo, valor]) => [campo, valor || null])
      ) as Partial<UpdateTripData>;
      // Nada mudou: fecha sem gravar.
      if (Object.keys(mudou).length === 0) return onClose();
      try {
         await mutateAsync({ id: tripId, data: mudou });
         push({ message: "Tripulante atualizado", type: "success" });
         onClose();
      } catch (err: unknown) {
         push({
            message: formatSaveError(err, "Erro ao atualizar", {
               fields: TRIP_FIELD_LABELS,
            }),
            type: "error",
         });
      }
   }

   return (
      <Dialog
         open={show}
         onOpenChange={onClose}
         dismissible={!isPending}
         closeOnOutsideClick={!isDirty}
      >
         <DialogContent initialFocus={() => document.getElementById("trig")}>
            <DialogHeader>
               <DialogTitle>Editar tripulante</DialogTitle>
            </DialogHeader>
            <form
               onSubmit={handleSubmit(salvar)}
               noValidate
               className="flex min-h-0 flex-1 flex-col"
            >
               <DialogBody>
                  <TripFields
                     register={register}
                     errors={errors}
                     currentOper={watch("oper")}
                  />
               </DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     disabled={isPending}
                     onClick={onClose}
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
                     {isPending ? "Salvando…" : "Salvar"}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}
