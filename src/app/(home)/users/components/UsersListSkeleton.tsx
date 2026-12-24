/**
 * Skeleton da listagem de usuários. Espelha o UserTable (desktop, 10 colunas)
 * e os UserCard (mobile) 1:1 para zero layout-shift na troca skeleton →
 * conteúdo. Contagem de linhas fixa (estável, sem flicker).
 */

import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
} from "flowbite-react";

const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`h-6.5 rounded bg-slate-200 ${className}`} />
);

// Larguras das barras medidas no texto real (12px): barra mais larga que o
// conteúdo alarga a coluna e faz o esqueleto rolar por dentro em 1024px.
function DesktopRow() {
   return (
      <TableRow>
         <TableCell className="px-3">
            <Bar className="size-5" />
         </TableCell>
         <TableCell>
            <Bar className="w-5" />
         </TableCell>
         <TableCell>
            <Bar className="w-9" />
         </TableCell>
         <TableCell>
            <Bar className="w-12" />
         </TableCell>
         <TableCell>
            <Bar className="w-24" />
         </TableCell>
         {/* Elástica como a da tabela: fica com a sobra, sem alargar. */}
         <TableCell className="w-full max-w-0">
            <Bar className="w-40 max-w-full" />
         </TableCell>
         <TableCell>
            <Bar className="mx-auto w-14.5" />
         </TableCell>
         <TableCell>
            <Bar className="mx-auto w-10.5" />
         </TableCell>
         <TableCell>
            <Bar className="mx-auto w-12" />
         </TableCell>
         <TableCell>
            <Bar className="mx-auto w-10.5 bg-slate-100" />
         </TableCell>
         <TableCell>
            <Bar className="ml-auto w-6.5 bg-slate-100" />
         </TableCell>
      </TableRow>
   );
}

function MobileCard() {
   return (
      // As alturas em px vem da MEDIDA do card real (nome 20 + completo 16;
      // rotulo 15 + valor 16): o contorno das barras pode ser mais magro que a
      // linha de texto, mas a CAIXA tem de ter a altura exata, senao a lista
      // salta quando os dados chegam.
      <div className="rounded border border-slate-200 bg-white p-2.5 shadow-sm">
         <div className="flex items-center gap-2.5">
            <div className="size-9 shrink-0 rounded-full bg-slate-200" />
            <div className="flex h-9 min-w-0 flex-1 flex-col justify-center gap-1">
               <div className="h-3.5 w-24 rounded bg-slate-200" />
               <div className="h-2.5 w-40 rounded bg-slate-100" />
            </div>
            <div className="size-4 shrink-0 rounded bg-slate-100" />
         </div>
         <div className="mt-2 grid grid-cols-3 gap-3 border-t border-slate-100 pt-2">
            {Array.from({ length: 3 }).map((_, i) => (
               <div
                  key={i}
                  className="flex h-[31px] flex-col justify-center gap-1"
               >
                  <div className="h-2.5 w-10 rounded bg-slate-100" />
                  <div className="h-3 w-14 rounded bg-slate-200" />
               </div>
            ))}
         </div>
      </div>
   );
}

export function UsersListSkeleton({ rows = 8 }: { rows?: number }) {
   return (
      <div role="status" className="animate-pulse">
         <span className="sr-only">Carregando usuários…</span>
         {/* Desktop — mesma moldura e colunas do UserTable */}
         <div aria-hidden className="hidden min-h-100 overflow-x-auto lg:block">
            <Table
               className="text-xs"
               theme={{
                  body: { cell: { base: "px-1.5 py-1 xl:px-2.5 2xl:px-4" } },
                  head: {
                     cell: {
                        base: "bg-gray-50 px-1.5 xl:px-2.5 2xl:px-4",
                     },
                  },
               }}
            >
               <TableHead>
                  <TableRow>
                     <TableHeadCell className="w-10 px-3">
                        <span className="sr-only">Seleção</span>
                     </TableHeadCell>
                     <TableHeadCell className="whitespace-nowrap">
                        P/G
                     </TableHeadCell>
                     <TableHeadCell className="whitespace-nowrap">
                        Quadro
                     </TableHeadCell>
                     <TableHeadCell className="whitespace-nowrap">
                        Especialidade
                     </TableHeadCell>
                     <TableHeadCell className="whitespace-nowrap">
                        Nome de Guerra
                     </TableHeadCell>
                     <TableHeadCell className="whitespace-nowrap">
                        Nome Completo
                     </TableHeadCell>
                     <TableHeadCell className="text-center whitespace-nowrap">
                        SARAM
                     </TableHeadCell>
                     <TableHeadCell className="text-center whitespace-nowrap">
                        ID
                     </TableHeadCell>
                     <TableHeadCell className="text-center whitespace-nowrap">
                        Unidade
                     </TableHeadCell>
                     <TableHeadCell className="text-center whitespace-nowrap">
                        Status
                     </TableHeadCell>
                     <TableHeadCell>
                        <span className="sr-only">Ações</span>
                     </TableHeadCell>
                  </TableRow>
               </TableHead>
               <TableBody className="divide-y divide-slate-100">
                  {Array.from({ length: rows }).map((_, i) => (
                     <DesktopRow key={i} />
                  ))}
               </TableBody>
            </Table>
         </div>

         {/* Mobile — mesma moldura dos UserCard */}
         <div aria-hidden className="space-y-2 p-2 lg:hidden">
            {Array.from({ length: 4 }).map((_, i) => (
               <MobileCard key={i} />
            ))}
         </div>
      </div>
   );
}
