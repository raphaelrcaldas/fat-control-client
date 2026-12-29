"use client";

import { memo, useMemo, useRef, type MouseEvent as CliqueReact } from "react";
import Link from "next/link";
import { isoDateToString } from "utils/dateHandler";
import clsx from "clsx";
import { ComissList, ComissOrderBy } from "services/routes/cegep/comiss";
import {
   COR_BARRA,
   deriveComissDias,
   progressColor,
   spineColor,
} from "../comissDerivacoes";
import { ComissCard } from "./ComissCard";
import { TipoComissChip, ModuloComissChip } from "./comissChips";
import { Progress } from "@/components/ui/progress";
import type { SortConfig } from "@/components/ui/SortableTable";
import {
   SortableHead,
   Table,
   TableBody,
   TableCell,
   TableHeader,
   TableRow,
} from "@/components/ui/table";

interface TableComissProps {
   cmtos: ComissList[];
   sortConfig: SortConfig<ComissOrderBy>;
   onSort: (key: ComissOrderBy) => void;
}

/** Folga para a seta de ordenação não encostar no título vizinho. */
export const FOLGA_SETA = "px-3";

/** Título curto abaixo de `xl`, para as nove colunas caberem. */
export function TituloCurto({
   curto,
   inteiro,
}: {
   curto: string;
   inteiro: string;
}) {
   return (
      <>
         <abbr aria-hidden title={inteiro} className="no-underline xl:hidden">
            {curto}
         </abbr>
         <span className="sr-only xl:not-sr-only">{inteiro}</span>
      </>
   );
}

const COLUNAS: {
   key: ComissOrderBy;
   nome: string;
   /** Rótulo abaixo de `xl`. */
   curto?: string;
}[] = [
   { key: "militar", nome: "Militar" },
   { key: "data_ab", nome: "Abertura" },
   { key: "data_fc", nome: "Fechamento" },
   { key: "tipo", nome: "Tipo" },
   { key: "completude", nome: "Progresso" },
   { key: "modulo", nome: "Módulo", curto: "Mód." },
   { key: "previsto", nome: "Previsto", curto: "Prev." },
   { key: "computado", nome: "Computado", curto: "Comp." },
   { key: "restante", nome: "Restante", curto: "Rest." },
];

export const RECUO_CELULAS =
   "[--cell-px:--spacing(2)] xl:[--cell-px:--spacing(3)] 2xl:[--cell-px:--spacing(6)]";

/** Cabeçalho da lista e do skeleton. */
export function CabecalhoComiss({
   sortConfig,
   onSort,
}: {
   sortConfig?: SortConfig<ComissOrderBy>;
   onSort?: (key: ComissOrderBy) => void;
}) {
   // `z-20`: acima do nome e dos chips das linhas, que são `z-10`.
   return (
      <TableHeader className="sticky -top-2 z-20 shadow-[0_1px_0_var(--border)]">
         <TableRow>
            {COLUNAS.map(({ key, nome, curto }) => (
               <SortableHead
                  key={key}
                  coluna={nome}
                  label={
                     curto ? <TituloCurto curto={curto} inteiro={nome} /> : nome
                  }
                  direction={
                     sortConfig?.key === key ? sortConfig.direction : null
                  }
                  onSort={() => onSort?.(key)}
                  // Sem a seta das colunas não ordenadas: somadas, elas não
                  // cabem em 768 nem em 1024.
                  className={clsx(
                     "bg-slate-50 [&_svg.text-gray-400]:hidden",
                     key !== "militar" && "text-center"
                  )}
               />
            ))}
         </TableRow>
      </TableHeader>
   );
}

export const TableComiss = memo(function TableComiss({
   cmtos,
   sortConfig,
   onSort,
}: TableComissProps) {
   return (
      <>
         {/* Mobile: as nove colunas estouravam 674px alem da viewport, e o
             progresso — o motivo de abrir a tela — ficava atras do arrasto. */}
         <ul className="divide-y divide-slate-100 md:hidden">
            {cmtos.map((comiss) => (
               <li key={comiss.id}>
                  <ComissCard comiss={comiss} />
               </li>
            ))}
         </ul>

         <div className="hidden md:block">
            <Table
               className={RECUO_CELULAS}
               containerClassName="overflow-x-visible"
            >
               <CabecalhoComiss sortConfig={sortConfig} onSort={onSort} />
               <TableBody className="divide-gray-200">
                  {cmtos.map((comiss) => (
                     <TableComissRow key={comiss.id} comiss={comiss} />
                  ))}
               </TableBody>
            </Table>
         </div>
      </>
   );
});

const TableComissRow = memo(function TableComissRow({
   comiss,
}: {
   comiss: ComissList;
}) {
   const linkRef = useRef<HTMLAnchorElement>(null);
   const user = comiss.user;

   const { dataAbertura, dataFechamento } = useMemo(
      () => ({
         dataAbertura: isoDateToString(comiss.data_ab),
         dataFechamento: isoDateToString(comiss.data_fc),
      }),
      [comiss.data_ab, comiss.data_fc]
   );

   const { previsto, computado, restante, restanteNegativo } = useMemo(
      () => deriveComissDias(comiss),
      [comiss]
   );

   const nomeMilitar = `${user?.p_g ?? ""} ${user?.nome_guerra ?? ""}`.trim();

   // Os chips ficam acima do link que cobre a linha, para o `title` deles
   // aparecer; o clique neles é repassado, com o Ctrl de abrir em nova aba.
   const abrir = (e: CliqueReact) =>
      linkRef.current?.dispatchEvent(new MouseEvent("click", e.nativeEvent));

   return (
      <TableRow className="relative even:bg-gray-50 hover:bg-gray-100">
         {/* Unica coluna elastica: o nome trunca com `title` em vez de quebrar
             em duas linhas e desalinhar a altura da linha. O limite vai no
             `<span>`, nao no `<td>`: com `table-layout: auto` o `max-width` da
             celula zera a largura preferida da coluna, e o nome trunca cedo
             enquanto sobra folga nas colunas numericas.

             A espinha (borda esquerda, como a do masthead) substituiu o dot,
             que ficava no meio do fluxo disputando alinhamento com o nome. Ela
             codifica o MODULO, com o fechado sobrepondo — ver `spineColor`.
             Vai na borda da propria celula porque num `<td>` o `position:
             relative` nao e contexto confiavel para um filho absoluto com
             `h-full`: a barra simplesmente nao pintava. */}
         <TableCell
            className={clsx(
               "border-l-4 font-medium text-gray-900",
               spineColor(comiss)
            )}
         >
            <Link
               ref={linkRef}
               href={`/cegep/comiss/${comiss.id}`}
               // `scroll-mt`: ao subir com Shift+Tab, a linha para abaixo do
               // cabeçalho fixo.
               className="focus-visible:after:outline-primary-600 scroll-mt-12 outline-none after:absolute after:inset-0 focus-visible:after:outline-[2px] focus-visible:after:-outline-offset-2 focus-visible:after:[outline-style:solid]"
            >
               <span
                  className="relative z-10 block max-w-33 truncate uppercase lg:max-w-40 xl:max-w-60 2xl:max-w-72"
                  title={nomeMilitar.toUpperCase()}
               >
                  {nomeMilitar}
               </span>
            </Link>
         </TableCell>

         <TableCell className="w-px text-center whitespace-nowrap">
            <span className="font-mono text-xs text-slate-600">
               {dataAbertura}
            </span>
         </TableCell>

         <TableCell className="w-px text-center whitespace-nowrap">
            <span className="font-mono text-xs text-slate-600">
               {dataFechamento}
            </span>
         </TableCell>

         <TableCell
            className="w-px text-center whitespace-nowrap"
            onClick={abrir}
         >
            <TipoComissChip
               icone
               periodo={!!comiss.dias_cumprir}
               className="relative z-10 cursor-pointer"
            />
         </TableCell>

         <TableCell className="w-px">
            {/* Percentual ao lado da barra, nao acima: empilhado, o par ocupava
                duas alturas de texto e era o que puxava a linha para cima. */}
            <div className="flex items-center justify-center gap-2">
               <Progress
                  value={comiss.completude}
                  label={`Completude ${comiss.completude}%`}
                  barClassName={COR_BARRA[progressColor(comiss)]}
                  className="w-15 xl:w-24"
               />
               <span className="w-9 shrink-0 text-right text-xs font-medium text-gray-600 tabular-nums">
                  {comiss.completude}%
               </span>
            </div>
         </TableCell>

         <TableCell
            className="w-px text-center whitespace-nowrap"
            onClick={abrir}
         >
            <ModuloComissChip
               curto
               modulo={comiss.modulo}
               className="relative z-10 cursor-pointer"
            />
         </TableCell>

         {/* Peso e cor dao a hierarquia das tres colunas de dias: o previsto e
             a referencia contratada (leve, cinza), o computado e o que ja foi
             cumprido (medio, escuro) e o restante e o dado de acao — o unico em
             negrito, e em ambar quando ainda ha muito a cumprir. */}
         <TableCell className="w-px text-center font-normal whitespace-nowrap text-slate-500 tabular-nums">
            {previsto}
         </TableCell>

         <TableCell className="w-px text-center font-medium whitespace-nowrap text-slate-700 tabular-nums">
            {computado}
         </TableCell>

         <TableCell
            className={clsx(
               "w-px text-center font-bold whitespace-nowrap tabular-nums",
               restanteNegativo ? "text-red-600" : "text-slate-900"
            )}
         >
            {restante}
         </TableCell>
      </TableRow>
   );
});
