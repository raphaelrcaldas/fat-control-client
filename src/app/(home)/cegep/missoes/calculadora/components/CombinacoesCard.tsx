"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { HiMinus, HiPlus, HiX } from "react-icons/hi";
import { postoGradRecords } from "@/constants/militar/postos";
import { SITUACAO_CONFIG } from "@/constants/cegep/situacoes";
import {
   MAX_QTD_MILITARES,
   SituacaoSimulacao,
} from "services/routes/cegep/missoes";
import { CombinacaoRow } from "../hooks/useSimulacao";

// Comissionado ('c') fica de fora da calculadora — planejamento rápido usa só
// diária e gratificação de representação.
const SIT_OPTIONS: { value: SituacaoSimulacao; label: string }[] = (
   ["d", "g"] as const
).map((v) => ({ value: v, label: SITUACAO_CONFIG[v].label }));

/** Colunas da linha do celular (e do cabeçalho dela): cabe em 360px. */
const LINHA_CELULAR =
   "grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto_auto] items-center gap-1";
const CAMPO_CELULAR = "py-1 pr-6 pl-1";

interface CombinacoesCardProps {
   combinacoes: CombinacaoRow[];
   setCombinacoes: React.Dispatch<React.SetStateAction<CombinacaoRow[]>>;
   /** Índices cujo par (p_g, sit) se repete em outra linha, do hook. */
   duplicateIdx: Set<number>;
}

export function CombinacoesCard({
   combinacoes,
   setCombinacoes,
   duplicateIdx,
}: CombinacoesCardProps) {
   function addRow() {
      const usedKeys = new Set(combinacoes.map((c) => `${c.p_g}|${c.sit}`));
      const firstFree = postoGradRecords
         .flatMap((pg) => SIT_OPTIONS.map((s) => `${pg.short}|${s.value}`))
         .find((key) => !usedKeys.has(key));
      const [p_g, sit] = (firstFree ?? `${postoGradRecords[0].short}|d`).split(
         "|"
      ) as [string, SituacaoSimulacao];
      setCombinacoes((prev) => [
         ...prev,
         { _key: crypto.randomUUID(), p_g, sit, qtd: 1 },
      ]);
   }

   function updateRow(index: number, patch: Partial<CombinacaoRow>) {
      setCombinacoes((prev) =>
         prev.map((c, i) => (i === index ? { ...c, ...patch } : c))
      );
   }

   function removeRow(index: number) {
      setCombinacoes((prev) => prev.filter((_, i) => i !== index));
   }

   return (
      <div className="rounded border border-slate-200 bg-white px-2 py-3 shadow-sm sm:px-3">
         <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
               Militares
            </p>
            <Button
               variant="ghost"
               size="xs"
               onClick={addRow}
               className="text-primary-600 hover:text-primary-700 -my-1 h-auto min-h-[24px] gap-1.5 px-2 font-semibold"
            >
               <HiPlus aria-hidden className="size-4" />
               adicionar
            </Button>
         </div>

         {/* Desktop/tablet largo: tabela densa (só a partir de md). */}
         {combinacoes.length > 0 && (
            <div className="hidden md:block">
               <Table className="[--cell-px:--spacing(2)]">
                  <TableHeader>
                     <TableRow>
                        <TableHead>Posto/Grad</TableHead>
                        <TableHead>Situação</TableHead>
                        <TableHead className="text-center">Qtd</TableHead>
                        <TableHead>
                           <span className="sr-only">Ações</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {combinacoes.map((c, idx) => {
                        const isDuplicate = duplicateIdx.has(idx);
                        return (
                           <TableRow key={c._key}>
                              <TableCell>
                                 <PostoGradSelect
                                    numero={idx + 1}
                                    value={c.p_g}
                                    isDuplicate={isDuplicate}
                                    onChange={(p_g) => updateRow(idx, { p_g })}
                                 />
                              </TableCell>
                              <TableCell>
                                 <SituacaoSelect
                                    numero={idx + 1}
                                    value={c.sit}
                                    isDuplicate={isDuplicate}
                                    onChange={(sit) => updateRow(idx, { sit })}
                                 />
                              </TableCell>
                              <TableCell>
                                 <QtdInput
                                    numero={idx + 1}
                                    qtd={c.qtd}
                                    onChange={(qtd) => updateRow(idx, { qtd })}
                                 />
                              </TableCell>
                              <TableCell className="text-center">
                                 <RemoveButton
                                    numero={idx + 1}
                                    onClick={() => removeRow(idx)}
                                 />
                              </TableCell>
                           </TableRow>
                        );
                     })}
                  </TableBody>
               </Table>
            </div>
         )}

         {/* Celular: um militar por linha. */}
         {combinacoes.length > 0 && (
            <div className="md:hidden">
               <div
                  aria-hidden
                  className={cn(
                     LINHA_CELULAR,
                     "pb-1 text-xs font-medium text-slate-600"
                  )}
               >
                  <span className="truncate">Posto/Grad</span>
                  <span className="truncate">Situação</span>
                  <span className="w-22 text-center">Qtd</span>
                  <span className="w-6" />
               </div>
               <ul className="divide-y divide-slate-100">
                  {combinacoes.map((c, idx) => {
                     const isDuplicate = duplicateIdx.has(idx);
                     return (
                        <li
                           key={c._key}
                           className={cn(LINHA_CELULAR, "py-1.5")}
                        >
                           <PostoGradSelect
                              numero={idx + 1}
                              value={c.p_g}
                              isDuplicate={isDuplicate}
                              onChange={(p_g) => updateRow(idx, { p_g })}
                              className={CAMPO_CELULAR}
                           />
                           <SituacaoSelect
                              numero={idx + 1}
                              value={c.sit}
                              isDuplicate={isDuplicate}
                              onChange={(sit) => updateRow(idx, { sit })}
                              className={CAMPO_CELULAR}
                           />
                           <QtdInput
                              compacto
                              numero={idx + 1}
                              qtd={c.qtd}
                              onChange={(qtd) => updateRow(idx, { qtd })}
                           />
                           <RemoveButton
                              numero={idx + 1}
                              onClick={() => removeRow(idx)}
                           />
                        </li>
                     );
                  })}
               </ul>
            </div>
         )}

         {duplicateIdx.size > 0 && (
            <p className="mt-2 text-xs text-red-600">
               Há combinações de Posto/Grad + Situação repetidas — ajuste antes
               de calcular.
            </p>
         )}
      </div>
   );
}

// Selects compartilhados entre tabela e linha do celular (nome acessível por
// linha via aria-label — o rótulo visual mora no cabeçalho).
function PostoGradSelect({
   numero,
   value,
   isDuplicate,
   onChange,
   className,
}: {
   numero: number;
   value: string;
   isDuplicate: boolean;
   onChange: (value: string) => void;
   className?: string;
}) {
   return (
      <NativeSelect
         className={className}
         value={value}
         aria-invalid={isDuplicate || undefined}
         aria-label={`Posto/graduação do militar ${numero}`}
         onChange={(e) => onChange(e.target.value)}
      >
         {postoGradRecords.map((pg) => (
            <option key={pg.short} value={pg.short}>
               {pg.mid}
            </option>
         ))}
      </NativeSelect>
   );
}

function SituacaoSelect({
   numero,
   value,
   isDuplicate,
   onChange,
   className,
}: {
   numero: number;
   value: SituacaoSimulacao;
   isDuplicate: boolean;
   onChange: (value: SituacaoSimulacao) => void;
   className?: string;
}) {
   return (
      <NativeSelect
         className={className}
         value={value}
         aria-invalid={isDuplicate || undefined}
         aria-label={`Situação do militar ${numero}`}
         onChange={(e) => onChange(e.target.value as SituacaoSimulacao)}
      >
         {SIT_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
               {s.label}
            </option>
         ))}
      </NativeSelect>
   );
}

function RemoveButton({
   numero,
   onClick,
}: {
   numero: number;
   onClick: () => void;
}) {
   return (
      <Button
         variant="ghost"
         size="icon"
         onClick={onClick}
         className="size-6 text-red-500 hover:bg-red-50 hover:text-red-600"
         title="Remover militar"
         aria-label={`Remover militar ${numero}`}
      >
         <HiX aria-hidden className="size-4" />
      </Button>
   );
}

/**
 * Input de quantidade da linha: digitação livre (estado local em string) com
 * commit clampado em [1, MAX_QTD_MILITARES] no blur/Enter — evita propagar
 * NaN ou valores fora do range enquanto o usuário ainda está digitando.
 */
function QtdInput({
   numero,
   qtd,
   onChange,
   compacto = false,
}: {
   numero: number;
   /** Linha do celular: botões de 24px. */
   compacto?: boolean;
   qtd: number;
   onChange: (qtd: number) => void;
}) {
   const [draft, setDraft] = useState<string | null>(null);

   function commit() {
      if (draft === null) return;
      const parsed = parseInt(draft, 10);
      const clamped = Number.isNaN(parsed)
         ? qtd
         : Math.min(MAX_QTD_MILITARES, Math.max(1, parsed));
      setDraft(null);
      if (clamped !== qtd) onChange(clamped);
   }

   const botao = compacto ? "size-6 p-0" : "size-8 p-0";

   return (
      <div
         className={cn(
            "flex items-center justify-center",
            compacto ? "gap-0.5" : "gap-1.5"
         )}
      >
         <Button
            variant="outline"
            size="icon"
            className={botao}
            disabled={qtd <= 1}
            onClick={() => onChange(Math.max(1, qtd - 1))}
            aria-label={`Diminuir quantidade do militar ${numero}`}
         >
            <HiMinus aria-hidden className="size-3" />
         </Button>
         <div className={compacto ? "w-9" : "w-14"}>
            <Input
               type="text"
               inputMode="numeric"
               className={cn("px-0.5 text-center", compacto && "py-1")}
               value={draft ?? String(qtd)}
               onChange={(e) => setDraft(e.target.value)}
               onBlur={commit}
               onKeyDown={(e) => {
                  if (e.key === "Enter") {
                     commit();
                     e.currentTarget.blur();
                  }
               }}
               aria-label={`Quantidade do militar ${numero}`}
            />
         </div>
         <Button
            variant="outline"
            size="icon"
            className={botao}
            disabled={qtd >= MAX_QTD_MILITARES}
            onClick={() => onChange(Math.min(MAX_QTD_MILITARES, qtd + 1))}
            aria-label={`Aumentar quantidade do militar ${numero}`}
         >
            <HiPlus aria-hidden className="size-3" />
         </Button>
      </div>
   );
}
