"use client";

import { memo } from "react";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
   Button,
   Checkbox,
} from "flowbite-react";
import { HiChevronUp, HiChevronDown, HiPhotograph } from "react-icons/hi";
import { FaPassport } from "react-icons/fa";
import clsx from "clsx";
import type {
   TripPassaporteOut,
   StatusPassaporte,
} from "services/routes/inteligencia/passaportes";
import type { ExportCart } from "@/components/export/useExportCart";
import type { SortField, SortDirection } from "../types";
import {
   getDateStatus,
   getStatusConfig,
   formatDate,
   getWorstStatus,
} from "../utils/dateStatus";
import { StatusBadge } from "./StatusBadge";

// Traço de campo vazio: em cinza fraco, para não competir com o dado real.
const Vazio = () => <span className="text-xs text-gray-400">—</span>;

// ========================================
// DateCell
// ========================================

/** Validade com o farol de status — a data e a cor, sem contagem de dias. */
const DateCell = memo(function DateCell({
   dateStr,
}: {
   dateStr: string | null | undefined;
}) {
   const status = getDateStatus(dateStr);
   const config = getStatusConfig(status);
   const Icon = config.icon;

   if (status === "empty") {
      return (
         <div className="flex justify-center">
            <Vazio />
         </div>
      );
   }

   return (
      <div className="flex items-center justify-center gap-1.5">
         <Icon className={clsx("h-3.5 w-3.5 shrink-0", config.color)} />
         <span className={clsx("text-xs font-medium", config.color)}>
            {formatDate(dateStr)}
         </span>
      </div>
   );
});

// ========================================
// NumeroCell
// ========================================

/**
 * Célula do número do documento (passaporte ou visto) com um indicador de
 * imagem anexada. O ícone só aparece quando há `url` (signed URL) — que só
 * vem preenchida para quem tem `passaporte.image.view`, então a ausência
 * nunca é exibida como "sem imagem" para quem não pode ver.
 */
const NumeroCell = memo(function NumeroCell({
   numero,
   url,
}: {
   numero: string | null | undefined;
   url: string | null | undefined;
}) {
   if (!numero) {
      return (
         <div className="flex justify-center">
            <Vazio />
         </div>
      );
   }

   return (
      <div className="flex items-center justify-center gap-1.5">
         <span className="text-xs font-semibold text-gray-700">{numero}</span>
         {url && (
            <HiPhotograph
               className="h-3.5 w-3.5 shrink-0 text-emerald-600"
               title="Imagem anexada"
               aria-label="Imagem anexada"
            />
         )}
      </div>
   );
});

// ========================================
// StatusCell
// ========================================

/**
 * Situação do passaporte físico. Militar sem registro nenhum mostra "—" (não
 * "Disponível"): sem linha na tabela não há caderno para a seção contar.
 */
const StatusCell = memo(function StatusCell({
   status,
}: {
   status: StatusPassaporte | undefined;
}) {
   return (
      <div className="flex justify-center">
         {status ? <StatusBadge status={status} /> : <Vazio />}
      </div>
   );
});

// ========================================
// SortableHeader
// ========================================

interface SortableHeaderProps {
   label: string;
   field: SortField;
   currentSort: SortField | null;
   direction: SortDirection;
   onSort: (field: SortField) => void;
   center?: boolean;
   className?: string;
}

const SortableHeader = memo(function SortableHeader({
   label,
   field,
   currentSort,
   direction,
   onSort,
   center,
   className,
}: SortableHeaderProps) {
   const isActive = currentSort === field;

   return (
      <TableHeadCell
         className={clsx(
            "cursor-pointer px-3 py-2 font-semibold transition-colors select-none hover:text-gray-900",
            className
         )}
         onClick={() => onSort(field)}
         aria-sort={
            isActive
               ? direction === "asc"
                  ? "ascending"
                  : "descending"
               : "none"
         }
      >
         <div
            className={clsx(
               "flex items-center gap-1",
               center && "justify-center"
            )}
         >
            <span>{label}</span>
            <div className="flex flex-col">
               <HiChevronUp
                  className={clsx(
                     "-mb-1 h-3 w-3",
                     isActive && direction === "asc"
                        ? "text-primary-600"
                        : "text-gray-400"
                  )}
               />
               <HiChevronDown
                  className={clsx(
                     "h-3 w-3",
                     isActive && direction === "desc"
                        ? "text-primary-600"
                        : "text-gray-400"
                  )}
               />
            </div>
         </div>
      </TableHeadCell>
   );
});

// ========================================
// PassaporteRow
// ========================================

const PassaporteRow = memo(function PassaporteRow({
   item,
   onClick,
   checked,
   onToggle,
}: {
   item: TripPassaporteOut;
   onClick: (item: TripPassaporteOut) => void;
   checked: boolean;
   onToggle: (item: TripPassaporteOut) => void;
}) {
   const worst = getWorstStatus(
      item.passaporte?.validade_passaporte,
      item.passaporte?.validade_visa
   );
   const config = getStatusConfig(worst);

   // A linha nao e mais `role="button"`: botao nao pode conter o checkbox de
   // selecao (axe `nested-interactive`). O clique na linha segue abrindo o
   // modal com o mouse; pelo teclado, o alvo e o botao do nome do militar.
   return (
      <TableRow
         onClick={() => onClick(item)}
         className={clsx(
            "hover:bg-primary-50 cursor-pointer border-b border-slate-200 font-mono transition-colors",
            checked && "bg-primary-50/60"
         )}
      >
         {/* Pior status da linha como faixa na borda: mesmo sinal do antigo
             ponto, sem gastar uma coluna com ele. */}
         <TableCell className={clsx("w-1 p-0", config.dot)}>
            <span className="sr-only">{`Status: ${config.label}`}</span>
         </TableCell>
         {/* `stopPropagation`: marcar para exportar nao abre a edicao. A
             `<label>` ocupa a celula inteira, para a sobra em volta do
             quadrinho tambem marcar em vez de ser area morta. */}
         <TableCell className="w-10 p-0" onClick={(e) => e.stopPropagation()}>
            <label className="flex cursor-pointer items-center px-3 py-2">
               <Checkbox
                  color="primary"
                  checked={checked}
                  onChange={() => onToggle(item)}
                  aria-label={`Selecionar ${item.p_g} ${item.nome_guerra}`}
               />
            </label>
         </TableCell>
         <TableCell className="px-3 py-2 font-medium whitespace-nowrap text-gray-900 uppercase">
            {/* `w-full`: com 72px ou mais o alvo conta como faixa e so deve
                20px de altura — 24px engordava todas as linhas. */}
            <button
               type="button"
               aria-haspopup="dialog"
               className="min-h-[20px] w-full text-left font-semibold uppercase"
            >
               {item.p_g} {item.nome_guerra}
            </button>
         </TableCell>
         <TableCell className="px-3 py-2 whitespace-nowrap">
            <StatusCell status={item.passaporte?.status_passaporte} />
         </TableCell>
         <TableCell className="border-l border-slate-100 px-3 py-2 text-center whitespace-nowrap">
            <NumeroCell
               numero={item.passaporte?.passaporte}
               url={item.passaporte?.passaporte_url}
            />
         </TableCell>
         <TableCell className="px-3 py-2 whitespace-nowrap">
            <DateCell dateStr={item.passaporte?.validade_passaporte} />
         </TableCell>
         <TableCell className="border-l border-slate-100 px-3 py-2 text-center whitespace-nowrap">
            <NumeroCell
               numero={item.passaporte?.visa}
               url={item.passaporte?.visa_url}
            />
         </TableCell>
         <TableCell className="px-3 py-2 whitespace-nowrap">
            <DateCell dateStr={item.passaporte?.validade_visa} />
         </TableCell>
      </TableRow>
   );
});

// ========================================
// PassaportesTable
// ========================================

interface PassaportesTableProps {
   data: TripPassaporteOut[];
   sortField: SortField | null;
   sortDirection: SortDirection;
   onSort: (field: SortField) => void;
   onRowClick: (item: TripPassaporteOut) => void;
   hasActiveFilters: boolean;
   onClearFilters: () => void;
   /**
    * Funcoes do carrinho, soltas e nao o objeto: `useExportCart` devolve um
    * objeto novo a cada render, o que anularia o `memo` da tabela. Todas sao
    * estaveis, exceto `has`, que muda so quando a selecao muda.
    */
   isSelected: ExportCart<TripPassaporteOut>["has"];
   onToggle: ExportCart<TripPassaporteOut>["toggle"];
   onSelectMany: ExportCart<TripPassaporteOut>["addMany"];
   onUnselectMany: ExportCart<TripPassaporteOut>["removeMany"];
}

const PassaportesTable = memo(function PassaportesTable({
   data,
   sortField,
   sortDirection,
   onSort,
   onRowClick,
   hasActiveFilters,
   onClearFilters,
   isSelected,
   onToggle,
   onSelectMany,
   onUnselectMany,
}: PassaportesTableProps) {
   if (data.length === 0) {
      return (
         <div className="flex h-56 flex-col items-center justify-center">
            <FaPassport className="mb-3.5 h-14 w-14 text-gray-300" />
            <p className="text-base font-medium text-gray-500">
               Nenhum resultado encontrado
            </p>
            {hasActiveFilters && (
               <Button
                  size="xs"
                  color="light"
                  onClick={onClearFilters}
                  className="mt-2"
               >
                  Limpar filtros
               </Button>
            )}
         </div>
      );
   }

   // Sem paginacao, o checkbox do cabecalho tem escopo da lista FILTRADA
   // inteira: filtrar "vencidos" e marcar todos vira um clique.
   const ids = data.map((item) => item.trip_id);
   const selected = ids.filter((id) => isSelected(id)).length;
   const all = selected === data.length;
   const toggleAll = () => {
      if (all) onUnselectMany(ids);
      else onSelectMany(data);
   };

   return (
      <div className="overflow-x-auto">
         <Table hoverable theme={{ root: { base: "text-xs" } }}>
            <TableHead className="border-b border-slate-200 bg-gray-50 text-xs text-gray-700 uppercase">
               <TableRow>
                  <TableHeadCell className="w-1 p-0">
                     <span className="sr-only">Status</span>
                  </TableHeadCell>
                  <TableHeadCell className="w-10 px-3 py-2">
                     <Checkbox
                        color="primary"
                        checked={all}
                        ref={(el) => {
                           // Estado indeterminado: parte da lista marcada.
                           if (el) el.indeterminate = selected > 0 && !all;
                        }}
                        onChange={toggleAll}
                        aria-label={
                           all
                              ? "Desmarcar todos da lista"
                              : "Selecionar todos da lista"
                        }
                     />
                  </TableHeadCell>
                  <SortableHeader
                     label="Militar"
                     field="militar"
                     currentSort={sortField}
                     direction={sortDirection}
                     onSort={onSort}
                  />
                  {/* Status vem colado ao militar: descreve o caderno
                      inteiro, não o passaporte em oposição ao visto. */}
                  <TableHeadCell className="px-3 py-2 text-center font-semibold">
                     Status
                  </TableHeadCell>
                  <TableHeadCell className="border-l border-slate-200 px-3 py-2 text-center font-semibold">
                     Nº Passaporte
                  </TableHeadCell>
                  <SortableHeader
                     label="Validade Passaporte"
                     field="validade_passaporte"
                     currentSort={sortField}
                     direction={sortDirection}
                     onSort={onSort}
                     center
                  />
                  <TableHeadCell className="border-l border-slate-200 px-3 py-2 text-center font-semibold">
                     Nº VISA
                  </TableHeadCell>
                  <SortableHeader
                     label="Validade VISA"
                     field="validade_visa"
                     currentSort={sortField}
                     direction={sortDirection}
                     onSort={onSort}
                     center
                  />
               </TableRow>
            </TableHead>
            <TableBody>
               {data.map((item) => (
                  <PassaporteRow
                     key={item.trip_id}
                     item={item}
                     onClick={onRowClick}
                     checked={isSelected(item.trip_id)}
                     onToggle={onToggle}
                  />
               ))}
            </TableBody>
         </Table>
      </div>
   );
});

export default PassaportesTable;
