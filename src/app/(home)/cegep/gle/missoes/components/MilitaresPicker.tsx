"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { HiPlus, HiX } from "react-icons/hi";

import { SearchUser } from "@/app/(home)/users/components/searchUser";
import { Militar } from "@/components/lista/MilitarRow";
import { Button } from "@/components/ui/button";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { MilitarMissao } from "services/routes/cegep/gleMissoes";
import { formatarValorEmReais } from "utils/valorPorExtenso";

export interface MilitarSel {
   id: number;
   p_g: string;
   nome_guerra: string;
}

/**
 * Quem cumpriu a missão, com o soldo e o valor da última apuração salva.
 *
 * Todos recebem **o mesmo multiplicador**: a tripulação cumpre a missão junta,
 * e o que muda entre eles é o soldo do posto.
 */
export function MilitaresPicker({
   selecionados,
   apurados,
   onChange,
   podeSalvar,
   erro,
}: {
   selecionados: MilitarSel[];
   apurados?: MilitarMissao[];
   onChange: (militares: MilitarSel[]) => void;
   podeSalvar: boolean;
   erro?: string;
}) {
   const [buscando, setBuscando] = useState(false);
   const adicionarRef = useRef<HTMLButtonElement>(null);
   const cartaoRef = useRef<HTMLElement>(null);

   function tirar(id: number, indice: number) {
      flushSync(() => onChange(selecionados.filter((m) => m.id !== id)));
      const botoes =
         cartaoRef.current!.querySelectorAll<HTMLElement>("[data-remover]");
      (
         botoes[Math.min(indice, botoes.length - 1)] ?? adicionarRef.current
      )?.focus();
   }

   return (
      <section
         ref={cartaoRef}
         aria-labelledby="gle-militares"
         className="overflow-clip rounded border border-slate-200 bg-white shadow-sm"
      >
         <div className="flex items-center gap-2 border-b border-slate-200 px-3.5 py-2">
            <h2 id="gle-militares" className="text-sm font-bold text-slate-900">
               Militares
            </h2>
            <span className="text-xs text-slate-600">
               {selecionados.length}
            </span>
            {podeSalvar && (
               <Button
                  ref={adicionarRef}
                  variant="outline"
                  size="xs"
                  className="ml-auto"
                  aria-label="Adicionar militar"
                  aria-haspopup="dialog"
                  onClick={() => setBuscando(true)}
               >
                  <HiPlus aria-hidden />
                  Adicionar
               </Button>
            )}
         </div>

         {selecionados.length === 0 ? (
            <p className="px-3.5 py-5 text-center text-xs text-slate-600">
               Nenhum militar adicionado
            </p>
         ) : (
            <Table className="text-slate-700 [--cell-px:--spacing(3.5)]">
               <TableHeader>
                  <TableRow>
                     <TableHead>Militar</TableHead>
                     <TableHead className="text-right max-sm:hidden">
                        Soldo
                     </TableHead>
                     <TableHead className="text-right">Valor devido</TableHead>
                     {podeSalvar && (
                        <TableHead className="w-10">
                           <span className="sr-only">Remover</span>
                        </TableHead>
                     )}
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {selecionados.map((militar, i) => {
                     const apurado = apurados?.find(
                        (a) => a.user_id === militar.id
                     );
                     const soldo =
                        apurado && formatarValorEmReais(apurado.soldo);
                     const nome = `${militar.p_g.toUpperCase()} ${militar.nome_guerra}`;
                     return (
                        <TableRow key={militar.id}>
                           <TableCell className="w-full max-w-0">
                              <span
                                 className="block truncate font-bold text-slate-900"
                                 title={nome}
                              >
                                 <Militar user={militar} />
                              </span>
                              {soldo && (
                                 <span className="block truncate sm:hidden">
                                    Soldo {soldo}
                                 </span>
                              )}
                           </TableCell>
                           <TableCell className="text-right whitespace-nowrap tabular-nums max-sm:hidden">
                              {soldo ?? "—"}
                           </TableCell>
                           <TableCell className="text-right whitespace-nowrap tabular-nums">
                              {apurado ? (
                                 <span className="font-bold text-slate-900">
                                    {formatarValorEmReais(apurado.valor)}
                                 </span>
                              ) : (
                                 <span className="text-slate-600">
                                    ao salvar
                                 </span>
                              )}
                           </TableCell>
                           {podeSalvar && (
                              <TableCell className="text-right">
                                 <Button
                                    data-remover
                                    variant="outline"
                                    size="icon"
                                    className="size-6 text-slate-600"
                                    aria-label={`Remover ${nome}`}
                                    title={`Remover ${nome}`}
                                    onClick={() => tirar(militar.id, i)}
                                 >
                                    <HiX aria-hidden />
                                 </Button>
                              </TableCell>
                           )}
                        </TableRow>
                     );
                  })}
               </TableBody>
            </Table>
         )}
         {erro && (
            <p className="px-3.5 py-2 text-xs text-red-600" role="alert">
               {erro}
            </p>
         )}

         <SearchUser
            show={buscando}
            setShow={setBuscando}
            userIdsIgnr={selecionados.map((m) => m.id)}
            setUser={({ id, p_g, nome_guerra }) => {
               if (selecionados.some((m) => m.id === id)) return;
               onChange([...selecionados, { id, p_g, nome_guerra }]);
            }}
         />
      </section>
   );
}
