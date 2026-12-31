import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { FaPlaneDeparture, FaPlaneArrival } from "react-icons/fa";
import { DateTimePicker } from "@/app/(home)/components/dateTimePicker";
import clsx from "clsx";
import { SectionWrapper } from "../../../components/SectionWrapper";
import { formatNaiveDateTime } from "utils/dateHandler";

interface PeriodoSectionProps {
   afast: string;
   setAfast: (value: string) => void;
   regres: string;
   setRegres: (value: string) => void;
   acrecDesloc: boolean;
   setAcrecDesloc: (value: boolean) => void;
   editMode: boolean;
   /** A trava do `fieldset` não alcança o clique no ícone da caixa. */
   enviando: boolean;
}

export function PeriodoSection({
   afast,
   setAfast,
   regres,
   setRegres,
   acrecDesloc,
   setAcrecDesloc,
   editMode,
   enviando,
}: PeriodoSectionProps) {
   return (
      <SectionWrapper title="Período e Deslocamento">
         <div className="space-y-3">
            {/* Em leitura, os dois campos dividem a linha já no celular: são
                dois carimbos curtos ("20/08/26 12:00") e empilhados gastavam
                meia tela para dizer duas datas. O espaço veio de tirar o
                ícone de dentro da caixa — ele repetia o do label, a um palmo
                de distância —, não de encolher a fonte nem de quebrar linha.
                Em edição continua uma coluna no mobile: o DateTimePicker não
                cabe em 170px. */}
            <div
               className={clsx(
                  "grid gap-3 lg:grid-cols-2 lg:gap-6",
                  editMode ? "grid-cols-1" : "grid-cols-2"
               )}
            >
               <div className="space-y-1.5">
                  <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                     <FaPlaneDeparture className="text-slate-500" />
                     Afastamento
                  </p>
                  {editMode ? (
                     <DateTimePicker
                        id="missao-afastamento"
                        rotulo="Afastamento"
                        value={afast}
                        setValue={setAfast}
                     />
                  ) : (
                     <div className="flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-2 font-mono shadow-sm sm:px-3.5 sm:py-2.5">
                        <span className="text-sm font-semibold text-slate-800">
                           {formatNaiveDateTime(afast)}
                        </span>
                     </div>
                  )}
               </div>

               <div className="space-y-1.5">
                  <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                     <FaPlaneArrival className="text-slate-500" />
                     Regresso
                  </p>
                  {editMode ? (
                     <DateTimePicker
                        id="missao-regresso"
                        rotulo="Regresso"
                        value={regres}
                        setValue={setRegres}
                     />
                  ) : (
                     <div className="flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-2 font-mono shadow-sm sm:px-3.5 sm:py-2.5">
                        <span className="text-sm font-semibold text-slate-800">
                           {formatNaiveDateTime(regres)}
                        </span>
                     </div>
                  )}
               </div>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 pt-2">
               <Label
                  className="text-xs font-medium text-slate-500"
                  htmlFor="ac_desloc"
               >
                  Acréscimo de Deslocamento:
               </Label>
               {editMode ? (
                  <Checkbox
                     id="ac_desloc"
                     disabled={enviando}
                     onCheckedChange={setAcrecDesloc}
                     checked={acrecDesloc}
                  />
               ) : (
                  <span
                     className={clsx(
                        "rounded-md px-2.5 py-1 text-sm font-semibold uppercase",
                        {
                           "bg-green-100 text-green-700": acrecDesloc,
                           "bg-slate-200 text-slate-600": !acrecDesloc,
                        }
                     )}
                  >
                     {acrecDesloc ? "Sim" : "Não"}
                  </span>
               )}
            </div>
         </div>
      </SectionWrapper>
   );
}
