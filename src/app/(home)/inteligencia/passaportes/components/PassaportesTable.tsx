import type { ComponentProps } from "react";
import { MilitarRow, SelectAllHead } from "@/components/lista/MilitarRow";
import { Skeleton } from "@/components/ui/Skeleton";
import {
   SortableHead,
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import type { Ordenacao, SortField } from "../types";
import { Numero, Situacao, Validade } from "./celulas";

const TABELA =
   "[--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(3)] 2xl:[--cell-px:--spacing(5)]";
const DIVISA = "border-l border-slate-100";

function Cabecalho({
   selection,
   ordem = null,
   onSort = () => {},
}: ComponentProps<typeof SelectAllHead> & {
   ordem?: Ordenacao | null;
   onSort?: (field: SortField) => void;
}) {
   const ordena = (field: SortField) => ({
      direction: ordem?.field === field ? ordem.direction : null,
      onSort: () => onSort(field),
   });
   return (
      <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
         <TableRow>
            <SelectAllHead selection={selection} onde="da lista" />
            <SortableHead label="Militar" {...ordena("militar")} />
            <TableHead>Status</TableHead>
            <TableHead className={DIVISA}>Nº passaporte</TableHead>
            <SortableHead
               label="Validade"
               coluna="Validade do passaporte"
               {...ordena("validade_passaporte")}
            />
            <TableHead className={DIVISA}>Nº visto</TableHead>
            <SortableHead
               label="Validade"
               coluna="Validade do visto"
               {...ordena("validade_visa")}
            />
            <TableHead className="w-16">
               <span className="sr-only">Ações</span>
            </TableHead>
         </TableRow>
      </TableHeader>
   );
}

export function PassaportesTable({
   lista,
   isSelected,
   onToggle,
   onOpen,
   ...cabecalho
}: ComponentProps<typeof Cabecalho> & {
   lista: TripPassaporteOut[];
   isSelected: (id: number) => boolean;
   onToggle: (item: TripPassaporteOut) => void;
   onOpen: (item: TripPassaporteOut) => void;
}) {
   return (
      // `overflow-x-visible`: o cabeçalho fixo acompanha a rolagem da página.
      <Table className={TABELA} containerClassName="overflow-x-visible">
         <Cabecalho {...cabecalho} />
         <TableBody>
            {lista.map((item) => {
               const doc = item.passaporte;
               return (
                  <MilitarRow
                     key={item.trip_id}
                     militar={{
                        posto: { short: item.p_g },
                        nome_guerra: item.nome_guerra,
                     }}
                     onOpen={() => onOpen(item)}
                     checked={isSelected(item.trip_id)}
                     onToggle={() => onToggle(item)}
                  >
                     <TableCell>
                        <span
                           className="flex max-w-40 gap-2 xl:max-w-56"
                           title={item.nome_completo ?? undefined}
                        >
                           <span className="w-6 shrink-0 font-medium text-slate-600 uppercase">
                              {item.p_g}
                           </span>
                           <span className="truncate font-medium text-slate-800 capitalize">
                              {item.nome_guerra}
                           </span>
                        </span>
                     </TableCell>
                     <TableCell>
                        <Situacao status={doc?.status_passaporte} />
                     </TableCell>
                     <TableCell className={DIVISA}>
                        <Numero
                           numero={doc?.passaporte}
                           url={doc?.passaporte_url}
                        />
                     </TableCell>
                     <TableCell className="whitespace-nowrap">
                        <Validade data={doc?.validade_passaporte} />
                     </TableCell>
                     <TableCell className={DIVISA}>
                        <Numero numero={doc?.visa} url={doc?.visa_url} />
                     </TableCell>
                     <TableCell className="whitespace-nowrap">
                        <Validade data={doc?.validade_visa} />
                     </TableCell>
                  </MilitarRow>
               );
            })}
         </TableBody>
      </Table>
   );
}

export function PassaportesTableSkeleton({ rows }: { rows: number }) {
   return (
      <Table className={TABELA} containerClassName="overflow-x-visible">
         <Cabecalho />
         <TableBody>
            {Array.from({ length: rows }, (_, i) => (
               <TableRow key={i}>
                  <TableCell className="pr-0 pl-3 2xl:pl-5">
                     <Skeleton className="size-5" />
                  </TableCell>
                  {["w-32", "w-28", "w-20", "w-20", "w-20", "w-20"].map(
                     (largura, c) => (
                        <TableCell key={c}>
                           <Skeleton className={`h-3 ${largura}`} />
                        </TableCell>
                     )
                  )}
                  <TableCell>
                     <Skeleton className="ml-auto size-[26px]" />
                  </TableCell>
               </TableRow>
            ))}
         </TableBody>
      </Table>
   );
}
