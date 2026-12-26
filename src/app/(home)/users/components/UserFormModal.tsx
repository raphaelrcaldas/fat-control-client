"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, type ReactNode } from "react";
import { Controller, useForm, type Resolver } from "react-hook-form";
import { HiMail, HiPhone, HiUserAdd } from "react-icons/hi";
import type { UserCreate, UserFull } from "services/routes/users";
import { postoGradRecords } from "services/routes/postos";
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
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Select } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { formatCpf, formatPhone, formatSaram } from "@/constants/formats";
import { especialidadeOptions } from "@/constants/militar/especialidades";
import { quadroOptions } from "@/constants/militar/quadros";
import { useCreateUser, useUpdateUser } from "@/hooks/queries";
import { todayIso } from "utils/dateHandler";
import {
   createUserFormSchema,
   defaultUserValues,
   type CreateUserFormData,
} from "../schemas/userFormSchema";
import { applyUserFieldErrors, formatUserSaveError } from "../userErrors";

type Campo = keyof CreateUserFormData;

/** Barra a tecla fora do padrão; atalhos, setas e Enter passam. */
const soAceita = (padrao: RegExp) => (e: React.KeyboardEvent) => {
   if (e.ctrlKey || e.metaKey || e.altKey || e.key.length > 1) return;
   if (!padrao.test(e.key)) e.preventDefault();
};
const soLetras = soAceita(/[a-zA-ZÀ-ÿ\s]/);
const soNumeros = soAceita(/\d/);

const SO_DIGITOS = ["saram", "cpf", "telefone"];

/** Campo em branco vira `null`, e os mascarados viajam só com os dígitos. */
const toPayload = (data: Partial<CreateUserFormData>) =>
   Object.fromEntries(
      Object.entries(data).map(([campo, valor]) => {
         if (typeof valor !== "string") return [campo, valor ?? null];
         const limpo = SO_DIGITOS.includes(campo)
            ? valor.replace(/\D/g, "")
            : valor.trim();
         return [campo, limpo || null];
      })
   ) as Partial<UserCreate>;

/** Cadastro existente no formato do formulário. */
function toForm(user: UserFull): CreateUserFormData {
   const form = Object.fromEntries(
      Object.entries(defaultUserValues).map(([campo, vazio]) => [
         campo,
         user[campo as Campo] ?? vazio,
      ])
   ) as CreateUserFormData;
   return {
      ...form,
      saram: formatSaram(form.saram),
      cpf: formatCpf(form.cpf),
      telefone: formatPhone(form.telefone),
      quadro: form.quadro.toUpperCase(),
      esp: form.esp.toUpperCase(),
   };
}

/** Na edição valida e devolve só o que mudou: um dado antigo fora da regra não
 *  impede corrigir outro. */
const resolverDaEdicao =
   (inicial: CreateUserFormData): Resolver<CreateUserFormData> =>
   (valores, contexto, opcoes) => {
      const mudou = Object.keys(inicial).filter(
         (campo) =>
            String(valores[campo as Campo] ?? "") !==
            String(inicial[campo as Campo] ?? "")
      );
      const schema = createUserFormSchema.pick(
         Object.fromEntries(mudou.map((campo) => [campo, true])) as any
      );
      return zodResolver(schema)(valores, contexto, opcoes as any) as any;
   };

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
   return (
      <section>
         <h3 className="border-border mb-3 border-b pb-2 text-sm font-semibold">
            {titulo}
         </h3>
         <div className="grid grid-cols-1 gap-x-3.5 gap-y-4 sm:grid-cols-2">
            {children}
         </div>
      </section>
   );
}

/** Cadastro e, com `user`, edição. A edição parte do `user` da montagem: use
 *  uma `key` nova a cada abertura. */
export function UserFormModal({
   show,
   onClose,
   user,
   foco,
}: {
   show: boolean;
   onClose: () => void;
   user?: UserFull & { id: number };
   /** Campo que abre com o foco. */
   foco?: string;
}) {
   const { push } = useToast();
   const criar = useCreateUser();
   const atualizar = useUpdateUser();
   const isPending = criar.isPending || atualizar.isPending;
   const [inicial] = useState(() => (user ? toForm(user) : defaultUserValues));
   const {
      register,
      handleSubmit,
      reset,
      control,
      setError,
      formState: { errors, isDirty },
   } = useForm<CreateUserFormData>({
      defaultValues: inicial,
      resolver: user
         ? resolverDaEdicao(inicial)
         : (zodResolver(createUserFormSchema) as any),
   });

   function fechar() {
      onClose();
      reset();
   }

   async function salvar(data: CreateUserFormData) {
      try {
         const payload = toPayload(data);
         if (user) {
            // Nada mudou: fecha sem gravar.
            if (Object.keys(payload).length === 0) return fechar();
            await atualizar.mutateAsync({ id: user.id, data: payload });
            push({ message: "Cadastro atualizado", type: "success" });
         } else {
            const result = await criar.mutateAsync(payload as UserCreate);
            push({
               message: result.message || "Usuário cadastrado com sucesso",
               type: "success",
            });
         }
         fechar();
      } catch (err: unknown) {
         // 422 do Pydantic volta como dict campo → mensagem: devolve cada erro
         // ao seu campo e resume no toast.
         applyUserFieldErrors(err, setError);
         push({
            message: formatUserSaveError(err, "Erro ao salvar usuário"),
            type: "error",
         });
      }
   }

   const campo = (id: Campo, label: string, required = false) => ({
      id,
      label,
      required,
      error: errors[id],
   });

   /** `register` que formata enquanto se digita, até `maximo` dígitos. */
   function mascarado(
      id: Campo,
      formatar: (digitos: string) => string,
      maximo: number
   ) {
      const { onChange, ...resto } = register(id);
      return {
         ...resto,
         onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
            const digitos = e.target.value.replace(/\D/g, "").slice(0, maximo);
            e.target.value = formatar(digitos);
            return onChange(e);
         },
      };
   }

   const seletor = (
      id: "quadro" | "esp",
      label: string,
      options: typeof quadroOptions
   ) => (
      <Controller
         name={id}
         control={control}
         render={({ field }) => (
            <Field {...campo(id, label)}>
               <Select
                  label={label}
                  placeholder="Selecione"
                  options={options}
                  value={field.value}
                  onChange={field.onChange}
                  className="border-input bg-background hover:bg-gray-50"
               />
            </Field>
         )}
      />
   );

   return (
      <Dialog
         open={show}
         onOpenChange={fechar}
         dismissible={!isPending}
         closeOnOutsideClick={!isDirty}
      >
         <DialogContent
            size="2xl"
            initialFocus={
               foco ? () => document.getElementById(foco) : undefined
            }
         >
            <DialogHeader>
               <DialogTitle>
                  {user ? "Editar usuário" : "Cadastrar novo usuário"}
               </DialogTitle>
            </DialogHeader>
            <form
               onSubmit={handleSubmit(salvar)}
               autoComplete="off"
               noValidate
               className="flex min-h-0 flex-1 flex-col"
            >
               <DialogBody className="space-y-6">
                  <Secao titulo="Dados Pessoais">
                     <Field
                        {...campo("nome_completo", "Nome Completo")}
                        className="sm:col-span-2"
                     >
                        <Input
                           {...register("nome_completo")}
                           onKeyDown={soLetras}
                        />
                     </Field>
                     <Field
                        {...campo("cpf", "CPF")}
                        hint={user && "O CPF não pode ser alterado aqui"}
                     >
                        <Input
                           {...mascarado("cpf", formatCpf, 11)}
                           disabled={!!user}
                           inputMode="numeric"
                           placeholder="000.000.000-00"
                        />
                     </Field>
                     <Field {...campo("nasc", "Data de Nascimento")}>
                        <Input type="date" {...register("nasc")} />
                     </Field>
                     <Field {...campo("email_pess", "Email Pessoal")}>
                        <Input
                           type="email"
                           icon={HiMail}
                           {...register("email_pess")}
                        />
                     </Field>
                     <Field {...campo("telefone", "Telefone")}>
                        <Input
                           type="tel"
                           icon={HiPhone}
                           {...mascarado("telefone", formatPhone, 11)}
                           placeholder="(00) 00000-0000"
                        />
                     </Field>
                  </Secao>

                  <Secao titulo="Dados Militares">
                     <Field {...campo("p_g", "Posto/Graduação", true)}>
                        <NativeSelect {...register("p_g")}>
                           <option value="">Selecione</option>
                           {postoGradRecords.map((pg) => (
                              <option key={pg.short} value={pg.short}>
                                 {pg.mid}
                              </option>
                           ))}
                        </NativeSelect>
                     </Field>
                     {seletor("quadro", "Quadro", quadroOptions)}
                     {seletor("esp", "Especialidade", especialidadeOptions)}
                     <Field {...campo("nome_guerra", "Nome de Guerra", true)}>
                        <Input
                           {...register("nome_guerra")}
                           onKeyDown={soLetras}
                        />
                     </Field>
                     <Field {...campo("saram", "SARAM", true)}>
                        <Input
                           {...mascarado("saram", formatSaram, 7)}
                           inputMode="numeric"
                           placeholder="000000-0"
                        />
                     </Field>
                     <Field {...campo("id_fab", "ID FAB")}>
                        <Input
                           {...register("id_fab")}
                           inputMode="numeric"
                           onKeyDown={soNumeros}
                        />
                     </Field>
                     <Field {...campo("email_fab", "Email Zimbra")}>
                        <Input
                           type="email"
                           icon={HiMail}
                           {...register("email_fab")}
                        />
                     </Field>
                     <Field {...campo("data_praca", "Data de Praça")}>
                        <Input type="date" {...register("data_praca")} />
                     </Field>
                     <Field {...campo("ult_promo", "Última Promoção")}>
                        <Input
                           type="date"
                           max={todayIso()}
                           {...register("ult_promo")}
                        />
                     </Field>
                     <Field {...campo("ant_rel", "Antiguidade Relativa")}>
                        <Input type="number" min={1} {...register("ant_rel")} />
                     </Field>
                  </Secao>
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
                     {isPending ? <Spinner /> : !user && <HiUserAdd />}
                     {isPending ? "Salvando…" : user ? "Salvar" : "Cadastrar"}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}
