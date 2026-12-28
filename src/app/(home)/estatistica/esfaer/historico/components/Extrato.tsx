import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { TbPhotoDown } from "react-icons/tb";
import {
   formatDateFull,
   formatDiaSemana,
   minutesToTime,
   nowDateTimeBR,
   todayIso,
} from "@/../utils/dateHandler";
import { Button } from "@/components/ui/button";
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
import type { HistPrograma } from "services/routes/estatistica/esfAer";
import { useDomScreenshot } from "../../hooks/useDomScreenshot";
import { formatSignedMinutes } from "../../utils";
import { montarExtrato } from "../utils";

export function Extrato({
   ano,
   programas,
   marcados,
}: {
   ano: number;
   /** Só os marcados. */
   programas: HistPrograma[];
   marcados: Map<number, string>;
}) {
   const ref = useRef<HTMLElement>(null);
   const { capture, isCapturing } = useDomScreenshot();
   // Preenchido só durante a captura: liga o título da imagem e solta as
   // linhas fixas.
   const [emitidoEm, setEmitidoEm] = useState<string | null>(null);

   const dias = montarExtrato(programas);
   const mudancas = dias
      .flatMap((d) => d.linhas)
      .filter((l) => l.antes !== null).length;
   const resumo = `(${programas.length} ${
      programas.length === 1 ? "esforço" : "esforços"
   }, ${mudancas} ${mudancas === 1 ? "mudança" : "mudanças"})`;

   const baixar = async () => {
      flushSync(() => setEmitidoEm(nowDateTimeBR()));
      await capture(ref.current, `esfaer-extrato-${ano}-${todayIso()}.png`);
      setEmitidoEm(null);
   };

   // Fixos no topo da área que rola (o `main`, que tem 4px/8px de recuo), com
   // 1px de sobreposição: em posição fracionária sobrava fresta.
   const fixo = !emitidoEm && "sticky";

   return (
      <section
         ref={ref}
         aria-label="Extrato"
         className="rounded border border-slate-200 bg-white shadow-sm lg:col-start-1"
      >
         <header className="flex min-h-13 items-center justify-between gap-3 px-3.5 py-2">
            <h2 className="text-sm font-semibold text-slate-900">
               {emitidoEm ? `Extrato de alocações · ${ano}` : "Extrato"}{" "}
               {programas.length > 0 && (
                  <span className="text-xs font-normal text-slate-600">
                     {resumo}
                  </span>
               )}
            </h2>
            <div className="flex items-center gap-3">
               {emitidoEm && (
                  <p className="text-xs whitespace-nowrap text-slate-600">
                     Emitido em {emitidoEm}
                  </p>
               )}
               {/* Continua montado durante a captura, para não perder o foco. */}
               {programas.length > 0 && (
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
                        data-fora-da-imagem
                        onClick={baixar}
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
            </div>
         </header>

         {programas.length === 0 ? (
            <p className="px-3.5 pb-3 text-xs text-slate-600">
               Marque esforços na lista para ver as mudanças deles.
            </p>
         ) : (
            <Table
               containerClassName="overflow-visible"
               // `border-separate`: a borda acompanha a célula fixa.
               className="border-separate border-spacing-0 text-right text-slate-700 tabular-nums [--cell-px:--spacing(2)] sm:[--cell-px:--spacing(3.5)] [&_tbody_td]:border-b [&_tbody_td]:border-b-slate-100 [&_tbody_th]:border-b [&_tbody_th]:border-b-slate-100"
            >
               <TableHeader>
                  <TableRow>
                     {["Esforço", "Antes", "Depois", "Variação"].map((t, i) => (
                        <TableHead
                           key={t}
                           scope="col"
                           className={cn(
                              "h-8 border-y border-slate-200 py-0",
                              i === 0 && "w-full text-left",
                              fixo,
                              "-top-[5px] z-20 md:-top-[9px]"
                           )}
                        >
                           {t}
                        </TableHead>
                     ))}
                  </TableRow>
               </TableHeader>
               {dias.map((dia) => (
                  <TableBody key={dia.data}>
                     <TableRow>
                        <th
                           scope="rowgroup"
                           colSpan={4}
                           className={cn(
                              "bg-slate-100 px-[var(--cell-px)] py-1.5 text-left font-semibold text-slate-900",
                              fixo,
                              "top-[26px] z-10 md:top-[22px]"
                           )}
                        >
                           {formatDateFull(dia.data)}{" "}
                           <span className="font-normal text-slate-600">
                              {formatDiaSemana(dia.data)
                                 .slice(0, 3)
                                 .toLowerCase()}
                           </span>
                        </th>
                     </TableRow>
                     {dia.linhas.map(
                        ({ programa, antes, depois, etiqueta }) => (
                           <TableRow key={programa.esfaer_id}>
                              <th
                                 scope="row"
                                 className="px-[var(--cell-px)] py-2 text-left font-normal wrap-anywhere"
                              >
                                 <span
                                    aria-hidden
                                    className="mr-1.5 inline-block size-2 rounded-full"
                                    style={{
                                       backgroundColor: marcados.get(
                                          programa.esfaer_id
                                       ),
                                    }}
                                 />
                                 {programa.nome}
                                 {etiqueta && (
                                    <span className="ml-1.5 inline-block rounded bg-slate-200 px-1.5 whitespace-nowrap text-slate-700">
                                       {etiqueta}
                                    </span>
                                 )}
                              </th>
                              <TableCell>
                                 {antes === null ? "–" : minutesToTime(antes)}
                              </TableCell>
                              <TableCell className="font-semibold text-slate-900">
                                 {minutesToTime(depois)}
                              </TableCell>
                              <TableCell
                                 className={cn(
                                    "font-semibold whitespace-nowrap",
                                    antes !== null &&
                                       (depois > antes
                                          ? "text-green-800"
                                          : depois < antes && "text-red-800")
                                 )}
                              >
                                 {antes === null
                                    ? "–"
                                    : formatSignedMinutes(depois - antes)}
                              </TableCell>
                           </TableRow>
                        )
                     )}
                  </TableBody>
               ))}
            </Table>
         )}
      </section>
   );
}
