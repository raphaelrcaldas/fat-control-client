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
   if (!editMode) {
      return (
         <SectionWrapper title="Descrição">
            <p className="text-sm font-semibold wrap-anywhere text-slate-900 uppercase">
               {desc}
            </p>
         </SectionWrapper>
      );
   }

   return (
      <SectionWrapper title="Descrição">
         <Input
            id="missao-descricao"
            aria-label="Descrição"
            placeholder="OFRAG XXX - APOIO XXX"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
         />
      </SectionWrapper>
   );
}
