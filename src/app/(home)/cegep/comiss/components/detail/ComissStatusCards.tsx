import { SectionWrapper } from "../../../components/SectionWrapper";
import { DadoCell } from "./DadoCell";

interface ComissStatusCardsProps {
   status: string;
   modulo: boolean;
   dep: boolean;
}

const simNao = (sim: boolean) =>
   sim
      ? { valor: "Sim", className: "text-emerald-700" }
      : { valor: "Não", className: "text-red-700" };

export function ComissStatusCards({
   status,
   modulo,
   dep,
}: ComissStatusCardsProps) {
   return (
      <SectionWrapper title="Classificação">
         <div className="grid grid-cols-2 gap-2 min-[22.5rem]:grid-cols-3 sm:gap-3">
            <DadoCell
               label="Status"
               valor={status}
               className={status === "aberto" ? "text-emerald-700" : undefined}
            />
            <DadoCell label="Módulo" {...simNao(modulo)} />
            <DadoCell label="Dependente" {...simNao(dep)} />
         </div>
      </SectionWrapper>
   );
}
