import { DataList } from "@/components/detalhe/DetailSection";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { STATUS_MISSAO } from "@/constants/cegep/statusMissao";
import type { StatusMissao } from "services/routes/cegep/missoes";
import { SectionWrapper } from "../../../components/SectionWrapper";

interface ClassificacaoSectionProps {
   tipo: string;
   setTipo: (value: string) => void;
   ind: string;
   setInd: (value: string) => void;
   internacional: boolean;
   setInternacional: (value: boolean) => void;
   status: StatusMissao;
   setStatus: (value: StatusMissao) => void;
   editMode: boolean;
   /** A trava do `fieldset` não alcança o clique no ícone da caixa. */
   enviando: boolean;
}

export function ClassificacaoSection({
   tipo,
   setTipo,
   ind,
   setInd,
   internacional,
   setInternacional,
   status,
   setStatus,
   editMode,
   enviando,
}: ClassificacaoSectionProps) {
   if (!editMode) {
      return (
         <SectionWrapper title="Classificação">
            <DataList
               className="[&_dd]:text-sm"
               items={[
                  { label: "Tipo de Missão", value: tipo.toUpperCase() },
                  {
                     label: "Natureza",
                     value: ind === "ind" ? "Indenizável" : "Não indenizável",
                  },
                  {
                     label: "Internacional",
                     value: internacional ? "Sim" : "Não",
                  },
                  { label: "Status", value: STATUS_MISSAO[status] },
               ]}
            />
         </SectionWrapper>
      );
   }

   return (
      <SectionWrapper title="Classificação">
         <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6">
               <div className="space-y-1.5">
                  <Label
                     htmlFor="class-tipo-missao"
                     className="block text-xs font-medium text-slate-600"
                  >
                     Tipo de Missão
                  </Label>
                  <NativeSelect
                     id="class-tipo-missao"
                     value={tipo}
                     onChange={(e) => setTipo(e.target.value)}
                  >
                     <option value="" disabled></option>
                     <option value="tal">TAL - Transporte Aerologístico</option>
                     <option value="opr">OPR - Operacional</option>
                     <option value="adm">ADM - Administrativo</option>
                  </NativeSelect>
               </div>
               <div className="space-y-1.5">
                  <Label
                     htmlFor="class-natureza"
                     className="block text-xs font-medium text-slate-600"
                  >
                     Natureza
                  </Label>
                  <NativeSelect
                     id="class-natureza"
                     value={ind}
                     onChange={(e) => setInd(e.target.value)}
                  >
                     <option disabled value=""></option>
                     <option value="n_ind">NÃO INDENIZÁVEL</option>
                     <option value="ind">INDENIZÁVEL</option>
                  </NativeSelect>
               </div>
               <div className="space-y-1.5">
                  <Label
                     htmlFor="class-status"
                     className="block text-xs font-medium text-slate-600"
                  >
                     Status
                  </Label>
                  <NativeSelect
                     id="class-status"
                     value={status}
                     onChange={(e) => setStatus(e.target.value as StatusMissao)}
                  >
                     {Object.entries(STATUS_MISSAO).map(([valor, rotulo]) => (
                        <option key={valor} value={valor}>
                           {rotulo}
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            </div>

            <div className="flex items-center gap-3 border-t border-slate-200 pt-2">
               <Label
                  className="text-xs font-medium text-slate-500"
                  htmlFor="class-internacional"
               >
                  <span aria-hidden>🌎</span> Internacional:
               </Label>
               <Checkbox
                  id="class-internacional"
                  disabled={enviando}
                  onCheckedChange={setInternacional}
                  checked={internacional}
               />
            </div>
         </div>
      </SectionWrapper>
   );
}
