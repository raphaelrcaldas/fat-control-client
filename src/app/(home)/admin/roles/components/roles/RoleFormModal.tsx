"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState } from "react";
import {
   Alert,
   Button,
   Label,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Select,
   Spinner,
   TextInput,
} from "flowbite-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { useToast } from "@/app/context/toast";
import { getRoleTheme } from "@/constants/admin/roles";
import { useSaveRole } from "@/hooks/queries/useRoles";
import type {
   PermissionDetail,
   RoleDetail,
} from "services/routes/security/roles";
import { humanizeValidationErrors } from "utils/apiErrors";
import { isAdminRole, sameIds } from "../../../../acessos/helpers/access";
import { PermissionPicker } from "./PermissionPicker";
import { roleFormSchema, type RoleFormData } from "./roleFormSchema";

const FIELD_LABELS = {
   fields: {
      name: "Nome",
      description: "Descrição",
      permission_ids: "Permissões",
   },
};

const permissionIds = (role: RoleDetail) =>
   [...new Set(role.permissions.map((p) => p.id))].sort((a, b) => a - b);

interface RoleFormModalProps {
   /** Perfil em edição; `null` cria um novo */
   role: RoleDetail | null;
   roles: RoleDetail[];
   permissions: PermissionDetail[];
   onClose: () => void;
}

export function RoleFormModal({
   role,
   roles,
   permissions,
   onClose,
}: RoleFormModalProps) {
   // Retrato da abertura: um refetch não muda a base da comparação
   const [initial] = useState<RoleFormData>(() => ({
      name: role?.name ?? "",
      description: role?.description ?? "",
      permission_ids: role ? permissionIds(role) : [],
   }));
   const [apiError, setApiError] = useState("");
   const { push } = useToast();
   const saveRole = useSaveRole();
   const isSaving = saveRole.isPending;

   const {
      register,
      handleSubmit,
      setValue,
      control,
      formState: { errors },
   } = useForm<RoleFormData>({
      resolver: zodResolver(roleFormSchema),
      defaultValues: initial,
   });
   const values = useWatch({ control }) as RoleFormData;
   const changed =
      values.name.trim() !== initial.name.trim() ||
      values.description.trim() !== initial.description.trim() ||
      !sameIds(values.permission_ids, initial.permission_ids);
   const count = values.permission_ids.length;

   const setPermissions = (ids: number[]) => setValue("permission_ids", ids);

   const copyFrom = (roleId: number) => {
      const source = roles.find((r) => r.id === roleId);
      if (source) setPermissions(permissionIds(source));
   };

   const save = async (payload: RoleFormData) => {
      setApiError("");
      try {
         const result = await saveRole.mutateAsync({
            roleId: role?.id ?? null,
            permissionIdsAtuais: initial.permission_ids,
            payload,
         });
         if (!result.ok) {
            setApiError(
               [
                  result.message || "Erro ao salvar o perfil",
                  ...humanizeValidationErrors(
                     result.errors ?? {},
                     FIELD_LABELS
                  ),
               ].join(" · ")
            );
            return;
         }
         push({
            type: "success",
            message:
               result.message || (role ? "Perfil atualizado" : "Perfil criado"),
         });
         onClose();
      } catch (error) {
         console.error("saveRole failed", error);
         setApiError("Ocorreu um erro inesperado");
      }
   };

   return (
      <Modal
         show
         size="md"
         dismissible={!isSaving}
         onClose={() => {
            if (!isSaving) onClose();
         }}
      >
         <ModalHeader className="border-b border-slate-200">
            <span className="block text-base sm:text-lg">
               {role ? "Editar perfil" : "Novo perfil"}
            </span>
         </ModalHeader>
         {/* `min-h-0` e flex: o corpo rola e o rodapé fica à vista */}
         <form
            noValidate
            onSubmit={handleSubmit(save)}
            className="flex min-h-0 flex-col"
         >
            <ModalBody>
               <div className="space-y-3">
                  {role && (
                     <p className="text-xs text-slate-600">
                        A mudança vale para todos que têm este perfil.
                     </p>
                  )}

                  <div className="space-y-1">
                     <Label className="text-xs" htmlFor="perfil-nome">
                        Nome
                     </Label>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="perfil-nome"
                        autoComplete="off"
                        disabled={isSaving}
                        {...register("name")}
                        color={errors.name ? "failure" : undefined}
                        aria-invalid={!!errors.name}
                        aria-describedby={
                           errors.name ? "perfil-nome-erro" : undefined
                        }
                     />
                     {errors.name && (
                        <p
                           id="perfil-nome-erro"
                           role="alert"
                           className="text-xs text-red-600"
                        >
                           {errors.name.message}
                        </p>
                     )}
                  </div>

                  <div className="space-y-1">
                     <Label className="text-xs" htmlFor="perfil-descricao">
                        Descrição
                     </Label>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="perfil-descricao"
                        autoComplete="off"
                        disabled={isSaving}
                        {...register("description")}
                     />
                  </div>

                  {!role && (
                     <div className="space-y-1">
                        <Label className="text-xs" htmlFor="perfil-copiar">
                           Copiar permissões de
                        </Label>
                        <Select
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           id="perfil-copiar"
                           defaultValue=""
                           disabled={isSaving}
                           onChange={(e) => copyFrom(Number(e.target.value))}
                        >
                           <option value="">Selecione um perfil</option>
                           {roles
                              .filter((r) => !isAdminRole(r))
                              .map((r) => (
                                 <option key={r.id} value={r.id}>
                                    {getRoleTheme(r.name).label}
                                 </option>
                              ))}
                        </Select>
                     </div>
                  )}

                  <PermissionPicker
                     permissions={permissions}
                     selectedIds={values.permission_ids}
                     disabled={isSaving}
                     onChange={setPermissions}
                  />
               </div>
            </ModalBody>

            {apiError && (
               <div className="px-6 py-2">
                  <Alert color="failure" className="text-xs">
                     {apiError}
                  </Alert>
               </div>
            )}

            <ModalFooter className="flex-wrap justify-between gap-2 border-t border-slate-200">
               <p role="status" className="text-xs text-slate-600">
                  {count}{" "}
                  {count === 1 ? "permissão marcada" : "permissões marcadas"}
               </p>
               <div className="ml-auto flex gap-2">
                  <Button
                     className="text-xs"
                     size="sm"
                     color="light"
                     onClick={onClose}
                     disabled={isSaving}
                  >
                     Cancelar
                  </Button>
                  <Button
                     className="text-xs"
                     size="sm"
                     type="submit"
                     color="dark"
                     disabled={isSaving || !changed}
                     aria-busy={isSaving}
                  >
                     {isSaving ? (
                        <>
                           <Spinner color="white" size="sm" className="mr-2" />
                           Salvando…
                        </>
                     ) : (
                        "Salvar"
                     )}
                  </Button>
               </div>
            </ModalFooter>
         </form>
      </Modal>
   );
}
