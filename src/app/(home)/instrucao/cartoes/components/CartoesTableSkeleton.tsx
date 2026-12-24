// Skeleton que espelha CartoesTable (mesmos componentes Flowbite e classes de
// célula), para zero layout-shift quando os dados chegam.

import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
} from "flowbite-react";

// Seis documentos depois da coluna Militar: PTAI, TAI S, TAI S1, CVI, ESP, ING.
const DOCS = [0, 1, 2, 3, 4, 5] as const;
// Larguras fixas do nome (nunca `Math.random()`: flicker e hidratação).
const NOMES = ["w-40", "w-32", "w-44", "w-36"] as const;

export default function CartoesTableSkeleton({ rows = 8 }: { rows?: number }) {
   return (
      <div role="status" className="overflow-x-auto">
         <span className="sr-only">Carregando cartões dos pilotos…</span>
         <Table aria-hidden theme={{ root: { base: "text-xs" } }}>
            <TableHead className="border-b border-slate-200 bg-gray-50 text-xs text-gray-700 uppercase">
               <TableRow>
                  <TableHeadCell className="w-1 p-0" />
                  <TableHeadCell className="px-4 py-2">
                     <div className="flex h-[24px] items-center">
                        <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
                     </div>
                  </TableHeadCell>
                  {DOCS.map((d) => (
                     <TableHeadCell key={d} className="px-2 py-2">
                        <div className="flex h-[24px] items-center justify-center">
                           <div className="h-3 w-12 animate-pulse rounded bg-slate-200" />
                        </div>
                     </TableHeadCell>
                  ))}
               </TableRow>
            </TableHead>
            <TableBody>
               {Array.from({ length: rows }).map((_, r) => (
                  <TableRow key={r} className="border-b border-slate-200">
                     <TableCell className="w-1 animate-pulse bg-slate-200 p-0">
                        <span aria-hidden className="block w-1" />
                     </TableCell>
                     {/* Nome numa linha: o botão real tem `min-h-[20px]`. */}
                     <TableCell className="w-1/4 max-w-0 px-4 py-2">
                        <div className="flex h-5.5 items-center">
                           <div
                              className={`h-4 max-w-full ${NOMES[r % NOMES.length]} animate-pulse rounded bg-slate-200`}
                           />
                        </div>
                     </TableCell>
                     {DOCS.map((d) => (
                        <TableCell
                           key={d}
                           className="px-2 py-2 whitespace-nowrap"
                        >
                           <div className="mx-auto flex h-4 w-17.5 items-center gap-1">
                              <div className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-slate-200" />
                              <div className="h-3 flex-1 animate-pulse rounded bg-slate-200" />
                           </div>
                        </TableCell>
                     ))}
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}
