import { useState, type ReactNode } from "react";

import { FuncBadge } from "@/components/lista/FuncBadge";
import { ListFilters } from "@/components/lista/ListFilters";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import { nomeContem } from "@/utils/buscaNome";
import {
   TIPOS_SUBPROGRAMA,
   type Subprograma,
} from "services/routes/instrucao/subprogramas";
import { contar, type Termo } from "utils/plural";

/** O que as listas de subprogramas têm em comum: o cadastro e o PAOP. */

export const TERMO_SUBPROGRAMA: Termo = ["subprograma", "subprogramas"];
const SEM_FILTRO = { busca: "", tipo: "", func: "" };
const BUSCA = "Buscar por código ou descrição";

export const Codigo = ({ s }: { s: Subprograma }) => (
   <span className="font-mono font-bold whitespace-nowrap text-slate-900">
      {s.codigo}
   </span>
);

/** Célula da tabela: descrição e, embaixo, as observações. */
export const Descricao = ({ s }: { s: Subprograma }) => (
   <>
      <span
         className="block truncate font-medium text-slate-800"
         title={s.descricao}
      >
         {s.descricao}
      </span>
      {s.observacoes && (
         <span className="block truncate text-slate-500" title={s.observacoes}>
            {s.observacoes}
         </span>
      )}
   </>
);

/** Linha da lista no celular. `extra` vai antes da função. */
export const LinhaSubprograma = ({
   s,
   extra,
}: {
   s: Subprograma;
   extra?: ReactNode;
}) => (
   <span className="min-w-0 flex-1 space-y-0.5 text-xs">
      <span className="flex items-center gap-2">
         <Codigo s={s} />
         <span className="ml-auto flex items-center gap-3">
            {extra}
            <FuncBadge func={s.func} />
         </span>
      </span>
      <span className="block wrap-anywhere text-slate-700">{s.descricao}</span>
      {s.observacoes && (
         <span className="block wrap-anywhere whitespace-pre-line text-slate-500">
            {s.observacoes}
         </span>
      )}
   </span>
);

/** `grupos` da lista: por tipo, na ordem do catálogo, com a contagem. */
export function gruposPorTipo<T>(
   lista: T[] | undefined,
   de: (item: T) => Subprograma
) {
   return {
      de: (item: T) => TIPOS_SUBPROGRAMA.indexOf(de(item).tipo),
      titulo: (i: number) => (
         <>
            {TIPOS_SUBPROGRAMA[i]}{" "}
            <span className="font-normal text-slate-600">
               {
                  lista?.filter((x) => de(x).tipo === TIPOS_SUBPROGRAMA[i])
                     .length
               }
            </span>
         </>
      ),
   };
}

/**
 * Busca, tipo e função sobre uma lista que já veio inteira: o filtro é no
 * cliente. `falhou` (sem dado) tira os filtros da tela.
 */
export function useFiltroSubprogramas<T>(
   todos: T[] | undefined,
   de: (item: T) => Subprograma,
   falhou: boolean
) {
   const { label, ordem } = useFuncoes();
   const [filtro, setFiltro] = useState(SEM_FILTRO);
   const { busca, tipo, func } = filtro;
   const mudar = (parte: Partial<typeof SEM_FILTRO>) =>
      setFiltro({ ...filtro, ...parte });
   const limpar = () => setFiltro(SEM_FILTRO);

   const subprogramas = todos?.map(de);
   const lista = todos?.filter((item) => {
      const s = de(item);
      return (
         (!tipo || s.tipo === tipo) &&
         (!func || s.func === func) &&
         nomeContem(busca, s.codigo, s.descricao)
      );
   });
   const temFiltro = Boolean(busca.trim() || tipo || func);

   // Só o que há na lista, mais a escolha atual, se ela deixou de existir.
   const tipos = TIPOS_SUBPROGRAMA.filter(
      (t) => t === tipo || subprogramas?.some((s) => s.tipo === t)
   );
   const funcs = [
      ...new Set([
         ...(subprogramas ?? []).map((s) => s.func),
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

   const barra = todos?.length !== 0 && (todos || !falhou) && (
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
               ? `Ver ${contar(lista.length, TERMO_SUBPROGRAMA)}`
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
   );

   /** Texto do vazio quando é o filtro que esconde tudo. */
   const semResultado =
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
         : undefined;

   return { lista, temFiltro, barra, semResultado };
}
