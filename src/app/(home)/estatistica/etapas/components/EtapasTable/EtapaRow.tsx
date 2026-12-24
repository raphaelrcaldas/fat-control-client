"use client";

import { memo, useMemo } from "react";
import clsx from "clsx";
import { HiEye, HiPencilAlt } from "react-icons/hi";
import { FUNC_BORDO_ORDER } from "@/constants/tripulantes/funcoes";
import { useFuncoes } from "@/hooks/queries";
import { Button, Checkbox, TableCell, TableRow } from "flowbite-react";
import {
   isoDateToString,
   isoDateToShort,
   formatTime,
   minutesToTime,
} from "@/../utils/dateHandler";
import type {
   TripEtapaItem,
   OIEtapaItem,
} from "services/routes/estatistica/etapas";
import { PermBased } from "@/app/(home)/hooks/usePermBased";

// Tons 700/600: os 500 reprovam contraste AA sobre as linhas tingidas
// (bg-amber-50/bg-emerald-50 de pendência SAGEM/Parte 1)
const REG_COLOR: Record<string, string> = {
   d: "text-amber-700",
   n: "text-indigo-600",
   v: "text-emerald-700",
};

export interface EtapaRowProps {
   id: number;
   data: string;
   origem: string;
   destino: string;
   dep: string;
   arr: string;
   tvoo: number;
   anv: string;
   pousos: number;
   sagem: boolean;
   parte1: boolean;
   oi_etapas: OIEtapaItem[];
   tripulantes: TripEtapaItem[];
   checked: boolean;
   onToggleEtapa: (id: number) => void;
   onDetailEtapa: (id: number) => void;
   onEditEtapa: (id: number) => void;
}

export const EtapaRow = memo(function EtapaRow({
   id,
   data,
   origem,
   destino,
   dep,
   arr,
   tvoo,
   anv,
   pousos,
   oi_etapas,
   tripulantes,
   sagem,
   parte1,
   checked,
   onToggleEtapa,
   onDetailEtapa,
   onEditEtapa,
}: EtapaRowProps) {
   const { codigos, colors: funcColors } = useFuncoes();

   const tripBadges = useMemo(() => {
      // Funções na ordem da unidade; as fora do catálogo (dado histórico)
      // entram no fim para não sumir da linha.
      const ordenadas = [
         ...codigos,
         ...tripulantes.map((t) => t.func).filter((f) => !codigos.includes(f)),
      ];

      return Array.from(new Set(ordenadas)).flatMap((func) => {
         const members = tripulantes
            .filter((t) => t.func === func)
            .sort(
               (a, b) =>
                  (FUNC_BORDO_ORDER[a.func_bordo] ?? 50) -
                  (FUNC_BORDO_ORDER[b.func_bordo] ?? 50)
            );
         if (members.length === 0) return [];
         const colors = funcColors(func);

         return members.map((m) => (
            <span
               key={`${func}-${m.trig}`}
               className={clsx(
                  "rounded border border-current/20 px-1.25 py-0 font-mono text-xs font-semibold uppercase",
                  colors.badge
               )}
               title={`[${m.func_bordo}]  ${m.p_g} ${m.nome_guerra}`.toUpperCase()}
            >
               {m.trig}
            </span>
         ));
      });
   }, [tripulantes, codigos, funcColors]);

   const oiList = useMemo(() => {
      if (oi_etapas.length === 0)
         return <span className="text-gray-300">&mdash;</span>;
      return (
         <ul>
            {oi_etapas.map((oi, i) => (
               <li
                  key={`${oi.esf_aer_id}-${oi.tipo_missao_id}-${oi.reg}-${i}`}
                  className="flex items-center justify-center gap-1.5 text-xs font-medium"
               >
                  <span
                     title={oi.esf_aer}
                     className={clsx(
                        "w-48 truncate",
                        oi.esf_aer.includes("COMAE")
                           ? "text-blue-700"
                           : oi.esf_aer.includes("COMPREP")
                             ? "text-amber-700"
                             : "text-gray-600"
                     )}
                  >
                     {oi.esf_aer}
                  </span>
                  <span className="text-gray-300">|</span>
                  <span
                     className={clsx(
                        "flex items-center justify-center gap-0.5 font-mono",
                        REG_COLOR[oi.reg] ?? "text-gray-500"
                     )}
                  >
                     {minutesToTime(oi.tvoo)}
                  </span>
                  <span className="text-gray-300">|</span>
                  <span className="font-mono uppercase">
                     {oi.tipo_missao_cod}
                  </span>
               </li>
            ))}
         </ul>
      );
   }, [oi_etapas]);

   return (
      <TableRow
         className={clsx(
            "hover:bg-white/40",
            !sagem
               ? "bg-amber-50 hover:bg-amber-100"
               : !parte1 && "bg-emerald-50 hover:bg-emerald-100"
         )}
      >
         {/* px-0 + caixa w-9 ancorada à esquerda: em `table-layout: auto` o
             `w-9` da célula é só preferência — sobrando espaço, o navegador
             estica a coluna e um checkbox centrado escorrega para a direita,
             saindo do eixo dos checkboxes de missão/página. Com a caixa flush
             à esquerda o eixo fica fixo em 18px. A folga de 8px à esquerda
             comporta o anel de foco (4px), que o `overflow-x-auto` cortava. */}
         <TableCell className="w-9 px-0">
            <div className="flex w-9 items-center justify-center">
               {/* Checkbox de 20px (o do tema), abaixo do piso de 24px do
                   WCAG — densidade priorizada nesta lista densa. */}
               <Checkbox
                  color="primary"
                  checked={checked}
                  onChange={() => onToggleEtapa(id)}
                  aria-label={`Selecionar etapa ${origem}-${destino} de ${isoDateToString(data)}`}
                  className="cursor-pointer"
               />
            </div>
         </TableCell>
         <TableCell className="w-10 font-mono text-slate-500 sm:w-18">
            <span className="sm:hidden">{isoDateToShort(data)}</span>
            <span className="hidden sm:inline">{isoDateToString(data)}</span>
         </TableCell>
         <TableCell className="w-10 font-mono font-bold text-slate-800 uppercase sm:w-12">
            {origem}
         </TableCell>
         <TableCell className="w-10 font-mono font-bold text-slate-800 uppercase sm:w-12">
            {destino}
         </TableCell>
         <TableCell className="w-11 font-mono text-slate-600 sm:w-14">
            {formatTime(dep)}
         </TableCell>
         <TableCell className="w-11 font-mono text-slate-600 sm:w-14">
            {formatTime(arr)}
         </TableCell>
         <TableCell className="w-11 font-mono text-slate-900 sm:w-14">
            {minutesToTime(tvoo)}
         </TableCell>
         <TableCell className="hidden w-12 font-mono text-slate-700 sm:table-cell">
            {anv}
         </TableCell>
         <TableCell className="hidden w-5 font-mono text-slate-400 sm:table-cell">
            {pousos > 1 ? pousos : null}
         </TableCell>
         <TableCell className="hidden w-68 md:table-cell">{oiList}</TableCell>
         {/* `lg` considera a viewport inteira, inclusive a sidebar. Sem um
             piso, o table-layout auto comprime esta coluna até a largura de
             um badge e transforma a tripulação numa torre vertical. O wrapper
             da tabela já oferece overflow-x para a largura excedente. */}
         <TableCell className="hidden min-w-32 lg:table-cell">
            {tripBadges.length > 0 ? (
               <div className="flex flex-wrap items-center gap-0.5">
                  {tripBadges}
               </div>
            ) : (
               <span className="text-gray-300">&mdash;</span>
            )}
         </TableCell>
         <TableCell className="w-9 pr-1 pl-0.5 sm:w-10 sm:px-1.5">
            <div className="flex items-center gap-0.5">
               <Button
                  size="xs"
                  color="light"
                  onClick={() => onDetailEtapa(id)}
                  title="Detalhes da etapa"
                  aria-label="Detalhes da etapa"
                  className="h-7 min-h-0 min-w-0 p-1 sm:p-1.25"
               >
                  <HiEye className="size-3.5" />
               </Button>
               {/* Editar etapa existente = `update` no backend (PUT
                   /estatistica/etapas/:id, dependencies=[UpdateEtapa]).
                   Pedir `create` aqui mostraria o lapis a quem so pode
                   criar, e o 403 so apareceria no salvar. */}
               <PermBased resource="estatistica.etapas" requiredPerm="update">
                  <Button
                     size="xs"
                     color="light"
                     onClick={() => onEditEtapa(id)}
                     title="Editar etapa"
                     aria-label="Editar etapa"
                     className="h-7 min-h-0 min-w-0 p-1 sm:p-1.25"
                  >
                     <HiPencilAlt className="size-3.5" />
                  </Button>
               </PermBased>
            </div>
         </TableCell>
      </TableRow>
   );
});
