"use client";

import { FaBookOpen } from "react-icons/fa6";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { FuncBadge } from "@/components/lista/FuncBadge";
import { useSubprogramas } from "@/hooks/queries/useSubprogramas";
import { juntarConsultas } from "@/hooks/juntarConsultas";
import type { Subprograma } from "services/routes/instrucao/subprogramas";
import { contar } from "utils/plural";
import {
   Codigo,
   Descricao,
   gruposPorTipo,
   LinhaSubprograma,
   TERMO_SUBPROGRAMA as TERMO,
   useFiltroSubprogramas,
} from "./components/filtroSubprogramas";
import { SubprogramaModal } from "./components/SubprogramaModal";

const RECURSO = "instrucao.subprogramas";
const proprio = (s: Subprograma) => s;

/**
 * Cadastro de subprogramas de instrução da unidade: o catálogo do qual o PAOP
 * monta a relação anual.
 */
export default function SubprogramasPage() {
   const consulta = useSubprogramas();
   const { hasPerm } = usePermBased();
   const todos = consulta.data;
   const { lista, temFiltro, barra, semResultado } = useFiltroSubprogramas(
      todos,
      proprio,
      consulta.isError
   );

   const podeCriar = hasPerm(RECURSO, "create");
   const podeEditar = hasPerm(RECURSO, "update");
   const podeExcluir = hasPerm(RECURSO, "delete");

   return (
      <ListaCadastro
         tone="brand"
         section="Instrução"
         icon={FaBookOpen}
         title="Subprogramas"
         nome="os subprogramas"
         termo={TERMO}
         nota={
            todos &&
            (temFiltro
               ? `${lista.length} de ${contar(todos.length, TERMO)}`
               : contar(todos.length, TERMO))
         }
         consulta={juntarConsultas([consulta], () => lista)}
         filtros={barra}
         grupos={gruposPorTipo(lista, proprio)}
         chave={(s) => s.id}
         rotulo={(s) => `subprograma ${s.codigo}`}
         fixo={() => !podeEditar && !podeExcluir}
         colunas={[
            {
               label: "Código",
               className: "whitespace-nowrap",
               esqueleto: "w-14",
               celula: (s) => <Codigo s={s} />,
            },
            {
               label: "Descrição",
               className: "w-full max-w-0",
               esqueleto: "w-56",
               celula: (s) => <Descricao s={s} />,
            },
            {
               label: "Função",
               className: "whitespace-nowrap",
               esqueleto: "h-5 w-11",
               celula: (s) => <FuncBadge func={s.func} />,
            },
         ]}
         linha={(s) => <LinhaSubprograma s={s} />}
         linhasNoCelular={2}
         novoEmDestaque
         novo={podeCriar ? "Novo subprograma" : undefined}
         vazio={
            semResultado ?? {
               title: "Nenhum subprograma cadastrado",
               description:
                  "Cadastre os subprogramas de instrução que a unidade conduz.",
            }
         }
         janela={(subprograma, onClose) => (
            <SubprogramaModal
               subprograma={subprograma}
               readOnly={!!subprograma && !podeEditar}
               podeExcluir={podeExcluir}
               onClose={onClose}
            />
         )}
      />
   );
}
