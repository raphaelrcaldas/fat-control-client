import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Select } from "flowbite-react";
import Field from "./Field";
import type { SessaoForm } from "../hooks/useSessaoForm";
import { StaleNotice } from "@/components/ui/StaleNotice";

export type SessaoOrdemForm = Pick<
   SessaoForm,
   | "tipoMissaoId"
   | "setTipoMissaoId"
   | "tiposMissaoData"
   | "reg"
   | "setReg"
   | "smlEsfAer"
   | "isDataError"
   | "dataErrorMessage"
   | "retryLoadingData"
   | "isRefetchingData"
>;

export default function SessaoOrdemInstrucaoFields({
   form,
}: {
   form: SessaoOrdemForm;
}) {
   const {
      tipoMissaoId,
      setTipoMissaoId,
      tiposMissaoData,
      reg,
      setReg,
      smlEsfAer,
      isDataError,
      dataErrorMessage,
      retryLoadingData,
      isRefetchingData,
   } = form;

   return (
      <div className="space-y-3 rounded border border-slate-200 bg-gray-50 p-3.5 shadow-sm">
         {isDataError && (
            <StaleNotice
               role="alert"
               message={dataErrorMessage}
               onRetry={() => void retryLoadingData()}
               retrying={isRefetchingData}
            />
         )}
         <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field id="ses-tipo-missao" label="Tipo de Missão">
               <Select
                  id="ses-tipo-missao"
                  value={tipoMissaoId ?? ""}
                  onChange={(e) => setTipoMissaoId(Number(e.target.value))}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
               >
                  {(tiposMissaoData ?? []).map((t) => (
                     <option key={t.id} value={t.id}>
                        {t.cod} — {t.desc}
                     </option>
                  ))}
               </Select>
            </Field>
            <Field id="ses-reg" label="Regime">
               <Select
                  id="ses-reg"
                  value={reg}
                  onChange={(e) => setReg(e.target.value as "d" | "n" | "v")}
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
               >
                  <option value="d">Diurno</option>
                  <option value="n">Noturno</option>
                  <option value="v">NVG</option>
               </Select>
            </Field>
         </div>
         {smlEsfAer && (
            <p className="text-xs text-slate-600">
               Esforço Aéreo:{" "}
               <span className="font-mono font-medium text-slate-700">
                  {smlEsfAer.descricao}
               </span>
            </p>
         )}
      </div>
   );
}
