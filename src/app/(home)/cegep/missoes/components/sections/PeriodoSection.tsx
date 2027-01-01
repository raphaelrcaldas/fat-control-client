import { DataList } from "@/components/detalhe/DetailSection";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { FaPlaneDeparture, FaPlaneArrival } from "react-icons/fa";
import { DateTimePicker } from "@/app/(home)/components/dateTimePicker";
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
   if (!editMode) {
      return (
         <SectionWrapper title="Período e Deslocamento">
            <DataList
               className="[&_dd]:text-sm [&_dd]:tabular-nums"
               items={[
                  { label: "Afastamento", value: formatNaiveDateTime(afast) },
                  { label: "Regresso", value: formatNaiveDateTime(regres) },
                  {
                     label: "Acréscimo de Deslocamento",
                     value: acrecDesloc ? "Sim" : "Não",
                  },
               ]}
            />
         </SectionWrapper>
      );
   }

   return (
      <SectionWrapper title="Período e Deslocamento">
         <div className="space-y-3">
            {/* Uma coluna no celular: o DateTimePicker não cabe em 170px. */}
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-6">
               <div className="space-y-1.5">
                  <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                     <FaPlaneDeparture className="text-slate-500" />
                     Afastamento
                  </p>
                  <DateTimePicker
                     id="missao-afastamento"
                     rotulo="Afastamento"
                     value={afast}
                     setValue={setAfast}
                  />
               </div>

               <div className="space-y-1.5">
                  <p className="flex items-center gap-2 text-xs font-medium text-slate-600">
                     <FaPlaneArrival className="text-slate-500" />
                     Regresso
                  </p>
                  <DateTimePicker
                     id="missao-regresso"
                     rotulo="Regresso"
                     value={regres}
                     setValue={setRegres}
                  />
               </div>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 pt-2">
               <Label
                  className="text-xs font-medium text-slate-500"
                  htmlFor="ac_desloc"
               >
                  Acréscimo de Deslocamento:
               </Label>
               <Checkbox
                  id="ac_desloc"
                  disabled={enviando}
                  onCheckedChange={setAcrecDesloc}
                  checked={acrecDesloc}
               />
            </div>
         </div>
      </SectionWrapper>
   );
}
