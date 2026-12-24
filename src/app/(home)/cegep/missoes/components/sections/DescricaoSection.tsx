import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { TextInput } from "flowbite-react";
import { SectionWrapper } from "../../../components/SectionWrapper";

interface DescricaoSectionProps {
   desc: string;
   setDesc: (value: string) => void;
   editMode: boolean;
}

export function DescricaoSection({
   desc,
   setDesc,
   editMode,
}: DescricaoSectionProps) {
   return (
      <SectionWrapper title="Descrição">
         {editMode ? (
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               className="w-full"
               placeholder="OFRAG XXX - APOIO XXX"
               value={desc}
               onChange={(e) => setDesc(e.target.value)}
            />
         ) : (
            <div className="rounded border border-slate-200 bg-white px-3.5 py-2.5">
               <p className="text-sm font-medium text-slate-800 uppercase">
                  {desc}
               </p>
            </div>
         )}
      </SectionWrapper>
   );
}
