import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Label, Select } from "flowbite-react";
import type { LangField } from "../../cartoes.config";
import DateField from "./DateField";
import AlteradoMarker from "./AlteradoMarker";
import NivelRegua, { NIVEIS } from "./NivelRegua";

interface IdiomaFieldsProps {
   field: LangField;
   nivel: string;
   validade: string;
   nivelError?: string;
   validadeError?: string;
   nivelChanged?: boolean;
   validadeChanged?: boolean;
   onChange: React.ChangeEventHandler<HTMLInputElement | HTMLSelectElement>;
   /** Ausente no modo leitura. */
   onClearValidade?: () => void;
   readOnly?: boolean;
}

/**
 * Nível + validade de um idioma, numa caixa que separa um idioma do outro.
 * Os rótulos visíveis são curtos ("Nível", "Validade") porque a caixa já tem
 * o título do idioma; o sufixo `sr-only` dá a cada campo um nome único fora
 * desse contexto. O espaço antes dele é nó de texto próprio, pelo mesmo
 * motivo do "Remover cartão" no rodapé: dentro do span, o nome computado
 * saía colado.
 */
export default function IdiomaFields({
   field,
   nivel,
   validade,
   nivelError,
   validadeError,
   nivelChanged,
   validadeChanged,
   onChange,
   onClearValidade,
   readOnly,
}: IdiomaFieldsProps) {
   const errorId = `${field.levelName}-error`;
   const sufixo = (
      <>
         {" "}
         <span className="sr-only">de {field.lang}</span>
      </>
   );

   return (
      <div className="rounded border border-slate-200 bg-gray-50 p-3 dark:border-gray-600 dark:bg-gray-800">
         <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-gray-900 dark:text-white">
               {field.lang}
            </p>
            <NivelRegua nivel={nivel} />
         </div>
         <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {readOnly ? (
               // Em leitura o nível é texto: um Select desabilitado só
               // repetiria o valor com cara de campo.
               <p className="flex min-h-[24px] items-center gap-1 self-start text-xs text-gray-700 dark:text-gray-300">
                  <span className="text-gray-500 dark:text-gray-400">
                     Nível
                  </span>
                  {nivel ? (
                     <span className="font-medium">{nivel}</span>
                  ) : (
                     <>
                        <span aria-hidden>—</span>
                        <span className="sr-only">não informado</span>
                     </>
                  )}
               </p>
            ) : (
               <div>
                  {/* min-h igual ao da linha de rótulo da data ao lado (que
                      abriga o botão de limpar): os dois campos alinham. */}
                  <Label
                     htmlFor={field.levelName}
                     className="flex min-h-[24px] items-center gap-1.5 text-xs"
                  >
                     Nível
                     {sufixo}
                     {nivelChanged && <AlteradoMarker />}
                  </Label>
                  <div className="mt-1">
                     <Select
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id={field.levelName}
                        name={field.levelName}
                        value={nivel}
                        onChange={onChange}
                        color={nivelError ? "failure" : undefined}
                        aria-invalid={!!nivelError}
                        aria-describedby={nivelError ? errorId : undefined}
                     >
                        <option value="">—</option>
                        {NIVEIS.map((n) => (
                           <option key={n} value={n}>
                              {n}
                           </option>
                        ))}
                     </Select>
                  </div>
                  {nivelError && (
                     <p id={errorId} className="mt-1 text-xs text-red-600">
                        {nivelError}
                     </p>
                  )}
               </div>
            )}
            <DateField
               label={<>Validade{sufixo}</>}
               labelText={`Validade de ${field.lang}`}
               name={field.validadeName}
               value={validade}
               onChange={onChange}
               onClear={onClearValidade}
               disabled={readOnly}
               changed={validadeChanged}
               error={validadeError}
            />
         </div>
      </div>
   );
}
