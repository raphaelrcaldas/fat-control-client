import { useState } from "react";

import { Militar } from "@/components/lista/MilitarRow";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import { useSetItemTripulantes } from "@/hooks/queries/usePaops";
import { useAllTrips } from "@/hooks/queries/useTrips";
import type { PaopSubprogramaItem } from "services/routes/instrucao/paops";
import type { EstadoPlano } from "./EstadoPlanoAviso";
import { JanelaSelecao, type ItemSelecao } from "./JanelaSelecao";

function opcao(
   id: number,
   trig: string,
   user: { p_g: string; nome_guerra: string; nome_completo?: string | null },
   motivo?: string
): ItemSelecao {
   return {
      id,
      nome: `${trig.toUpperCase()} ${user.p_g} ${user.nome_guerra}`,
      termos: [trig, user.nome_guerra, user.nome_completo],
      conteudo: (
         <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <span className="w-8 font-mono font-bold text-slate-900 uppercase">
               {trig}
            </span>
            <span className="min-w-0 truncate text-slate-700">
               <Militar user={user} />
            </span>
            {motivo && <span className="text-amber-800">{motivo}</span>}
         </span>
      ),
   };
}

export function MatricularModal({
   paopId,
   item,
   plano,
   onClose,
}: {
   paopId: number;
   item: PaopSubprogramaItem;
   plano: EstadoPlano;
   onClose: () => void;
}) {
   const { label } = useFuncoes();
   const { func } = item.subprograma;
   // Mesmo recorte que o backend exige na matrícula: ativos da org, da função
   // do subprograma. Todas as páginas: paginar esconderia gente.
   const consulta = useAllTrips({ func: [func], active: true });
   const gravacao = useSetItemTripulantes();
   const atuais = item.tripulantes.map((t) => t.trip_id);
   // Quem estava matriculado ao abrir: marcar ou reler não move a linha.
   const [aoAbrir] = useState(atuais);

   const elegiveis = new Map(
      (consulta.data ?? []).map((t) => [t.id, opcao(t.id, t.trig, t.user)])
   );
   // Quem saiu do critério não está entre os elegíveis, e sem estar aqui não
   // haveria como desmarcar. Sem a lista, ninguém é dado como fora dele.
   const fora = new Map(
      consulta.data
         ? item.tripulantes
              .filter((t) => !elegiveis.has(t.trip_id))
              .map((t) => [
                 t.trip_id,
                 opcao(
                    t.trip_id,
                    t.trig,
                    t,
                    "Inativo, transferido ou de outra função"
                 ),
              ])
         : []
   );
   const matriculados = [...new Set([...aoAbrir, ...fora.keys()])];

   return (
      <JanelaSelecao
         titulo={`Matricular em ${item.subprograma.codigo}`}
         descricao={`Só tripulantes ativos da função ${label(func)}`}
         busca="Trigrama ou nome"
         nome="os tripulantes"
         semItens="Nenhum tripulante dessa função na unidade."
         semResultado="Nenhum tripulante para essa busca."
         consulta={consulta}
         grupos={[
            {
               titulo: "Matriculados",
               itens: matriculados
                  .map((id) => elegiveis.get(id) ?? fora.get(id))
                  .filter(Boolean),
            },
            {
               titulo: "Disponíveis",
               itens: [...elegiveis.values()].filter(
                  (i) => !matriculados.includes(i.id)
               ),
            },
         ]}
         noPlano={atuais}
         contagem={(n) => (n === 1 ? "matriculado" : "matriculados")}
         plano={plano}
         salvar={(tripIds, tripIdsAtuais) =>
            gravacao.mutateAsync({
               paopId,
               itemId: item.id,
               tripIds,
               tripIdsAtuais,
            })
         }
         salvo="Matrículas atualizadas"
         falha="Erro ao salvar as matrículas"
         onClose={onClose}
      />
   );
}
