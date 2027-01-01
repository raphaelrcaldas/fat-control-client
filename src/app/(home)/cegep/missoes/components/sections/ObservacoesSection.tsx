import { Textarea } from "@/components/ui/textarea";
import { SectionWrapper } from "../../../components/SectionWrapper";

interface ObservacoesSectionProps {
   obs: string;
   setObs: (value: string) => void;
   editMode: boolean;
}

export function ObservacoesSection({
   obs,
   setObs,
   editMode,
}: ObservacoesSectionProps) {
   if (!editMode) {
      return (
         <SectionWrapper title="Observações">
            {obs ? (
               <p className="text-sm wrap-anywhere whitespace-pre-wrap text-slate-900">
                  {obs}
               </p>
            ) : (
               <p className="text-xs text-slate-500 italic">
                  Nenhuma observação adicionada.
               </p>
            )}
         </SectionWrapper>
      );
   }

   return (
      <SectionWrapper title="Observações">
         <Textarea
            aria-label="Observações"
            value={obs}
            onChange={(e) => setObs(e.target.value)}
            placeholder="RETORNO OM XXX"
            rows={4}
         />
      </SectionWrapper>
   );
}
