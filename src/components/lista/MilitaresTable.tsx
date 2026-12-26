import type { ReactNode } from "react";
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
import { cn } from "@/lib/utils";
import type { CampoOrdem, ConfigLista } from "./listaValidades";
import { MilitarCell, MilitarRow, SelectAllHead } from "./MilitarRow";

export type Coluna<T, D extends string> = {
   label: string;
   /** Data pela qual a coluna ordena. */
   ordena?: D;
   /** Nome da coluna para leitor de tela, quando o rótulo se repete. */
   coluna?: string;
   className?: string;
   /** Largura do dado no esqueleto. */
   esqueleto: string;
   celula: (item: T) => ReactNode;
};

export type SelecaoLista<T> = {
   selected: number;
   total: number;
   foraDaPagina: number;
   onToggleAll: () => void;
   isSelected: (id: number) => boolean;
   onToggle: (item: T) => void;
};

/** Tabela de militares: seleção, militar, as colunas da tela e a seta que abre a
 *  janela. Sem `lista`, o esqueleto dela. */
export function MilitaresTable<T, D extends string>({
   lista,
   colunas,
   militar,
   selecao,
   ordem,
   onSort,
   onOpen,
}: {
   lista?: T[];
   colunas: Coluna<T, D>[];
   militar: ConfigLista<T, D, never>["militar"];
   /** Sem ela, a lista não tem caixas de seleção. */
   selecao?: SelecaoLista<T>;
   ordem: Ordenacao<CampoOrdem<D>> | null;
   onSort: (field: CampoOrdem<D>) => void;
   onOpen: (item: T) => void;
}) {
   const ordena = (field: CampoOrdem<D>) => ({
      direction: lista && ordem?.field === field ? ordem.direction : null,
      onSort: () => onSort(field),
   });
   return (
      <Table
         className={cn(
            // Com a barra lateral aberta, oito colunas só cabem com recuo menor.
            colunas.length > 7
               ? "[--cell-px:--spacing(1)] xl:[--cell-px:--spacing(1.5)] 2xl:[--cell-px:--spacing(3)]"
               : "[--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(3)] 2xl:[--cell-px:--spacing(5)]",
            !selecao && "[&_tr>:first-child]:pl-3 2xl:[&_tr>:first-child]:pl-5"
         )}
         // O cabeçalho fixo acompanha a rolagem da página.
         containerClassName="overflow-x-visible"
      >
         <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
            <TableRow>
               {selecao && (
                  <SelectAllHead selection={lista && selecao} onde="da lista" />
               )}
               <SortableHead label="Militar" {...ordena("militar")} />
               {colunas.map(({ label, coluna, className, ...c }, i) =>
                  c.ordena ? (
                     <SortableHead
                        key={i}
                        label={label}
                        coluna={coluna}
                        className={className}
                        {...ordena(c.ordena)}
                     />
                  ) : (
                     <TableHead key={i} className={className}>
                        {label}
                     </TableHead>
                  )
               )}
               <TableHead className="w-16">
                  <span className="sr-only">Ações</span>
               </TableHead>
            </TableRow>
         </TableHeader>
         <TableBody>
            {lista
               ? lista.map((item) => {
                    const { id, pg, nome, nomeCompleto } = militar(item);
                    return (
                       <MilitarRow
                          key={id}
                          militar={{ posto: { short: pg }, nome_guerra: nome }}
                          onOpen={() => onOpen(item)}
                          checked={selecao?.isSelected(id)}
                          onToggle={selecao && (() => selecao.onToggle(item))}
                       >
                          <MilitarCell
                             pg={pg}
                             nome={nome}
                             nomeCompleto={nomeCompleto}
                          />
                          {colunas.map(({ className, celula }, i) => (
                             <TableCell key={i} className={className}>
                                {celula(item)}
                             </TableCell>
                          ))}
                       </MilitarRow>
                    );
                 })
               : Array.from({ length: 15 }, (_, i) => (
                    <TableRow key={i}>
                       {selecao && (
                          <TableCell className="pr-0 pl-3 2xl:pl-5">
                             <Skeleton className="size-5" />
                          </TableCell>
                       )}
                       <TableCell>
                          <Skeleton className="h-3 w-32" />
                       </TableCell>
                       {colunas.map(({ esqueleto, className }, c) => (
                          <TableCell key={c} className={className}>
                             <Skeleton className={cn("h-3", esqueleto)} />
                          </TableCell>
                       ))}
                       <TableCell>
                          <Skeleton className="ml-auto size-[26px]" />
                       </TableCell>
                    </TableRow>
                 ))}
         </TableBody>
      </Table>
   );
}
