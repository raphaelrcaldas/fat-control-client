"use client";

import { memo } from "react";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
} from "flowbite-react";
import { HiChevronUp, HiChevronDown } from "react-icons/hi";
import clsx from "clsx";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import { DOC_FIELDS, STATUS_LABELS } from "../cartoes.config";
import type { DocKey } from "../types";
import {
   nivelDoDoc,
   piorStatus,
   verboDoCartao,
   type SortDirection,
   type SortField,
} from "../utils/listagem";
import { getStatusColors } from "../utils/statusColors";
import { usePermBased } from "../../../hooks/usePermBased";
import DocValidade from "./DocValidade";

// ========================================
// SortableHeader
// ========================================

interface SortableHeaderProps {
   label: string;
   /** Nome por extenso, para o `title` quando a sigla não basta. */
   nome?: string;
   field: SortField;
   currentSort: SortField | null;
   direction: SortDirection;
   onSort: (field: SortField) => void;
   /** Só a coluna Militar alinha à esquerda; o resto é centralizado. */
   alignStart?: boolean;
}

const SortableHeader = memo(function SortableHeader({
   label,
   nome,
   field,
   currentSort,
   direction,
   onSort,
   alignStart,
}: SortableHeaderProps) {
   const isActive = currentSort === field;

   return (
      <TableHeadCell
         className={clsx(
            "py-2 font-semibold whitespace-nowrap",
            // Documento em `px-2`: com `px-4` as seis colunas somavam 84px a
            // mais e a tabela rolava de lado entre `md` e `lg` com a sidebar.
            alignStart ? "px-4" : "px-2 text-center"
         )}
         aria-sort={
            isActive
               ? direction === "asc"
                  ? "ascending"
                  : "descending"
               : "none"
         }
      >
         {/* Botão dentro do `th` (a referência põe o clique no `th`, que não
             recebe foco): assim a ordenação também se alcança pelo Tab. */}
         <button
            type="button"
            onClick={() => onSort(field)}
            title={nome}
            className={clsx(
               "inline-flex min-h-[24px] cursor-pointer items-center gap-1 font-semibold uppercase transition-colors select-none hover:text-gray-900",
               !alignStart && "justify-center"
            )}
         >
            <span>{label}</span>
            <span aria-hidden className="flex flex-col">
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
            </span>
         </button>
      </TableHeadCell>
   );
});

// ========================================
// CartoesRow
// ========================================

// Altura da linha é a do conteúdo: no dedo a tabela nem aparece (abaixo de
// `md` a lista é de cards).
// Documento em `px-2` (Militar continua `px-4`): ver o SortableHeader.
const CELL = "px-2 py-2 text-center whitespace-nowrap";

const CartoesRow = memo(function CartoesRow({
   item,
   onClick,
   podeCriar,
   podeEditar,
}: {
   item: TripCartoesOut;
   onClick: (item: TripCartoesOut) => void;
   podeCriar: boolean;
   podeEditar: boolean;
}) {
   const status = piorStatus(item);
   const situacao = `Situação: ${STATUS_LABELS[status]}`;
   const verbo = verboDoCartao(item.cartao !== null, podeCriar, podeEditar);

   // A linha inteira abre o modal com o mouse; pelo teclado o alvo é o botão
   // do nome (Enter/Espaço disparam o `click`, que sobe até a linha) — a
   // mesma semântica da referência, sem `role="button"` numa `<tr>`.
   return (
      <TableRow
         onClick={() => onClick(item)}
         className="cursor-pointer border-b border-slate-200 transition-colors hover:bg-gray-50"
      >
         {/* Pior status entre os seis documentos, como faixa na borda. */}
         <TableCell
            className="w-1 p-0"
            style={{ backgroundColor: getStatusColors(status).dot }}
            title={situacao}
         >
            {/* O bloco `w-1` dá a largura mínima da faixa: a coluna Militar
                tem largura relativa (para truncar) e, sem conteúdo visível
                aqui, a tabela espremia a espinha até 0px. */}
            <span aria-hidden className="block w-1" />
            <span className="sr-only">{situacao}</span>
         </TableCell>
         {/* Só `P/G NOME`, numa linha — como `CartoesSaudeRow`. `w-1/4
             max-w-0` + `truncate`: a coluna Militar é a que cede, e as seis de
             documento repartem o resto. Sem isso, a 900px com a sidebar aberta
             a tabela passava 26px da caixa (mínimo medido 591px × 565px úteis);
             trunca com `title`, não quebra. */}
         <TableCell className="w-1/4 max-w-0 px-4 py-2 font-medium whitespace-nowrap text-gray-900 uppercase">
            {/* `w-full`: com 72px ou mais o alvo conta como faixa e só deve
                20px de altura — 24px engordaria todas as linhas. */}
            <button
               type="button"
               aria-haspopup="dialog"
               title={`${item.p_g} ${item.nome_guerra}`.toUpperCase()}
               className="block min-h-[20px] w-full truncate text-left font-semibold uppercase"
            >
               <span className="sr-only">{verbo} cartão de</span> {item.p_g}{" "}
               {item.nome_guerra}
            </button>
         </TableCell>
         {DOC_FIELDS.map((doc) => (
            <TableCell key={doc.key} className={CELL}>
               <DocValidade
                  validade={doc.validade(item.cartao)}
                  nivel={nivelDoDoc(doc.key, item.cartao)}
               />
            </TableCell>
         ))}
      </TableRow>
   );
});

// ========================================
// CartoesTable
// ========================================

interface CartoesTableProps {
   data: TripCartoesOut[];
   sortField: SortField | null;
   sortDirection: SortDirection;
   onSort: (field: SortField) => void;
   onRowClick: (item: TripCartoesOut) => void;
   /** Estado vazio — o mesmo nó serve à tabela e aos cards. */
   empty: React.ReactNode;
}

export default function CartoesTable({
   data,
   sortField,
   sortDirection,
   onSort,
   onRowClick,
   empty,
}: CartoesTableProps) {
   // Booleanos e não o `hasPerm`: a função é nova a cada render e derrubaria
   // o `memo` das linhas.
   const { hasPerm } = usePermBased();
   const podeCriar = hasPerm("instrucao.cartoes", "create");
   const podeEditar = hasPerm("instrucao.cartoes", "update");

   if (data.length === 0) return <>{empty}</>;

   return (
      // Rolagem livre na página, sem cabeçalho fixo. `rounded-b`: o card pai
      // não recorta (cortaria menus abertos), então a base arredonda aqui.
      <div className="overflow-x-auto rounded-b">
         <Table hoverable theme={{ root: { base: "text-xs" } }}>
            <TableHead className="border-b border-slate-200 bg-gray-50 text-xs text-gray-700 uppercase">
               <TableRow>
                  <TableHeadCell className="w-1 p-0">
                     <span className="sr-only">Situação</span>
                  </TableHeadCell>
                  <SortableHeader
                     label="Militar"
                     field="militar"
                     currentSort={sortField}
                     direction={sortDirection}
                     onSort={onSort}
                     alignStart
                  />
                  {DOC_FIELDS.map((doc) => (
                     <SortableHeader
                        key={doc.key}
                        label={doc.label}
                        nome={doc.nome !== doc.label ? doc.nome : undefined}
                        field={doc.key as DocKey}
                        currentSort={sortField}
                        direction={sortDirection}
                        onSort={onSort}
                     />
                  ))}
               </TableRow>
            </TableHead>
            <TableBody>
               {data.map((item) => (
                  <CartoesRow
                     key={item.trip_id}
                     item={item}
                     onClick={onRowClick}
                     podeCriar={podeCriar}
                     podeEditar={podeEditar}
                  />
               ))}
            </TableBody>
         </Table>
      </div>
   );
}
