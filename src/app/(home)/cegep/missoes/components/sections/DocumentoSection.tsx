import { DataList } from "@/components/detalhe/DetailSection";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { SectionWrapper } from "../../../components/SectionWrapper";

interface DocumentoSectionProps {
   tipoDoc: string;
   setTipoDoc: (value: string) => void;
   nDoc: string;
   setNDoc: (value: string) => void;
   editMode: boolean;
}

export function DocumentoSection({
   tipoDoc,
   setTipoDoc,
   nDoc,
   setNDoc,
   editMode,
}: DocumentoSectionProps) {
   if (!editMode) {
      return (
         <SectionWrapper title="Documento de Referência">
            <DataList
               className="[&_dd]:text-sm"
               items={[
                  { label: "Tipo de Ordem", value: tipoDoc.toUpperCase() },
                  { label: "Nº do Documento", value: nDoc },
               ]}
            />
         </SectionWrapper>
      );
   }

   return (
      <SectionWrapper title="Documento de Referência">
         <div className="grid grid-cols-2 gap-4 sm:gap-6">
            <div className="space-y-1.5">
               <Label
                  htmlFor="doc-tipo-ordem"
                  className="text-xs font-medium text-slate-600"
               >
                  Tipo de Ordem
               </Label>
               <NativeSelect
                  id="doc-tipo-ordem"
                  value={tipoDoc}
                  onChange={(e) => setTipoDoc(e.target.value)}
               >
                  <option value=""></option>
                  <option value="om">Ordem de Missão</option>
                  <option value="os">Ordem de Serviço</option>
               </NativeSelect>
            </div>
            <div className="space-y-1.5">
               <Label
                  htmlFor="doc-n-documento"
                  className="text-xs font-medium text-slate-600"
               >
                  Nº do Documento
               </Label>
               <Input
                  inputMode="numeric"
                  id="doc-n-documento"
                  value={nDoc}
                  onChange={(e) => setNDoc(e.target.value)}
                  onKeyDown={(e) => {
                     if (!(
                        (e.key >= "0" && e.key <= "9") ||
                        [
                           "Backspace",
                           "Tab",
                           "Delete",
                           "ArrowLeft",
                           "ArrowRight",
                        ].includes(e.key)
                     )) {
                        e.preventDefault();
                     }
                  }}
               />
            </div>
         </div>
      </SectionWrapper>
   );
}
