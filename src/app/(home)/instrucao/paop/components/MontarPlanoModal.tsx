import { HiLockClosed } from "react-icons/hi";

import { FuncBadge } from "@/components/lista/FuncBadge";
import { useSetPaopSubprogramas } from "@/hooks/queries/usePaops";
import { useSubprogramas } from "@/hooks/queries/useSubprogramas";
import type { Paop } from "services/routes/instrucao/paops";
import { TIPOS_SUBPROGRAMA } from "services/routes/instrucao/subprogramas";
import { contar } from "utils/plural";
import { Codigo } from "../../subprogramas/components/filtroSubprogramas";
import type { EstadoPlano } from "./EstadoPlanoAviso";
import { JanelaSelecao } from "./JanelaSelecao";

export function MontarPlanoModal({
   paop,
   plano,
   onClose,
}: {
   paop: Paop;
   plano: EstadoPlano;
   onClose: () => void;
}) {
   const consulta = useSubprogramas();
   const gravacao = useSetPaopSubprogramas();
   const matriculados = new Map(
      paop.subprogramas.map((i) => [i.subprograma.id, i.tripulantes.length])
   );
   const noPlano = [...matriculados.keys()];

   const grupos = TIPOS_SUBPROGRAMA.map((tipo) => ({
      titulo: tipo,
      itens: (consulta.data ?? [])
         .filter((s) => s.tipo === tipo)
         .map((s) => {
            const total = matriculados.get(s.id) ?? 0;
            return {
               id: s.id,
               nome: `${s.codigo} ${s.descricao}`,
               termos: [s.codigo, s.descricao],
               // O backend recusa a remoção, então nem oferece.
               travado: total > 0,
               conteudo: (
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 sm:flex-nowrap">
                     <Codigo s={s} />
                     <span
                        className="min-w-0 truncate text-slate-700 max-sm:order-1 max-sm:basis-full sm:flex-1"
                        title={s.descricao}
                     >
                        {s.descricao}
                     </span>
                     {total > 0 && (
                        <span className="flex shrink-0 items-center gap-1 text-slate-600 max-sm:order-2">
                           <HiLockClosed aria-hidden />
                           {contar(total, ["matriculado", "matriculados"])}
                        </span>
                     )}
                     <span className="flex shrink-0 max-sm:ml-auto">
                        <FuncBadge func={s.func} />
                     </span>
                  </span>
               ),
            };
         }),
   }));

   return (
      <JanelaSelecao
         titulo={`Montar o PAOP ${paop.ano}`}
         descricao="Subprograma com matriculado não sai do plano"
         size="xl"
         busca="Código ou descrição"
         nome="os subprogramas"
         semItens="A unidade ainda não tem subprograma cadastrado."
         semResultado="Nenhum subprograma para essa busca."
         consulta={consulta}
         grupos={grupos}
         marcaGrupo
         noPlano={noPlano}
         fixos={noPlano.filter((id) => matriculados.get(id) > 0)}
         contagem={() => "no plano"}
         plano={plano}
         salvar={(subprogramaIds, subprogramaIdsAtuais) =>
            gravacao.mutateAsync({
               id: paop.id,
               subprogramaIds,
               subprogramaIdsAtuais,
            })
         }
         salvo="Subprogramas do PAOP atualizados"
         falha="Erro ao salvar os subprogramas"
         onClose={onClose}
      />
   );
}
