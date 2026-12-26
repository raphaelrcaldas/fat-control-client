import { MilitarDocsCard } from "@/components/lista/MilitarCard";
import type { DadosBancariosWithUser } from "services/routes/cegep/dadosBancarios";
import { formatMesAno } from "utils/dateHandler";
import { Reais } from "../lista";

/** Dados bancários de um militar no celular. */
export function DadosBancariosCard({
   item: { user, codigo_banco, banco, agencia, conta, remuneracao, mes_ano },
   onOpen,
}: {
   item: DadosBancariosWithUser;
   onOpen: () => void;
}) {
   return (
      <MilitarDocsCard
         pg={user.posto.short}
         nome={user.nome_guerra}
         lado={
            <span className="font-semibold text-slate-800">
               <Reais valor={remuneracao} />
            </span>
         }
         onOpen={onOpen}
      >
         <span className="flex justify-between gap-3 text-slate-600">
            <span className="truncate">
               {codigo_banco} {banco}
            </span>
            <span className="text-slate-500 tabular-nums">
               {formatMesAno(mes_ano)}
            </span>
         </span>
         <span className="flex gap-3 text-slate-500">
            <span className="shrink-0">
               Ag.{" "}
               <span className="text-slate-700 tabular-nums">{agencia}</span>
            </span>
            <span className="truncate">
               Conta{" "}
               <span className="text-slate-700 tabular-nums">{conta}</span>
            </span>
         </span>
      </MilitarDocsCard>
   );
}
