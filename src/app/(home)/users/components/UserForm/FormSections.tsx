/**
 * Seções do formulário de usuário
 * Grid de 2 colunas no sm+ (campos curtos emparelhados; Nome Completo ocupa a
 * linha inteira) — em coluna única o modal largo ficava com a metade direita
 * vazia e larguras irregulares. No mobile empilha em 1 coluna.
 */

import { Label, TextInput, Select, Checkbox } from "flowbite-react";
import { HiMail, HiPhone } from "react-icons/hi";
import { FaUser, FaShieldAlt } from "react-icons/fa";
import {
   Controller,
   type Control,
   type FieldError as RhfFieldError,
   type FieldErrors,
   type FieldErrorsImpl,
   type Merge,
   type UseFormRegister,
} from "react-hook-form";
import clsx from "clsx";
import { postoGradRecords } from "@/constants/militar/postos";
import { quadroOptions } from "@/constants/militar/quadros";
import { especialidadeOptions } from "@/constants/militar/especialidades";
import { SearchableSelect } from "@/components/SearchableSelect";
import { onlyLettersKeyDown, onlyNumbersKeyDown } from "./utils";
import { formatPhone, formatCpf, formatSaram } from "@/constants/formats";
import { SectionCard } from "../SectionCard";
import type { CreateUserFormData } from "../../schemas/userFormSchema";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

interface FormSectionProps {
   register: UseFormRegister<CreateUserFormData>;
   errors: FieldErrors<CreateUserFormData>;
   control?: Control<CreateUserFormData>;
   /** O militar nasce ativo — o status só é editável depois de cadastrado. */
   showActive?: boolean;
}

/** Grid compartilhado das seções: 2 colunas no sm+, 1 no mobile. */
const FORM_GRID = "grid grid-cols-1 gap-x-3.5 gap-y-3 p-3.5 sm:grid-cols-2";

type AnyFieldError =
   | RhfFieldError
   | Merge<RhfFieldError, FieldErrorsImpl<Record<string, unknown>>>;

function FieldError({ error }: { error?: AnyFieldError }) {
   if (!error) return null;
   return (
      <span className="text-xs text-red-600">
         {typeof error?.message === "string" ? error.message : "Campo inválido"}
      </span>
   );
}

// ========================================
// Dados Pessoais
// ========================================

export function PersonalDataSection({ register, errors }: FormSectionProps) {
   const { onChange: cpfOnChange, ...cpfRest } = register("cpf");
   const { onChange: phoneOnChange, ...phoneRest } = register("telefone");

   return (
      <SectionCard
         title="Dados Pessoais"
         icon={FaUser}
         bodyClassName={FORM_GRID}
      >
         <div className="sm:col-span-2">
            <Label htmlFor="nome_completo" className="text-xs">
               Nome Completo
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="nome_completo"
               {...register("nome_completo")}
               autoComplete="off"
               onKeyDown={onlyLettersKeyDown}
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500":
                     errors.nome_completo,
               })}
            />
            <FieldError error={errors.nome_completo} />
         </div>

         <div>
            <Label htmlFor="cpf" className="text-xs">
               CPF
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="cpf"
               {...cpfRest}
               onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
                  e.target.value = formatCpf(digits);
                  cpfOnChange(e);
               }}
               autoComplete="off"
               maxLength={14}
               placeholder="000.000.000-00"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.cpf,
               })}
            />
            <FieldError error={errors.cpf} />
         </div>

         <div>
            <Label htmlFor="nasc" className="text-xs">
               Data de Nascimento
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="nasc"
               type="date"
               {...register("nasc")}
               autoComplete="off"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.nasc,
               })}
            />
            <FieldError error={errors.nasc} />
         </div>

         <div>
            <Label htmlFor="email_pess" className="text-xs">
               Email Pessoal
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="email_pess"
               type="email"
               {...register("email_pess")}
               autoComplete="off"
               icon={HiMail}
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.email_pess,
               })}
            />
            <FieldError error={errors.email_pess} />
         </div>

         <div>
            <Label htmlFor="telefone" className="text-xs">
               Telefone
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="telefone"
               type="tel"
               {...phoneRest}
               onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
                  e.target.value = formatPhone(digits);
                  phoneOnChange(e);
               }}
               autoComplete="off"
               icon={HiPhone}
               placeholder="(00) 00000-0000"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.telefone,
               })}
            />
            <FieldError error={errors.telefone} />
         </div>
      </SectionCard>
   );
}

// ========================================
// Dados Militares
// ========================================

export function MilitaryDataSection({
   register,
   errors,
   control,
   showActive = false,
}: FormSectionProps) {
   const { onChange: saramOnChange, ...saramRest } = register("saram");
   const pgOptions = postoGradRecords.map((pg) => ({
      value: pg.short,
      label: pg.mid,
   }));

   return (
      <SectionCard
         title="Dados Militares"
         icon={FaShieldAlt}
         bodyClassName={FORM_GRID}
      >
         <div>
            <Label htmlFor="p_g" className="text-xs">
               Posto/Graduação *
            </Label>
            <Select
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="p_g"
               defaultValue=""
               {...register("p_g")}
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.p_g,
               })}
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
            <FieldError error={errors.p_g} />
         </div>

         <div>
            <Label htmlFor="quadro" className="text-xs">
               Quadro
            </Label>
            <Controller
               name="quadro"
               control={control}
               render={({ field }) => (
                  <SearchableSelect
                     sizing="sm"
                     options={quadroOptions}
                     value={field.value || ""}
                     onChange={field.onChange}
                     placeholder="Selecione..."
                     clearable
                  />
               )}
            />
            <FieldError error={errors.quadro} />
         </div>

         <div>
            <Label htmlFor="esp" className="text-xs">
               Especialidade
            </Label>
            <Controller
               name="esp"
               control={control}
               render={({ field }) => (
                  <SearchableSelect
                     sizing="sm"
                     options={especialidadeOptions}
                     value={field.value || ""}
                     onChange={field.onChange}
                     placeholder="Selecione..."
                     clearable
                  />
               )}
            />
            <FieldError error={errors.esp} />
         </div>

         <div>
            <Label htmlFor="nome_guerra" className="text-xs">
               Nome de Guerra *
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="nome_guerra"
               {...register("nome_guerra")}
               autoComplete="off"
               onKeyDown={onlyLettersKeyDown}
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.nome_guerra,
               })}
            />
            <FieldError error={errors.nome_guerra} />
         </div>

         <div>
            <Label htmlFor="saram" className="text-xs">
               SARAM *
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="saram"
               {...saramRest}
               onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 7);
                  e.target.value = formatSaram(digits);
                  saramOnChange(e);
               }}
               autoComplete="off"
               maxLength={8}
               placeholder="000000-0"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.saram,
               })}
            />
            <FieldError error={errors.saram} />
         </div>

         <div>
            <Label htmlFor="id_fab" className="text-xs">
               ID FAB
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="id_fab"
               {...register("id_fab")}
               autoComplete="off"
               minLength={6}
               onKeyDown={onlyNumbersKeyDown}
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.id_fab,
               })}
            />
            <FieldError error={errors.id_fab} />
         </div>

         <div>
            <Label htmlFor="email_fab" className="text-xs">
               Email Zimbra
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="email_fab"
               type="email"
               {...register("email_fab")}
               autoComplete="off"
               icon={HiMail}
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.email_fab,
               })}
            />
            <FieldError error={errors.email_fab} />
         </div>

         <div>
            <Label htmlFor="data_praca" className="text-xs">
               Data de Praça
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="data_praca"
               type="date"
               {...register("data_praca")}
               autoComplete="off"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.data_praca,
               })}
            />
            <FieldError error={errors.data_praca} />
         </div>

         <div>
            <Label htmlFor="ult_promo" className="text-xs">
               Última Promoção
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="ult_promo"
               type="date"
               {...register("ult_promo")}
               autoComplete="off"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.ult_promo,
               })}
            />
            <FieldError error={errors.ult_promo} />
         </div>

         <div>
            <Label htmlFor="ant_rel" className="text-xs">
               Antiguidade Relativa
            </Label>
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               id="ant_rel"
               type="number"
               min={1}
               {...register("ant_rel")}
               autoComplete="off"
               className={clsx({
                  "focus:border-red-500 focus:ring-red-500": errors.ant_rel,
               })}
            />
            <FieldError error={errors.ant_rel} />
         </div>

         {showActive && (
            <div className="flex items-center gap-2 rounded bg-gray-50 p-2.5 sm:col-span-2">
               <Checkbox id="active" color="primary" {...register("active")} />
               <Label htmlFor="active" className="cursor-pointer text-xs">
                  Usuário ativo
               </Label>
            </div>
         )}
      </SectionCard>
   );
}
