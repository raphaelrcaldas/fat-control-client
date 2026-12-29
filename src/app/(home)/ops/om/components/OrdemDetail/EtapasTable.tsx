"use client";

import { memo, useRef, useState } from "react";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { HiPencil, HiTrash, HiPlus } from "react-icons/hi";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { cn } from "@/lib/utils";
import type { EtapaOut } from "services/routes/om/ordens";
import {
   extractTime,
   minutesToTime,
   calcularTempoVooMinutos,
   isoDateToString,
   isoDateToShort,
} from "utils/dateHandler";
import { FormSection } from "./FormSection";

interface EtapasTableProps {
   etapas: EtapaOut[];
   isEditable: boolean;
   canRemoveEtapa: boolean;
   onAddEtapa: () => void;
   onEditEtapa: (index: number) => void;
   onRemoveEtapa: (index: number) => void;
}

// "#" e ações ficam à vista na rolagem lateral, com fundo opaco por cima do
// que passa por baixo
const FIXA_ESQUERDA =
   "sticky left-0 z-[1] w-10 shadow-[1px_0_0_var(--color-slate-200)] max-sm:px-2";
const FIXA_DIREITA =
   "sticky right-0 z-[3] w-px px-1 shadow-[-1px_0_0_var(--color-slate-200)]";

const formatDateTime = (dt: string | undefined) => {
   if (!dt) return { date: "—", dateShort: "—", time: "—" };
   return {
      date: isoDateToString(dt), // DD/MM/YY (dia UTC — horário Zulu)
      dateShort: isoDateToShort(dt), // DD/MM, mesmo dia UTC
      time: extractTime(dt),
   };
};

// No celular a data perde o ano (DD/MM) para economizar largura: a OM cobre
// dias próximos e o ano completo segue no title e a partir de `sm`
function DataCelula({ date, dateShort }: { date: string; dateShort: string }) {
   return (
      <span title={date}>
         <span className="sm:hidden">{dateShort}</span>
         <span className="hidden sm:inline">{date}</span>
      </span>
   );
}

const calcTempoVoo = (dtDep: string | undefined, dtArr: string | undefined) => {
   if (!dtDep || !dtArr) return "—";
   const minutes = calcularTempoVooMinutos(dtDep, dtArr);
   return minutesToTime(minutes);
};

export const EtapasTable = memo(function EtapasTable({
   etapas,
   isEditable,
   canRemoveEtapa,
   onAddEtapa,
   onEditEtapa,
   onRemoveEtapa,
}: EtapasTableProps) {
   const [deleteConfirmIndex, setDeleteConfirmIndex] = useState<number | null>(
      null
   );

   // Depois de excluir, o foco vai à lixeira que tomou o lugar (ou à anterior)
   const regiaoRef = useRef<HTMLDivElement>(null);
   const excluidaRef = useRef<number | null>(null);
   const focoAposExcluir = () => {
      const index = excluidaRef.current;
      excluidaRef.current = null;
      if (index === null) return true;
      const botoes = (rotulo: string) =>
         regiaoRef.current!.querySelectorAll<HTMLElement>(
            `[aria-label^="${rotulo}"]`
         );
      // Sobrando uma só etapa não há lixeira: vai à própria linha
      const alvos = botoes("Excluir").length
         ? botoes("Excluir")
         : botoes("Abrir");
      return alvos[Math.min(index, alvos.length - 1)] ?? true;
   };

   const handleConfirmDelete = () => {
      if (deleteConfirmIndex !== null) {
         excluidaRef.current = deleteConfirmIndex;
         onRemoveEtapa(deleteConfirmIndex);
         setDeleteConfirmIndex(null);
      }
   };

   const handleCancelDelete = () => {
      setDeleteConfirmIndex(null);
   };

   return (
      <>
         <FormSection
            accentClass="bg-amber-500"
            title={
               <>
                  Etapas
                  {isEditable && <span className="text-red-500">*</span>}
                  <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                     {etapas.length}
                  </span>
               </>
            }
            action={
               // Fora da consulta ou nela, a linha do título tem a mesma altura
               <div className="-my-px ml-auto flex h-8 items-center">
                  {isEditable && (
                     <button
                        type="button"
                        onClick={onAddEtapa}
                        className="group flex min-h-[24px] items-center gap-1.5 text-xs font-semibold text-amber-600 transition-colors hover:text-amber-700"
                     >
                        <HiPlus className="h-4 w-4 transition-transform group-hover:scale-110" />
                        Adicionar
                     </button>
                  )}
               </div>
            }
         >
            <div
               ref={regiaoRef}
               role="region"
               aria-label="Tabela de etapas"
               tabIndex={0}
               className="overflow-x-auto rounded border border-gray-200 shadow-xs"
            >
               {/* nowrap na tabela inteira (white-space herda para th/td): o
                   cabeçalho "Hora (Z)" e as datas quebravam em duas linhas no
                   celular. A largura sobra para a rolagem lateral da região.
                   px-2.5: 13 colunas com o px-6 padrão não cabiam a 1280px com
                   a sidebar aberta */}
               <Table
                  containerClassName="overflow-visible"
                  className="text-center whitespace-nowrap [--cell-px:--spacing(2.5)]"
               >
                  <TableHeader>
                     <TableRow>
                        <TableHead className={cn(FIXA_ESQUERDA, "bg-gray-50")}>
                           #
                        </TableHead>
                        <TableHead>Data Dep</TableHead>
                        <TableHead>Hora (Z)</TableHead>
                        <TableHead>Origem</TableHead>
                        <TableHead>T. Voo</TableHead>
                        <TableHead>Data Arr</TableHead>
                        <TableHead>Hora (Z)</TableHead>
                        <TableHead>Destino</TableHead>
                        <TableHead>Alt</TableHead>
                        <TableHead>T. Alt</TableHead>
                        <TableHead>Comb (T)</TableHead>
                        <TableHead>Esforço Aéreo</TableHead>
                        {isEditable && (
                           <TableHead className={FIXA_DIREITA}>
                              <span className="sr-only">Ações</span>
                           </TableHead>
                        )}
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {etapas.length === 0 ? (
                        <TableRow>
                           <TableCell
                              colSpan={isEditable ? 13 : 12}
                              className="py-8 text-center text-gray-500"
                           >
                              {/* Presa à parte visível da rolagem lateral */}
                              <span className="sticky inset-x-4 inline-block">
                                 Nenhuma etapa cadastrada
                              </span>
                           </TableCell>
                        </TableRow>
                     ) : (
                        etapas.map((etapa, index) => {
                           const dep = formatDateTime(etapa.dt_dep);
                           const arr = formatDateTime(etapa.dt_arr);
                           const tempoVoo = calcTempoVoo(
                              etapa.dt_dep,
                              etapa.dt_arr
                           );
                           const tempoAlt = minutesToTime(etapa.tvoo_alt || 0);
                           const celulaFixa = "bg-white group-hover:bg-gray-50";

                           return (
                              <TableRow
                                 key={index}
                                 className="group relative font-mono hover:bg-gray-50"
                              >
                                 <TableCell
                                    className={cn(
                                       FIXA_ESQUERDA,
                                       celulaFixa,
                                       "font-medium"
                                    )}
                                 >
                                    {index + 1}
                                 </TableCell>
                                 <TableCell className="text-blue-600">
                                    {isEditable ? (
                                       // Cobre a linha inteira; o title leva o
                                       // esforço, que fica por baixo dele
                                       <button
                                          type="button"
                                          onClick={() => onEditEtapa(index)}
                                          aria-label={`Abrir etapa ${index + 1}`}
                                          title={[
                                             `Abrir etapa ${index + 1}`,
                                             etapa.esf_aer,
                                          ]
                                             .filter(Boolean)
                                             .join(" · ")}
                                          className="focus-visible:after:ring-primary cursor-pointer outline-none after:absolute after:inset-0 after:z-[2] focus-visible:after:ring-2 focus-visible:after:ring-inset"
                                       >
                                          <DataCelula {...dep} />
                                       </button>
                                    ) : (
                                       <DataCelula {...dep} />
                                    )}
                                 </TableCell>
                                 <TableCell className="text-blue-600">
                                    {dep.time}
                                 </TableCell>
                                 <TableCell className="font-bold text-blue-600 uppercase">
                                    {etapa.origem || "—"}
                                 </TableCell>
                                 <TableCell>
                                    <span className="rounded bg-gray-100 px-2 py-0.5 text-gray-700">
                                       {tempoVoo}
                                    </span>
                                 </TableCell>
                                 <TableCell className="text-green-700">
                                    <DataCelula {...arr} />
                                 </TableCell>
                                 <TableCell className="text-green-700">
                                    {arr.time}
                                 </TableCell>
                                 <TableCell className="font-bold text-green-700 uppercase">
                                    {etapa.dest || "—"}
                                 </TableCell>
                                 <TableCell className="uppercase">
                                    {etapa.alternativa || "—"}
                                 </TableCell>
                                 <TableCell>{tempoAlt}</TableCell>
                                 <TableCell>{etapa.qtd_comb || "—"}</TableCell>
                                 {/* Texto livre e longo: trunca com o valor
                                     completo no title, em vez de quebrar */}
                                 <TableCell className="font-medium uppercase">
                                    <span
                                       className="mx-auto block max-w-[180px] truncate"
                                       title={etapa.esf_aer || undefined}
                                    >
                                       {etapa.esf_aer || "—"}
                                    </span>
                                 </TableCell>
                                 {isEditable && (
                                    <TableCell
                                       className={cn(FIXA_DIREITA, celulaFixa)}
                                    >
                                       {/* -my: os alvos de 28px não engordam a linha */}
                                       <div className="-my-1.5 flex items-center justify-center gap-1">
                                          {/* No celular a linha já abre a etapa */}
                                          <button
                                             type="button"
                                             onClick={() => onEditEtapa(index)}
                                             className="rounded p-1.5 text-gray-500 transition-colors hover:bg-blue-100 hover:text-blue-600 max-sm:hidden"
                                             title="Editar"
                                             aria-label={`Editar etapa ${index + 1}`}
                                          >
                                             <HiPencil className="h-4 w-4" />
                                          </button>
                                          {canRemoveEtapa && (
                                             <button
                                                type="button"
                                                onClick={() =>
                                                   setDeleteConfirmIndex(index)
                                                }
                                                className="rounded p-1.5 text-gray-500 transition-colors hover:bg-red-100 hover:text-red-600"
                                                title="Excluir"
                                                aria-label={`Excluir etapa ${index + 1}`}
                                             >
                                                <HiTrash className="h-4 w-4" />
                                             </button>
                                          )}
                                       </div>
                                    </TableCell>
                                 )}
                              </TableRow>
                           );
                        })
                     )}
                  </TableBody>
               </Table>
            </div>
         </FormSection>

         {/* Modal de confirmação de exclusão */}
         <ConfirmModal
            show={deleteConfirmIndex !== null}
            onClose={handleCancelDelete}
            onConfirm={handleConfirmDelete}
            title={`Excluir Etapa #${
               deleteConfirmIndex !== null ? deleteConfirmIndex + 1 : ""
            }`}
            confirmButtonText="Sim, excluir"
            finalFocus={focoAposExcluir}
            description={
               <>
                  {/* Detalhes da etapa */}
                  {deleteConfirmIndex !== null &&
                     etapas[deleteConfirmIndex] && (
                        <div className="mb-4 rounded bg-gray-50 p-3 font-mono text-xs">
                           <div className="grid grid-cols-2 gap-2">
                              <div>
                                 <span className="text-xs text-gray-500">
                                    Decolagem
                                 </span>
                                 <div className="text-blue-600">
                                    {
                                       formatDateTime(
                                          etapas[deleteConfirmIndex].dt_dep
                                       ).date
                                    }{" "}
                                    {
                                       formatDateTime(
                                          etapas[deleteConfirmIndex].dt_dep
                                       ).time
                                    }
                                    Z
                                 </div>
                                 <div className="font-bold text-blue-600">
                                    {etapas[deleteConfirmIndex].origem || "—"}
                                 </div>
                              </div>
                              <div>
                                 <span className="text-xs text-gray-500">
                                    Pouso
                                 </span>
                                 <div className="text-green-700">
                                    {
                                       formatDateTime(
                                          etapas[deleteConfirmIndex].dt_arr
                                       ).date
                                    }{" "}
                                    {
                                       formatDateTime(
                                          etapas[deleteConfirmIndex].dt_arr
                                       ).time
                                    }
                                    Z
                                 </div>
                                 <div className="font-bold text-green-700">
                                    {etapas[deleteConfirmIndex].dest || "—"}
                                 </div>
                              </div>
                           </div>
                        </div>
                     )}
                  <p className="text-xs text-gray-500">
                     Tem certeza que deseja excluir esta etapa?
                  </p>
               </>
            }
         />
      </>
   );
});
