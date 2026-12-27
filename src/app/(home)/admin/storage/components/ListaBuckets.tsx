import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { BucketStats } from "services/routes/storage";
import { formatSize } from "utils/formatSize";
import { formatPercent, ordenarBuckets, rotuloBucket } from "../utils/buckets";

const SEM_LEITURA = <span className="text-amber-800">Sem leitura</span>;

/** Participação no uso total, e não na cota: quem ocupa o espaço. */
function Parte({
   bucket,
   percent,
   de,
   className,
}: {
   bucket: string;
   percent: number;
   de: string;
   className?: string;
}) {
   return (
      <div
         role="progressbar"
         aria-label={`Parte do bucket ${bucket} no uso ${de} do storage`}
         aria-valuenow={Number(percent.toFixed(1))}
         aria-valuemin={0}
         aria-valuemax={100}
         className={cn(
            "h-1.5 overflow-hidden rounded-full bg-slate-200",
            className
         )}
      >
         {/* Um bucket residual aparece como "quase nada", não como "nada". */}
         <div
            className="h-full bg-slate-500"
            style={{ width: percent > 0 ? `max(3px, ${percent}%)` : 0 }}
         />
      </div>
   );
}

export function ListaBuckets({
   buckets,
   total,
}: {
   buckets: BucketStats[];
   total: number;
}) {
   // Com bucket ilegível o denominador é o apurado, não o total.
   const de = buckets.some((b) => !b.readable) ? "apurado" : "total";
   const itens = ordenarBuckets(buckets).map((b) => {
      const rotulo = rotuloBucket(b.name);
      return {
         ...b,
         titulo: rotulo ?? b.name,
         slug: rotulo ? b.name : "módulo não identificado",
         percent: total > 0 ? (b.total_size / total) * 100 : 0,
         arquivos: b.total_objects.toLocaleString("pt-BR"),
      };
   });

   return (
      <div className="overflow-clip rounded border border-slate-200 bg-white text-xs shadow-sm">
         <ul className="divide-y divide-slate-100 md:hidden">
            {itens.map((b) => (
               <li key={b.name} className="space-y-1.5 px-3.5 py-2.5">
                  <div className="flex justify-between gap-3 font-semibold text-slate-900">
                     <span className="truncate" title={b.titulo}>
                        {b.titulo}
                     </span>
                     <span className="shrink-0 tabular-nums">
                        {b.readable ? formatSize(b.total_size) : SEM_LEITURA}
                     </span>
                  </div>
                  <div className="flex justify-between gap-3 text-slate-600">
                     <span className="truncate font-mono" title={b.slug}>
                        {b.slug}
                     </span>
                     {b.readable && (
                        <span className="shrink-0 tabular-nums">
                           {b.arquivos}{" "}
                           {b.total_objects === 1 ? "arquivo" : "arquivos"} ·{" "}
                           {formatPercent(b.percent)}
                        </span>
                     )}
                  </div>
                  {b.readable && (
                     <Parte bucket={b.name} percent={b.percent} de={de} />
                  )}
               </li>
            ))}
         </ul>

         <div className="hidden md:block">
            <Table className="[--cell-px:--spacing(3.5)]">
               <TableHeader>
                  <TableRow>
                     <TableHead>Bucket</TableHead>
                     <TableHead>Tamanho</TableHead>
                     <TableHead>Arquivos</TableHead>
                     <TableHead className="w-80">Parte do uso {de}</TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {itens.map((b) => (
                     <TableRow key={b.name}>
                        <TableCell className="text-slate-600">
                           <span className="mr-3 font-semibold text-slate-900">
                              {b.titulo}
                           </span>
                           <span className="font-mono">{b.slug}</span>
                        </TableCell>
                        <TableCell className="font-semibold whitespace-nowrap text-slate-900 tabular-nums">
                           {b.readable ? formatSize(b.total_size) : SEM_LEITURA}
                        </TableCell>
                        <TableCell className="tabular-nums">
                           {b.readable ? b.arquivos : "—"}
                        </TableCell>
                        <TableCell>
                           {b.readable ? (
                              <div className="flex items-center gap-2.5 tabular-nums">
                                 <Parte
                                    bucket={b.name}
                                    percent={b.percent}
                                    de={de}
                                    className="w-44"
                                 />
                                 {formatPercent(b.percent)}
                              </div>
                           ) : (
                              "—"
                           )}
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </div>
   );
}
