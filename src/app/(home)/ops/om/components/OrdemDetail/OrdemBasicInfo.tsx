"use client";

import { memo, useState, useEffect, useCallback, useMemo } from "react";
import clsx from "clsx";
import type { OrdemMissaoOut } from "services/routes/om/ordens";
import type { AeronavePublic } from "services/routes/aeronaves";
import { minutesToTime, timeToMinutes } from "utils/dateHandler";
import {
   getEsfAerMinimoViolado,
   type OrdemValidationFlags,
} from "./utils/ordemValidation";

/**
 * Componente de input para tempo no formato HH:MM
 * Usa estado local durante edição para evitar "saltos" de cursor
 */
interface TimeInputProps {
   value: number; // minutos
   onChange: (minutes: number) => void;
   disabled?: boolean;
   placeholder?: string;
   className?: string;
}

function TimeInput({
   value,
   onChange,
   disabled,
   placeholder = "00:00",
   className,
}: TimeInputProps) {
   const [displayValue, setDisplayValue] = useState(() => minutesToTime(value));
   const [isFocused, setIsFocused] = useState(false);

   // Sincroniza com valor externo quando não está em foco
   useEffect(() => {
      if (!isFocused) {
         setDisplayValue(minutesToTime(value));
      }
   }, [value, isFocused]);

   const formatTimeInput = useCallback((input: string): string => {
      // Remove tudo que não é dígito
      const digits = input.replace(/\D/g, "");

      if (digits.length === 0) return "";
      if (digits.length <= 2) return digits;
      if (digits.length <= 4) {
         return `${digits.slice(0, 2)}:${digits.slice(2)}`;
      }
      // Limita a 4 dígitos (HH:MM)
      return `${digits.slice(0, 2)}:${digits.slice(2, 4)}`;
   }, []);

   const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const formatted = formatTimeInput(e.target.value);
      setDisplayValue(formatted);
   };

   const handleFocus = () => {
      setIsFocused(true);
   };

   const handleBlur = () => {
      setIsFocused(false);

      // Normaliza e valida o valor
      let finalValue = displayValue;

      // Se estiver incompleto, completa com zeros
      const digits = displayValue.replace(/\D/g, "");
      if (digits.length === 0) {
         finalValue = "00:00";
      } else if (digits.length <= 2) {
         finalValue = `${digits.padStart(2, "0")}:00`;
      } else if (digits.length <= 4) {
         const hours = digits.slice(0, 2).padStart(2, "0");
         const mins = digits.slice(2).padEnd(2, "0");
         finalValue = `${hours}:${mins}`;
      }

      // Valida minutos (máx 59)
      const [h, m] = finalValue.split(":").map(Number);
      const validMins = Math.min(m || 0, 59);
      finalValue = `${(h || 0).toString().padStart(2, "0")}:${validMins.toString().padStart(2, "0")}`;

      setDisplayValue(finalValue);
      onChange(timeToMinutes(finalValue));
   };

   return (
      <input
         type="text"
         inputMode="numeric"
         value={displayValue}
         onChange={handleChange}
         onFocus={handleFocus}
         onBlur={handleBlur}
         disabled={disabled}
         placeholder={placeholder}
         maxLength={5}
         className={className}
      />
   );
}

interface OrdemBasicInfoProps {
   formData: OrdemMissaoOut;
   isEditable: boolean;
   onUpdate: (updates: Partial<OrdemMissaoOut>) => void;
   validationErrors?: OrdemValidationFlags;
   aeronaves: AeronavePublic[];
   /** Estado da consulta de aeronaves: a lista vazia de antes da resposta
    *  não pode se passar por "sem aeronave". */
   aeronavesCarregando?: boolean;
   aeronavesErro?: boolean;
}

export const OrdemBasicInfo = memo(function OrdemBasicInfo({
   formData,
   isEditable,
   onUpdate,
   validationErrors,
   aeronaves,
   aeronavesCarregando = false,
   aeronavesErro = false,
}: OrdemBasicInfoProps) {
   // esf_aer >= soma do tempo de voo das etapas (regra compartilhada
   // em utils/ordemValidation, mesma do useOrdemForm)
   const erroEsfAer = useMemo(() => {
      const minimo = getEsfAerMinimoViolado(
         formData.esf_aer || 0,
         formData.etapas ?? []
      );
      return minimo !== null
         ? `Mínimo: ${minutesToTime(minimo)} (soma das etapas)`
         : null;
   }, [formData.esf_aer, formData.etapas]);

   /**
    * Regra de negócio: O número da OM só pode ser editado em ordens aprovadas.
    * Em rascunhos, o número é "auto" e será gerado automaticamente na aprovação.
    * Após aprovada, o usuário pode corrigir o número se necessário.
    */
   const isNumeroEditable = isEditable && formData.status === "aprovada";

   // Celular: grade de 4 colunas — Nº OM (curto) divide a linha com o
   // documento de referência; descrição na largura toda; aeronave e esforço
   // aéreo meio a meio. No tablet a linha única cortava
   // a descrição; ela só volta no desktop (xl:flex)
   return (
      <div className="grid grid-cols-4 gap-x-3 gap-y-3 xl:flex">
         <div className="col-span-1 xl:w-24">
            <label
               htmlFor="numero-om"
               className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-600 uppercase"
            >
               Nº OM
            </label>
            <input
               id="numero-om"
               type="text"
               value={formData.numero === "auto" ? "" : formData.numero || ""}
               onChange={(e) =>
                  onUpdate({
                     // Sanitiza: apenas alfanuméricos e hífen
                     numero: e.target.value
                        .replace(/[^a-zA-Z0-9-]/g, "")
                        .toUpperCase(),
                  })
               }
               disabled={!isNumeroEditable}
               placeholder="AUTO"
               maxLength={10}
               aria-label="Número da Ordem de Missão"
               className="focus:border-primary-400 focus:ring-primary-400 w-full rounded border-2 border-gray-200 bg-white px-1 py-2 text-center font-mono text-sm text-gray-900 uppercase transition-all placeholder:text-gray-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
         </div>
         <div className="col-span-3 min-w-0 xl:flex-2">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-600 uppercase">
               Documento Referência
            </label>
            <input
               type="text"
               value={formData.doc_ref || ""}
               onChange={(e) =>
                  onUpdate({
                     doc_ref: e.target.value.toUpperCase(),
                  })
               }
               disabled={!isEditable}
               placeholder="FIEX-001/2025"
               maxLength={100}
               className="focus:border-primary-400 focus:ring-primary-400 w-full rounded border-2 border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-900 uppercase transition-all placeholder:text-gray-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
            {isEditable && (formData.doc_ref?.length ?? 0) >= 80 && (
               <p
                  className={clsx(
                     "mt-1 text-right text-xs",
                     (formData.doc_ref?.length ?? 0) >= 95
                        ? "text-red-500"
                        : "text-yellow-600"
                  )}
               >
                  {formData.doc_ref?.length ?? 0}/100
               </p>
            )}
         </div>
         <div className="col-span-4 min-w-0 xl:flex-3">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-600 uppercase">
               Descrição da Missão
               <span className="text-red-500">*</span>
            </label>
            <input
               type="text"
               value={formData.tipo || ""}
               onChange={(e) =>
                  onUpdate({ tipo: e.target.value.toUpperCase() })
               }
               disabled={!isEditable}
               placeholder="EX: TRANSPORTE DE AUTORIDADE"
               maxLength={100}
               className={clsx(
                  "w-full rounded border-2 bg-white px-2.5 py-2 text-sm text-gray-900 uppercase transition-all placeholder:text-gray-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
                  validationErrors?.tipo
                     ? "border-red-300 focus:border-red-400 focus:ring-red-400"
                     : "focus:border-primary-400 focus:ring-primary-400 border-gray-200"
               )}
            />
            {isEditable && (formData.tipo?.length ?? 0) >= 80 && (
               <p
                  className={clsx(
                     "mt-1 text-right text-xs",
                     (formData.tipo?.length ?? 0) >= 95
                        ? "text-red-500"
                        : "text-yellow-600"
                  )}
               >
                  {formData.tipo?.length ?? 0}/100
               </p>
            )}
         </div>
         <div className="col-span-2 xl:w-32">
            <label
               htmlFor="om-aeronave"
               className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-600 uppercase"
            >
               Aeronave
               <span className="text-red-500">*</span>
            </label>
            <select
               id="om-aeronave"
               value={formData.matricula_anv || ""}
               onChange={(e) =>
                  onUpdate({
                     matricula_anv: e.target.value || "",
                  })
               }
               disabled={
                  !isEditable ||
                  (aeronaves.length === 0 &&
                     (aeronavesCarregando || aeronavesErro))
               }
               className={clsx(
                  "w-full rounded border-2 bg-white px-2.5 py-2 text-center text-sm text-gray-900 transition-all focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50",
                  validationErrors?.matriculaAeronave
                     ? "border-red-300 focus:border-red-400 focus:ring-red-400"
                     : "focus:border-primary-400 focus:ring-primary-400 border-gray-200"
               )}
            >
               <option value="" disabled>
                  {aeronaves.length === 0 && aeronavesCarregando
                     ? "Carregando…"
                     : aeronaves.length === 0 && aeronavesErro
                       ? "Falha ao carregar"
                       : "Selecione..."}
               </option>
               {aeronaves.map((anv) => (
                  <option key={anv.matricula} value={anv.matricula}>
                     {anv.matricula}
                  </option>
               ))}
            </select>
         </div>
         <div className="col-span-2 xl:w-fit">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-gray-600 uppercase">
               Esf. Aéreo
            </label>
            <TimeInput
               value={formData.esf_aer || 0}
               onChange={(minutes) => onUpdate({ esf_aer: minutes })}
               disabled={!isEditable}
               placeholder="00:00"
               className={clsx(
                  "w-full rounded border-2 bg-white px-2.5 py-2 text-center font-mono text-sm text-gray-900 transition-all placeholder:text-gray-400 focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 xl:w-24",
                  erroEsfAer
                     ? "border-red-300 focus:border-red-400 focus:ring-red-400"
                     : "focus:border-primary-400 focus:ring-primary-400 border-gray-200"
               )}
            />
            {erroEsfAer && (
               <p className="mt-1 text-xs text-red-500">{erroEsfAer}</p>
            )}
         </div>
      </div>
   );
});
