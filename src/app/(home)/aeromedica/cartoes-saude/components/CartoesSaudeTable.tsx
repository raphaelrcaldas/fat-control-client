import type { ComponentProps } from "react";
import { HiPaperClip } from "react-icons/hi";
import {
   MilitarCell,
   MilitarRow,
   SelectAllHead,
} from "@/components/lista/MilitarRow";
import { Validade, Vazio } from "@/components/lista/Validade";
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
import type { Ordenacao } from "@/hooks/useOrdenacao";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { DOCS, type SortField } from "../types";

const TABELA =
   "[--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(3)] 2xl:[--cell-px:--spacing(5)]";

/** Há ata com a mesma validade do CEMAL. */
export const ClipeAta = () => (
   <HiPaperClip
      role="img"
      aria-label="Ata anexada"
      className="size-4 shrink-0 text-slate-500"
   />
);

function Cabecalho({
   selection,
   ordem = null,
   onSort = () => {},
}: ComponentProps<typeof SelectAllHead> & {
   ordem?: Ordenacao<SortField> | null;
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
            <TableHead>Prontuário</TableHead>
            <TableHead>Ata</TableHead>
            {DOCS.map((doc) => (
               <SortableHead
                  key={doc}
                  label={doc.toUpperCase()}
                  {...ordena(doc)}
               />
            ))}
            <TableHead className="w-16">
               <span className="sr-only">Ações</span>
            </TableHead>
         </TableRow>
      </TableHeader>
   );
}

export function CartoesSaudeTable({
   lista,
   isSelected,
   onToggle,
   onOpen,
   ...cabecalho
}: ComponentProps<typeof Cabecalho> & {
   lista: UserCartaoSaude[];
   isSelected: (id: number) => boolean;
   onToggle: (item: UserCartaoSaude) => void;
   onOpen: (item: UserCartaoSaude) => void;
}) {
   return (
      // `overflow-x-visible`: o cabeçalho fixo acompanha a rolagem da página.
      <Table className={TABELA} containerClassName="overflow-x-visible">
         <Cabecalho {...cabecalho} />
         <TableBody>
            {lista.map((item) => (
               <MilitarRow
                  key={item.user.id}
                  militar={item.user}
                  onOpen={() => onOpen(item)}
                  checked={isSelected(item.user.id)}
                  onToggle={() => onToggle(item)}
               >
                  <MilitarCell
                     pg={item.user.posto.short}
                     nome={item.user.nome_guerra}
                     nomeCompleto={item.user.nome_completo}
                  />
                  <TableCell className="text-slate-600 tabular-nums">
                     {item.cartao?.prontuario || <Vazio />}
                  </TableCell>
                  <TableCell>
                     {item.cemal_tem_ata ? <ClipeAta /> : <Vazio />}
                  </TableCell>
                  {DOCS.map((doc) => (
                     <TableCell key={doc} className="whitespace-nowrap">
                        <Validade data={item.cartao?.[doc]} />
                     </TableCell>
                  ))}
               </MilitarRow>
            ))}
         </TableBody>
      </Table>
   );
}

export function CartoesSaudeTableSkeleton({ rows }: { rows: number }) {
   return (
      <Table className={TABELA} containerClassName="overflow-x-visible">
         <Cabecalho />
         <TableBody>
            {Array.from({ length: rows }, (_, i) => (
               <TableRow key={i}>
                  <TableCell className="pr-0 pl-3 2xl:pl-5">
                     <Skeleton className="size-5" />
                  </TableCell>
                  {["w-32", "w-16", "w-4", "w-20", "w-20", "w-20"].map(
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
