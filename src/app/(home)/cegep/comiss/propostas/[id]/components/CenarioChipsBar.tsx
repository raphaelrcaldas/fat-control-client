"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import {
   HiOutlinePencil,
   HiOutlinePlus,
   HiOutlineTrash,
   HiSwitchHorizontal,
} from "react-icons/hi";
import { ActionMenu, type MenuAction } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { CenarioDraft } from "../draftReducer";
import { corDoCenario } from "../cenarioPalette";
import { cenarioCodigo, type PlanoStats } from "../propostaCalc";
import { CenarioChip } from "./CenarioChip";

interface CenarioChipsBarProps {
   cenarios: readonly CenarioDraft[];
   activeId: string | null;
   impactos: Map<string, PlanoStats>;
   dirtyIds: Set<string>;
   onSelect: (localId: string) => void;
   onAdd: () => void;
   onRename: (localId: string, nome: string) => void;
   onRemove: (localId: string) => void;
   onCompare: () => void;
   /** Consolidado sendo refeito: esmaece os valores, sem trocar por skeleton. */
   isStale?: boolean;
   /** Sem `comiss.propostas:update`, só comparar e trocar de cenário. */
   podeEditar: boolean;
}

const STATS_VAZIO: PlanoStats = {
   orcamento: 0,
   pago: 0,
   previsto: 0,
   rascunho: 0,
   projetado: 0,
   disponivel: 0,
   excedeTeto: false,
   semTeto: true,
   pctProjetado: 0,
};

/**
 * Trilho de cenários da proposta. Além de selecionar, é daqui que se cria
 * (duplicando o ativo), renomeia, remove e abre a comparação.
 */
export function CenarioChipsBar({
   cenarios,
   activeId,
   impactos,
   dirtyIds,
   onSelect,
   onAdd,
   onRename,
   onRemove,
   onCompare,
   isStale = false,
   podeEditar,
}: CenarioChipsBarProps) {
   const [renomeando, setRenomeando] = useState<CenarioDraft | null>(null);
   const [removendo, setRemovendo] = useState<CenarioDraft | null>(null);

   const ativo = cenarios.find((c) => c.localId === activeId) ?? null;
   const podeRemover = cenarios.length > 1;
   const podeComparar = cenarios.length > 1;

   const acoes: MenuAction[] = [];
   if (ativo) {
      acoes.push({
         label: "Renomear cenário",
         icon: HiOutlinePencil,
         onSelect: () => setRenomeando(ativo),
      });
      // O último cenário não sai.
      if (podeRemover) {
         acoes.push({
            label: "Remover cenário",
            icon: HiOutlineTrash,
            onSelect: () => setRemovendo(ativo),
            danger: true,
         });
      }
   }

   return (
      <div className="rounded border border-slate-200 bg-white px-3 pt-2 pb-1 shadow-sm md:pb-2">
         <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            {/* `relative` para o indicador de overflow; o gradiente à direita
                avisa que o trilho de cenários continua fora da tela no
                mobile (mesmo padrão da LinhasTable). */}
            <div className="relative min-w-0">
               <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 right-0 z-20 w-6 bg-linear-to-l from-white to-transparent md:hidden"
               />
               <div
                  role="group"
                  aria-label="Cenários da proposta"
                  className={clsx(
                     "flex gap-2 overflow-x-auto pb-1 transition-opacity",
                     isStale && "opacity-50"
                  )}
               >
                  {cenarios.map((c, i) => (
                     <CenarioChip
                        key={c.localId}
                        codigo={cenarioCodigo(i)}
                        nome={c.nome}
                        cor={corDoCenario(c.cor)}
                        stats={impactos.get(c.localId) ?? STATS_VAZIO}
                        militares={c.linhas.length}
                        active={c.localId === activeId}
                        dirty={dirtyIds.has(c.localId)}
                        onClick={() => onSelect(c.localId)}
                     />
                  ))}

                  {podeEditar && (
                     <button
                        type="button"
                        onClick={onAdd}
                        title="Duplica o cenário ativo como ponto de partida"
                        className="focus-visible:ring-primary-500 flex w-32 shrink-0 flex-col items-center justify-center gap-1 rounded border border-dashed border-slate-300 px-3 py-2 text-slate-500 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus-visible:ring-2"
                     >
                        <HiOutlinePlus className="h-4 w-4" />
                        <span className="text-xs font-semibold">
                           Novo cenário
                        </span>
                     </button>
                  )}
               </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 max-md:border-t max-md:border-slate-100 max-md:pt-1">
               <Button
                  size="xs"
                  variant="outline"
                  className="max-md:text-muted-foreground max-md:-ml-2 max-md:border-0"
                  onClick={onCompare}
                  disabled={!podeComparar}
                  title={
                     podeComparar
                        ? "Comparar os cenários lado a lado"
                        : "Crie um segundo cenário para comparar"
                  }
               >
                  <HiSwitchHorizontal aria-hidden />
                  Comparar
               </Button>

               {/* O menu só tem ações de escrita: em modo leitura ele some
                   inteiro. */}
               {podeEditar && (
                  <div className="max-md:[&_button]:text-muted-foreground max-md:ml-auto max-md:[&_button]:border-0">
                     <ActionMenu
                        label={`Ações do cenário ${ativo?.nome ?? "ativo"}`}
                        actions={acoes}
                     />
                  </div>
               )}
            </div>
         </div>

         <RenomearCenarioModal
            cenario={renomeando}
            onClose={() => setRenomeando(null)}
            onConfirm={(nome) => {
               if (renomeando) onRename(renomeando.localId, nome);
               setRenomeando(null);
            }}
         />

         <RemoverCenarioModal
            cenario={removendo}
            onClose={() => setRemovendo(null)}
            onConfirm={() => {
               if (removendo) onRemove(removendo.localId);
               setRemovendo(null);
            }}
         />
      </div>
   );
}

/** Renomear: estado local, o rascunho só é tocado no confirmar. */
function RenomearCenarioModal({
   cenario,
   onClose,
   onConfirm,
}: {
   cenario: CenarioDraft | null;
   onClose: () => void;
   onConfirm: (nome: string) => void;
}) {
   const [nome, setNome] = useState("");
   const inputRef = useRef<HTMLInputElement>(null);

   useEffect(() => {
      if (cenario) setNome(cenario.nome);
   }, [cenario]);

   const valido = nome.trim().length > 0;

   return (
      <Dialog open={!!cenario} onOpenChange={onClose}>
         <DialogContent initialFocus={inputRef}>
            <DialogHeader>
               <DialogTitle>Renomear cenário</DialogTitle>
            </DialogHeader>
            <form
               className="flex min-h-0 flex-col"
               onSubmit={(e) => {
                  e.preventDefault();
                  if (valido) onConfirm(nome.trim());
               }}
            >
               <DialogBody>
                  <Field
                     id="cenario-nome"
                     label="Nome"
                     hint="O nome aparece nos cartões e na comparação. O código (A, B, C) continua vindo da ordem dos cenários."
                  >
                     <Input
                        ref={inputRef}
                        value={nome}
                        maxLength={60}
                        placeholder="Ex.: Escala mínima"
                        onChange={(e) => setNome(e.target.value)}
                     />
                  </Field>
               </DialogBody>
               <DialogFooter>
                  <Button variant="outline" size="sm" onClick={onClose}>
                     Cancelar
                  </Button>
                  <Button type="submit" size="sm" disabled={!valido}>
                     Salvar nome
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}

/** Remoção é destrutiva e leva as linhas junto — sempre confirmada. */
function RemoverCenarioModal({
   cenario,
   onClose,
   onConfirm,
}: {
   cenario: CenarioDraft | null;
   onClose: () => void;
   onConfirm: () => void;
}) {
   const linhas = cenario?.linhas.length ?? 0;

   return (
      <ConfirmModal
         show={!!cenario}
         title={`Remover cenário “${cenario?.nome}”`}
         confirmButtonText="Remover"
         onClose={onClose}
         onConfirm={onConfirm}
         description={`${
            linhas === 0
               ? "O cenário está vazio."
               : linhas === 1
                 ? "A única linha deste cenário será descartada."
                 : `As ${linhas} linhas deste cenário serão descartadas.`
         } A remoção só vale de fato quando você salvar a proposta.`}
      />
   );
}
