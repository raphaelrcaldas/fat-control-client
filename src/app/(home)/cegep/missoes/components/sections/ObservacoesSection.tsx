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
   return (
      <SectionWrapper title="Observações">
         {editMode ? (
            <Textarea
               aria-label="Observações"
               value={obs}
               onChange={(e) => setObs(e.target.value)}
               placeholder="RETORNO OM XXX"
               rows={4}
            />
         ) : (
            <div className="min-h-22 rounded border border-slate-200 bg-white px-3.5 py-2.5">
               {obs ? (
                  <p className="text-sm whitespace-pre-wrap text-slate-700">
                     {obs}
                  </p>
               ) : (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400 italic">
                     Nenhuma observação adicionada
                  </div>
               )}
            </div>
         )}
      </SectionWrapper>
   );
}
