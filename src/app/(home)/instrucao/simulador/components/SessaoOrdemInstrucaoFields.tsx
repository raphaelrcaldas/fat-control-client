import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   errorId,
   fieldLabelClass,
   FormField,
} from "@/app/(home)/estatistica/etapas/missao/components/FormField";
import {
   campoSelectClass,
   RegimeToggle,
} from "@/app/(home)/estatistica/etapas/missao/components/OrdensInstrucaoSection";
import type { Bloqueio } from "../helpers/bloqueio";
import type { SessaoForm } from "../hooks/useSessaoForm";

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
   erros,
}: {
   form: SessaoOrdemForm;
   erros: Bloqueio[];
}) {
   const { tipoMissaoId, tiposMissaoData, smlEsfAer, isDataError } = form;
   const erroTipo = erros.includes("tipo")
      ? "Informe o tipo de missão"
      : undefined;

   return (
      <div className="space-y-3">
         {isDataError && (
            <StaleNotice
               role="alert"
               message={form.dataErrorMessage}
               onRetry={() => void form.retryLoadingData()}
               retrying={form.isRefetchingData}
            />
         )}
         <div className="grid grid-cols-1 items-start gap-3 @xl:grid-cols-[minmax(0,3fr)_minmax(6.5rem,2fr)_auto]">
            <FormField label="Esforço Aéreo">
               <p className="flex h-[34px] items-center truncate rounded border border-gray-200 bg-gray-50 px-2 text-xs text-gray-600">
                  {smlEsfAer?.descricao ?? "—"}
               </p>
            </FormField>
            <FormField label="Tipo Missão" htmlFor="ses-tipo" error={erroTipo}>
               <Select
                  id="ses-tipo"
                  label="Tipo Missão"
                  options={(tiposMissaoData ?? []).map((t) => ({
                     value: String(t.id),
                     label: `${t.cod} - ${t.desc}`,
                  }))}
                  value={tipoMissaoId ? String(tipoMissaoId) : ""}
                  onChange={(v) => form.setTipoMissaoId(v ? Number(v) : null)}
                  semLimpar
                  aria-invalid={erroTipo ? true : undefined}
                  aria-describedby={erroTipo ? errorId("ses-tipo") : undefined}
                  className={campoSelectClass}
               />
            </FormField>
            <div>
               <Label id="ses-reg" className={fieldLabelClass}>
                  Regime
               </Label>
               <RegimeToggle
                  value={form.reg}
                  onChange={form.setReg}
                  labelledBy="ses-reg"
               />
            </div>
         </div>
      </div>
   );
}
