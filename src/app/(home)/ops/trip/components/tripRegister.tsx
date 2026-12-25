"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { GoPlus } from "react-icons/go";
import { HiUserAdd } from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import { UserSearch } from "@/app/(home)/users/components/searchUser";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useCreateTrip, useTripUserIds } from "@/hooks/queries";
import type { UserPublic } from "services/routes/users";
import type { TripRegisterFormFields } from "../types/trip.types";
import {
   isValidTrigramaKey,
   trigramaValidationRules,
} from "../utils/validateTrigrama";
import { FuncFields } from "./FuncFields";

/**
 * Botão "Adicionar" e a janela dele, em dois passos: buscar o militar e
 * preencher a função. Trocar de militar não perde o que já foi preenchido.
 */
export function TripRegister({
   onOpenChange,
}: {
   onOpenChange?: (open: boolean) => void;
}) {
   const [open, setOpen] = useState(false);
   const [user, setUser] = useState<UserPublic | null>(null);
   const buscaRef = useRef<HTMLInputElement>(null);
   const { push } = useToast();
   const { mutate, isPending } = useCreateTrip();
   // Todos os que já são tripulantes, ativos e inativos.
   const { data: tripUserIds = [] } = useTripUserIds();
   const {
      register,
      handleSubmit,
      reset,
      watch,
      formState: { errors },
   } = useForm<TripRegisterFormFields>({
      defaultValues: { active: true, trig: "", proj: "", data_op: "" },
   });

   // Ao voltar do segundo passo; na abertura, quem foca é a janela.
   useEffect(() => {
      if (!user) buscaRef.current?.focus();
   }, [user]);

   function mudarAberto(aberto: boolean) {
      setOpen(aberto);
      onOpenChange?.(aberto);
      setUser(null);
      reset();
   }

   function salvar(data: TripRegisterFormFields) {
      if (!user) return;
      const erro = (message = "Erro ao adicionar tripulante.") =>
         push({ type: "error", message });

      mutate(
         {
            user_id: user.id,
            active: data.active,
            trig: data.trig,
            func: data.func,
            oper: data.oper,
            proj: data.proj,
            data_op: data.data_op?.trim() || null,
         },
         {
            onSuccess: (result) => {
               if (!result.ok) return erro(result.message || undefined);
               push({
                  type: "success",
                  message: "Tripulante adicionado com sucesso!",
               });
               mudarAberto(false);
            },
            onError: () =>
               erro("Erro ao adicionar tripulante. Tente novamente."),
         }
      );
   }

   return (
      <>
         <HeaderAction
            icon={GoPlus}
            label="Adicionar"
            onClick={() => mudarAberto(true)}
         />

         <Dialog
            open={open}
            onOpenChange={mudarAberto}
            dismissible={!isPending}
         >
            <DialogContent initialFocus={buscaRef}>
               <DialogHeader>
                  <DialogTitle>Cadastrar Tripulante</DialogTitle>
               </DialogHeader>
               {!user ? (
                  <DialogBody>
                     <UserSearch
                        inputRef={buscaRef}
                        userIdsIgnr={tripUserIds}
                        onSelect={setUser}
                     />
                  </DialogBody>
               ) : (
                  <form
                     onSubmit={handleSubmit(salvar)}
                     className="flex min-h-0 flex-1 flex-col"
                  >
                     <DialogBody className="space-y-4">
                        <div className="border-border bg-muted/50 flex items-center gap-3 rounded border p-3">
                           <PostoInsignia
                              posto={user.posto.short}
                              className="w-9"
                              decorativo
                           />
                           <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold uppercase">
                                 {user.posto.short} {user.nome_guerra}
                              </p>
                              <p
                                 className="text-muted-foreground truncate text-xs capitalize"
                                 title={user.nome_completo ?? undefined}
                              >
                                 {user.nome_completo}
                              </p>
                           </div>
                           <Button
                              variant="outline"
                              size="xs"
                              disabled={isPending}
                              onClick={() => setUser(null)}
                           >
                              Trocar militar
                           </Button>
                        </div>

                        <div className="flex flex-col gap-2">
                           <Label htmlFor="trig" className="font-semibold">
                              Trigrama <span className="text-red-500">*</span>
                           </Label>
                           <Input
                              id="trig"
                              {...register("trig", {
                                 ...trigramaValidationRules,
                                 setValueAs: (t) => t.toUpperCase(),
                              })}
                              autoFocus
                              autoComplete="off"
                              placeholder="Ex: ABC"
                              maxLength={3}
                              className="uppercase placeholder:normal-case"
                              aria-invalid={!!errors.trig}
                              onKeyDown={(e) => {
                                 if (!isValidTrigramaKey(e.key))
                                    e.preventDefault();
                              }}
                           />
                           {errors.trig && (
                              <p className="text-xs text-red-600">
                                 {errors.trig.message}
                              </p>
                           )}
                        </div>

                        <FuncFields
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
                           onClick={() => mudarAberto(false)}
                        >
                           Cancelar
                        </Button>
                        <Button
                           size="sm"
                           type="submit"
                           disabled={isPending}
                           aria-busy={isPending}
                        >
                           {isPending ? <Spinner /> : <HiUserAdd />}
                           {isPending ? "Salvando…" : "Cadastrar"}
                        </Button>
                     </DialogFooter>
                  </form>
               )}
            </DialogContent>
         </Dialog>
      </>
   );
}
