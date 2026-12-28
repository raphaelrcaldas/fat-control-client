import { useMemo, useRef } from "react";
import { TbPhotoDown } from "react-icons/tb";
import { minutesToTime, nowDateTimeBR, todayIso } from "@/../utils/dateHandler";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useDomScreenshot } from "../../hooks/useDomScreenshot";
import type { ResultadoImportacao } from "../../hooks/useEsfAerImport";
import { formatSignedMinutes, partesDaLinha } from "../../utils";

function Variacao({ de, para }: { de: number; para: number }) {
   return (
      <TableCell
         className={cn(
            "font-semibold whitespace-nowrap",
            para > de ? "text-green-800" : para < de && "text-red-800"
         )}
      >
         {formatSignedMinutes(para - de)}
      </TableCell>
   );
}

export function ImportResultModal({
   result,
   onClose,
}: {
   result: ResultadoImportacao | null;
   onClose: () => void;
}) {
   const imagemRef = useRef<HTMLDivElement>(null);
   const { capture, isCapturing } = useDomScreenshot();
   // Carimbo congelado por resultado importado.
   const dateStr = useMemo(() => (result ? nowDateTimeBR() : ""), [result]);
   const mudou = !!result && result.rows.length > 0;
   // Linha removida não veio na colagem: fica sem destaque.
   const nomes = new Map(
      result?.enviados.map((row) => {
         const partes = partesDaLinha(row);
         return [`${partes.prefixo} ${partes.destaque}`.trim(), partes];
      })
   );

   return (
      <Dialog open={!!result} onOpenChange={onClose}>
         <DialogContent size="2xl">
            <DialogHeader className="px-4 py-3 md:px-5">
               <DialogTitle>
                  Resultado da importação · {result?.ano_ref}
               </DialogTitle>
            </DialogHeader>
            <DialogBody className="p-2 text-xs">
               {result && (
                  <div ref={imagemRef} className="space-y-2 bg-white p-2">
                     {/* O título se repete para sair na imagem. */}
                     <p className="text-slate-600">
                        <span className="font-semibold text-slate-900">
                           Esforço aéreo · {result.ano_ref}
                        </span>
                        <br />
                        Verificado em {dateStr}
                     </p>
                     {!mudou ? (
                        <p role="status" className="text-slate-700">
                           As horas alocadas de {result.ano_ref} já estavam
                           atualizadas. Só os meses voados (SAGEM) foram
                           atualizados.
                        </p>
                     ) : (
                        <Table
                           containerClassName="overflow-visible rounded border border-slate-200"
                           className="text-right text-slate-700 tabular-nums [--cell-px:--spacing(2.5)]"
                        >
                           <TableHeader>
                              <TableRow>
                                 <TableHead scope="col" className="text-left">
                                    Esforço
                                 </TableHead>
                                 <TableHead scope="col">Antes</TableHead>
                                 <TableHead scope="col">Depois</TableHead>
                                 <TableHead scope="col">Variação</TableHead>
                              </TableRow>
                           </TableHeader>
                           <TableBody>
                              {result.rows.map((row, i) => {
                                 const partes = nomes.get(row.descricao);
                                 return (
                                    <TableRow key={i}>
                                       <th
                                          scope="row"
                                          className="px-2.5 py-2 text-left font-normal"
                                       >
                                          {partes ? (
                                             <>
                                                {partes.prefixo}{" "}
                                                <span className="font-medium text-slate-900">
                                                   {partes.destaque}
                                                </span>
                                             </>
                                          ) : (
                                             row.descricao
                                          )}
                                       </th>
                                       <TableCell>
                                          {row.antes === null
                                             ? "novo"
                                             : minutesToTime(row.antes)}
                                       </TableCell>
                                       <TableCell className="font-semibold">
                                          {row.depois === null
                                             ? "removido"
                                             : minutesToTime(row.depois)}
                                       </TableCell>
                                       <Variacao
                                          de={row.antes ?? 0}
                                          para={row.depois ?? 0}
                                       />
                                    </TableRow>
                                 );
                              })}
                              <TableRow className="bg-slate-200 font-bold text-slate-900">
                                 <th
                                    scope="row"
                                    className="px-2.5 py-2 text-left"
                                 >
                                    Total
                                 </th>
                                 <TableCell>
                                    {minutesToTime(result.total_antes)}
                                 </TableCell>
                                 <TableCell>
                                    {minutesToTime(result.total_depois)}
                                 </TableCell>
                                 <Variacao
                                    de={result.total_antes}
                                    para={result.total_depois}
                                 />
                              </TableRow>
                           </TableBody>
                        </Table>
                     )}
                  </div>
               )}
            </DialogBody>
            <DialogFooter className="justify-between px-4 max-md:*:flex-none md:px-5">
               {mudou && (
                  <Tooltip
                     content={isCapturing ? "Gerando imagem" : "Baixar imagem"}
                  >
                     <Button
                        variant="outline"
                        size="icon"
                        className="size-[34px]"
                        aria-label={
                           isCapturing ? "Gerando imagem" : "Baixar imagem"
                        }
                        onClick={() =>
                           capture(
                              imagemRef.current,
                              `esfaer-importacao-${result.ano_ref}-${todayIso()}.png`
                           )
                        }
                        disabled={isCapturing}
                        aria-busy={isCapturing}
                     >
                        {isCapturing ? (
                           <Spinner />
                        ) : (
                           <TbPhotoDown aria-hidden />
                        )}
                     </Button>
                  </Tooltip>
               )}
               <Button size="sm" className="ml-auto h-[34px]" onClick={onClose}>
                  Fechar
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
