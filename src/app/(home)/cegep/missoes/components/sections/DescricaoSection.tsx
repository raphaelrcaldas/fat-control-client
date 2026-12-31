import { Input } from "@/components/ui/input";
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
            <Input
               id="missao-descricao"
               aria-label="Descrição"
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
