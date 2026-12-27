"use client";

import { HiOutlineUserGroup, HiOutlineSearch } from "react-icons/hi";

import { ListFilters } from "@/components/lista/ListFilters";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { NativeSelect } from "@/components/ui/native-select";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { focarAba } from "@/components/ui/tabs";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import type { SeboRow } from "services/routes/ops/operacoes";
import { nomeContem } from "@/utils/buscaNome";
import { minutesToTime } from "utils/dateHandler";
import { contar } from "utils/plural";
import { RODAPE } from "./operacaoUi";

export function SeboTabela({ rows }: { rows: SeboRow[] }) {
   return (
      <Table className="text-slate-700 [--cell-px:--spacing(2)] sm:[--cell-px:--spacing(3.5)]">
         <TableHeader>
            <TableRow>
               <TableHead>Tripulante</TableHead>
               <TableHead>Função</TableHead>
               <TableHead className="text-right">Etapas</TableHead>
               <TableHead className="text-right">Horas</TableHead>
            </TableRow>
         </TableHeader>
         <TableBody>
            {rows.map((s) => (
               <TableRow key={s.trip_id}>
                  <TableCell className="w-full max-w-0">
                     <span
                        className="block truncate font-bold text-slate-900 uppercase"
                        title={s.nome.toUpperCase()}
                     >
                        {s.nome}
                     </span>
                  </TableCell>
                  <TableCell className="uppercase">{s.func}</TableCell>
                  <TableCell className="text-right tabular-nums">
                     {s.etapas}
                  </TableCell>
                  <TableCell className="text-right font-bold text-slate-900 tabular-nums">
                     {minutesToTime(s.horas)}
                  </TableCell>
               </TableRow>
            ))}
         </TableBody>
      </Table>
   );
}

export interface FiltrosSebo {
   busca: string;
   func: string;
}

export function SeboAba({
   sebo,
   filtros,
   onFiltros,
}: {
   sebo: SeboRow[];
   filtros: FiltrosSebo;
   onFiltros: (filtros: FiltrosSebo) => void;
}) {
   const catalogo = useFuncoes();
   const { busca } = filtros;
   const limpar = () => onFiltros({ busca: "", func: "" });

   if (sebo.length === 0)
      return (
         <EmptyState
            embedded
            icon={HiOutlineUserGroup}
            title="Nenhuma tripulação registrada"
            description="O pau de sebo vem das etapas associadas."
         />
      );

   // As funções vêm do dado; a ordem, do catálogo da organização.
   const funcoes = Array.from(new Set(sebo.map((s) => s.func))).sort(
      (a, b) => catalogo.ordem(a) - catalogo.ordem(b)
   );
   // A opção pode sumir depois de gravar: sem ela, o filtro não vale.
   const func = funcoes.includes(filtros.func) ? filtros.func : "";
   const rows = sebo.filter(
      (s) => (!func || s.func === func) && nomeContem(busca, s.nome)
   );
   const total = contar(rows.length, ["tripulante", "tripulantes"]);

   return (
      <>
         <ListFilters
            busca={{
               label: "Buscar tripulante",
               placeholder: "Buscar tripulante",
               value: busca,
               onChange: (valor) => onFiltros({ ...filtros, busca: valor }),
            }}
            chips={
               func
                  ? [
                       {
                          key: "func",
                          label: func.toUpperCase(),
                          onRemove: () => onFiltros({ ...filtros, func: "" }),
                       },
                    ]
                  : []
            }
            onClear={limpar}
            resultado={`Ver ${total}`}
         >
            <div className="md:w-48">
               <NativeSelect
                  aria-label="Função"
                  value={func}
                  onChange={(e) =>
                     onFiltros({ ...filtros, func: e.target.value })
                  }
               >
                  <option value="">Todas as funções</option>
                  {funcoes.map((f) => (
                     <option key={f} value={f}>
                        {f.toUpperCase()} (
                        {sebo.filter((s) => s.func === f).length})
                     </option>
                  ))}
               </NativeSelect>
            </div>
         </ListFilters>
         {rows.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineSearch}
               title="Nenhum tripulante neste recorte"
               action={
                  <Button
                     variant="outline"
                     size="xs"
                     onClick={() => {
                        focarAba();
                        limpar();
                     }}
                  >
                     Limpar filtros
                  </Button>
               }
            />
         ) : (
            <SeboTabela rows={rows} />
         )}
         <div className={RODAPE}>
            <span>{total}</span>
            <span>
               Total{" "}
               <b className="text-slate-900">
                  {minutesToTime(rows.reduce((soma, s) => soma + s.horas, 0))}
               </b>
            </span>
         </div>
      </>
   );
}
