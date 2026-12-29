"use client";

import {
   memo,
   useState,
   useEffect,
   useCallback,
   useMemo,
   type ComponentProps,
} from "react";
import clsx from "clsx";
import { DataList } from "@/components/detalhe/DetailSection";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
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
type TimeInputProps = Omit<
   ComponentProps<typeof Input>,
   "value" | "onChange"
> & {
   value: number; // minutos
   onChange: (minutes: number) => void;
};

function TimeInput({ value, onChange, ...props }: TimeInputProps) {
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
      <Input
         {...props}
         type="text"
         inputMode="numeric"
         value={displayValue}
         onChange={handleChange}
         onFocus={handleFocus}
         onBlur={handleBlur}
         maxLength={5}
      />
   );
}

// Disposição comum à leitura e à edição. Celular: grade de 4 colunas — Nº OM
// (curto) divide a linha com o documento de referência; descrição na largura
// toda; aeronave e esforço aéreo meio a meio. No tablet a linha única cortava
// a descrição; ela só volta no desktop (xl:flex)
const GRADE = "grid grid-cols-4 gap-x-3 gap-y-3 xl:flex";
const COLUNAS = {
   numero: "col-span-1 xl:w-24",
   docRef: "col-span-3 min-w-0 xl:flex-2",
   tipo: "col-span-4 min-w-0 xl:flex-3",
   aeronave: "col-span-2 xl:w-32",
   esfAer: "col-span-2 xl:w-24",
};

/** Informações da OM em consulta: texto, não campo travado. Sem `formData`,
 *  os rótulos esperam os valores (skeleton). */
export function OrdemInfoLista({
   formData,
   erroEsfAer,
}: {
   formData?: OrdemMissaoOut;
   erroEsfAer?: string | null;
}) {
   const numero = formData?.numero === "auto" ? "" : formData?.numero;
   return (
      <DataList
         loading={!formData}
         className={clsx(
            GRADE,
            "[&_dd]:text-sm [&_dd]:uppercase [&_dt]:font-semibold [&_dt]:tracking-wide [&_dt]:uppercase"
         )}
         items={[
            {
               label: "Nº OM",
               value: numero || "—",
               className: COLUNAS.numero,
            },
            {
               label: "Documento Referência",
               value: formData?.doc_ref || "—",
               className: COLUNAS.docRef,
            },
            {
               label: "Descrição da Missão",
               value: formData?.tipo || "—",
               className: COLUNAS.tipo,
            },
            {
               label: "Aeronave",
               value: formData?.matricula_anv || "—",
               className: COLUNAS.aeronave,
            },
            {
               label: "Esf. Aéreo",
               value: (
                  <>
                     {minutesToTime(formData?.esf_aer || 0)}
                     {erroEsfAer && (
                        <span className="block text-xs font-normal text-red-600 normal-case">
                           {erroEsfAer}
                        </span>
                     )}
                  </>
               ),
               className: COLUNAS.esfAer,
            },
         ]}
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

   if (!isEditable) {
      return <OrdemInfoLista formData={formData} erroEsfAer={erroEsfAer} />;
   }

   const docRefLength = formData.doc_ref?.length ?? 0;
   const tipoLength = formData.tipo?.length ?? 0;
   const obrigatorio = { message: "Campo obrigatório" };

   return (
      <div
         className={clsx(
            GRADE,
            "[&_label]:tracking-wide [&_label]:text-gray-600 [&_label]:uppercase"
         )}
      >
         <Field id="numero-om" label="Nº OM" className={COLUNAS.numero}>
            <Input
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
               className="px-1 text-center font-mono uppercase"
            />
         </Field>
         <Field
            id="om-doc-ref"
            label="Documento Referência"
            className={COLUNAS.docRef}
            hint={
               docRefLength >= 80 && (
                  <span
                     className={clsx(
                        "block text-right",
                        docRefLength >= 95 ? "text-red-500" : "text-yellow-600"
                     )}
                  >
                     {docRefLength}/100
                  </span>
               )
            }
         >
            <Input
               type="text"
               value={formData.doc_ref || ""}
               onChange={(e) =>
                  onUpdate({ doc_ref: e.target.value.toUpperCase() })
               }
               placeholder="FIEX-001/2025"
               maxLength={100}
               className="uppercase"
            />
         </Field>
         <Field
            id="om-descricao"
            label="Descrição da Missão"
            required
            className={COLUNAS.tipo}
            error={validationErrors?.tipo ? obrigatorio : undefined}
            hint={
               tipoLength >= 80 && (
                  <span
                     className={clsx(
                        "block text-right",
                        tipoLength >= 95 ? "text-red-500" : "text-yellow-600"
                     )}
                  >
                     {tipoLength}/100
                  </span>
               )
            }
         >
            <Input
               type="text"
               value={formData.tipo || ""}
               onChange={(e) =>
                  onUpdate({ tipo: e.target.value.toUpperCase() })
               }
               placeholder="EX: TRANSPORTE DE AUTORIDADE"
               maxLength={100}
               className="uppercase"
            />
         </Field>
         <Field
            id="om-aeronave"
            label="Aeronave"
            required
            className={COLUNAS.aeronave}
            error={
               validationErrors?.matriculaAeronave ? obrigatorio : undefined
            }
         >
            <NativeSelect
               value={formData.matricula_anv || ""}
               onChange={(e) =>
                  onUpdate({ matricula_anv: e.target.value || "" })
               }
               disabled={
                  aeronaves.length === 0 &&
                  (aeronavesCarregando || aeronavesErro)
               }
               className="text-center"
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
            </NativeSelect>
         </Field>
         <Field
            id="om-esf-aer"
            label="Esf. Aéreo"
            className={COLUNAS.esfAer}
            error={erroEsfAer ? { message: erroEsfAer } : undefined}
         >
            <TimeInput
               value={formData.esf_aer || 0}
               onChange={(minutes) => onUpdate({ esf_aer: minutes })}
               placeholder="00:00"
               className="text-center font-mono"
            />
         </Field>
      </div>
   );
});
