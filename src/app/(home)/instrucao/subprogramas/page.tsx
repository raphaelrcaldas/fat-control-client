"use client";

import { useState } from "react";
import { FaBookOpen } from "react-icons/fa6";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { ListFilters } from "@/components/lista/ListFilters";
import { FuncBadge } from "@/components/lista/FuncBadge";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import { useSubprogramas } from "@/hooks/queries/useSubprogramas";
import { juntarConsultas } from "@/hooks/juntarConsultas";
import { nomeContem } from "@/utils/buscaNome";
import {
   TIPOS_SUBPROGRAMA,
   type Subprograma,
} from "services/routes/instrucao/subprogramas";
import { contar, type Termo } from "utils/plural";
import { SubprogramaModal } from "./components/SubprogramaModal";

const TERMO: Termo = ["subprograma", "subprogramas"];
const RECURSO = "instrucao.subprogramas";
const SEM_FILTRO = { busca: "", tipo: "", func: "" };
const BUSCA = "Buscar por código ou descrição";

const Codigo = ({ s }: { s: Subprograma }) => (
   <span className="font-mono font-bold whitespace-nowrap text-slate-900">
      {s.codigo}
   </span>
);

/**
 * Cadastro de subprogramas de instrução da unidade: o catálogo do qual o PAOP
 * monta a relação anual.
 */
export default function SubprogramasPage() {
   const consulta = useSubprogramas();
   const { hasPerm } = usePermBased();
   const { label, ordem } = useFuncoes();
   const [filtro, setFiltro] = useState(SEM_FILTRO);
   const { busca, tipo, func } = filtro;
   const mudar = (parte: Partial<typeof SEM_FILTRO>) =>
      setFiltro({ ...filtro, ...parte });
   const limpar = () => setFiltro(SEM_FILTRO);

   const todos = consulta.data;
   // A lista vem inteira da unidade: o filtro é no cliente.
   const lista = todos?.filter(
      (s) =>
         (!tipo || s.tipo === tipo) &&
         (!func || s.func === func) &&
         nomeContem(busca, s.codigo, s.descricao)
   );
   const temFiltro = Boolean(busca.trim() || tipo || func);

   // Só o que há no cadastro, mais a escolha atual, se ela deixou de existir.
   const tipos = TIPOS_SUBPROGRAMA.filter(
      (t) => t === tipo || todos?.some((s) => s.tipo === t)
   );
   const funcs = [
      ...new Set([
         ...(todos ?? []).map((s) => s.func),
         ...(func ? [func] : []),
      ]),
   ].sort((a, b) => ordem(a) - ordem(b));
   const chips = [
      tipo && {
         key: "tipo",
         label: `Tipo: ${tipo}`,
         onRemove: () => mudar({ tipo: "" }),
      },
      func && {
         key: "func",
         label: `Função: ${label(func)}`,
         onRemove: () => mudar({ func: "" }),
      },
   ].filter(Boolean) as { key: string; label: string; onRemove: () => void }[];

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
         filtros={
            todos?.length !== 0 &&
            (todos || !consulta.isError) && (
               <ListFilters
                  className="rounded border border-slate-200 bg-white shadow-sm"
                  busca={{
                     label: BUSCA,
                     placeholder: "Código ou descrição",
                     value: busca,
                     onChange: (busca) => mudar({ busca }),
                  }}
                  chips={chips}
                  onClear={limpar}
                  resultado={
                     lista
                        ? `Ver ${contar(lista.length, TERMO)}`
                        : "Ver subprogramas"
                  }
               >
                  <div className="md:w-44">
                     <NativeSelect
                        aria-label="Tipo"
                        value={tipo}
                        onChange={(e) => mudar({ tipo: e.target.value })}
                     >
                        <option value="">Todos os tipos</option>
                        {tipos.map((t) => (
                           <option key={t}>{t}</option>
                        ))}
                     </NativeSelect>
                  </div>
                  <div className="md:w-44">
                     <NativeSelect
                        aria-label="Função"
                        value={func}
                        onChange={(e) => mudar({ func: e.target.value })}
                     >
                        <option value="">Todas as funções</option>
                        {funcs.map((f) => (
                           <option key={f} value={f}>
                              {label(f)}
                           </option>
                        ))}
                     </NativeSelect>
                  </div>
               </ListFilters>
            )
         }
         grupos={{
            de: (s) => TIPOS_SUBPROGRAMA.indexOf(s.tipo),
            titulo: (i) => (
               <>
                  {TIPOS_SUBPROGRAMA[i]}{" "}
                  <span className="font-normal text-slate-600">
                     {
                        lista?.filter((s) => s.tipo === TIPOS_SUBPROGRAMA[i])
                           .length
                     }
                  </span>
               </>
            ),
         }}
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
               celula: ({ descricao, observacoes }) => (
                  <>
                     <span
                        className="block truncate font-medium text-slate-800"
                        title={descricao}
                     >
                        {descricao}
                     </span>
                     {observacoes && (
                        <span
                           className="block truncate text-slate-500"
                           title={observacoes}
                        >
                           {observacoes}
                        </span>
                     )}
                  </>
               ),
            },
            {
               label: "Função",
               className: "whitespace-nowrap",
               esqueleto: "h-5 w-11",
               celula: (s) => <FuncBadge func={s.func} />,
            },
         ]}
         linha={(s) => (
            <span className="min-w-0 flex-1 space-y-0.5 text-xs">
               <span className="flex items-center gap-2">
                  <Codigo s={s} />
                  <span className="ml-auto flex">
                     <FuncBadge func={s.func} />
                  </span>
               </span>
               <span className="block wrap-anywhere text-slate-700">
                  {s.descricao}
               </span>
               {s.observacoes && (
                  <span className="block wrap-anywhere whitespace-pre-line text-slate-500">
                     {s.observacoes}
                  </span>
               )}
            </span>
         )}
         linhasNoCelular={2}
         novoEmDestaque
         novo={podeCriar ? "Novo subprograma" : undefined}
         vazio={
            temFiltro && todos?.length
               ? {
                    title: "Nenhum subprograma para esse filtro",
                    description: "Ajuste a busca, o tipo ou a função.",
                    action: (
                       <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                             // O botão sai da tela: o foco vai para a busca.
                             document
                                .querySelector<HTMLElement>(
                                   `input[aria-label="${BUSCA}"]`
                                )
                                ?.focus();
                             limpar();
                          }}
                       >
                          Limpar filtros
                       </Button>
                    ),
                 }
               : {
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
