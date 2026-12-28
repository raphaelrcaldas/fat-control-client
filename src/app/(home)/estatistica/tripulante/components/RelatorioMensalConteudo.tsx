import type {
   RelatorioMensal,
   ResumoMensal,
} from "services/routes/estatistica/relatorioMensal";
import { minutesToTime } from "utils/dateHandler";
import { SecaoCard } from "../../components/SecaoCard";
import { RelatorioResumoTripulante } from "./RelatorioResumoTripulante";
import { EtapasMensais } from "./EtapasMensais";
import { TotaisMensais } from "./TotaisMensais";

function BlocoMensal({
   titulo,
   resumo,
}: {
   titulo: string;
   resumo: ResumoMensal;
}) {
   return (
      <SecaoCard
         titulo={titulo}
         controle={
            <p className="text-xs whitespace-nowrap text-slate-600">
               Total do mês{" "}
               <strong className="text-slate-900 tabular-nums">
                  {minutesToTime(resumo.total.tvoo)}
               </strong>
            </p>
         }
      >
         <TotaisMensais resumo={resumo} titulo={titulo} />
         <div className="border-t border-slate-300">
            {resumo.etapas.length ? (
               <EtapasMensais etapas={resumo.etapas} titulo={titulo} />
            ) : (
               <p className="px-3.5 py-2.5 text-xs text-slate-600">
                  Nenhuma etapa registrada neste mês.
               </p>
            )}
         </div>
         {resumo.total.sem_regime > 0 && (
            <p className="border-t border-slate-200 px-3.5 py-2 text-xs text-slate-600">
               {minutesToTime(resumo.total.sem_regime)} sem regime informado.
               Esse tempo está incluído nas horas totais.
            </p>
         )}
      </SecaoCard>
   );
}

export function RelatorioMensalConteudo({
   relatorio,
}: {
   relatorio: RelatorioMensal;
}) {
   return (
      <div className="min-w-0 space-y-2">
         <RelatorioResumoTripulante
            tripulante={relatorio.tripulante}
            aeronaves={relatorio.aeronaves}
            simuladores={relatorio.simuladores}
            periodo="mês"
         />
         <BlocoMensal titulo="Aeronaves" resumo={relatorio.aeronaves} />
         <BlocoMensal titulo="Simuladores" resumo={relatorio.simuladores} />
      </div>
   );
}
