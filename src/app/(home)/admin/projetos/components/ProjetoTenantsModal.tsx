"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useEffect, useRef, useState } from "react";
import {
   Button,
   Label,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Select,
   Spinner,
} from "flowbite-react";
import type { ProjetoAdminOut } from "services/routes/projetos";
import type { Tenant } from "services/routes/tenants";
import { TenantAssociadoItem } from "./TenantAssociadoItem";
import { tenantSigla } from "./TenantChip";

interface ProjetoTenantsModalProps {
   /** Projeto derivado da lista: reflete o estado novo após cada invalidação. */
   projeto: ProjetoAdminOut | null;
   tenants: Tenant[];
   tenantsById: Map<string, Tenant>;
   tenantsLoading: boolean;
   /** Bloqueante: a carga falhou e não há dado em cache. */
   tenantsError: boolean;
   tenantsFetching: boolean;
   onRetryTenants: () => void;
   /** Organização sendo associada (mutation em voo), ou null. */
   associando: string | null;
   /** Organização sendo desassociada (mutation em voo), ou null. */
   removendo: string | null;
   onClose: () => void;
   onAssociar: (organizacaoId: string) => Promise<boolean>;
   onDesassociar: (organizacaoId: string) => Promise<boolean>;
}

/**
 * Organizações que operam um projeto (`tenant_projetos`). Cada ação grava na
 * hora; não há "Salvar". Desassociar pede confirmação na própria linha — um
 * segundo modal empilhado disputaria o Escape e o focus trap com este.
 */
export function ProjetoTenantsModal({
   projeto,
   tenants,
   tenantsById,
   tenantsLoading,
   tenantsError,
   tenantsFetching,
   onRetryTenants,
   associando,
   removendo,
   onClose,
   onAssociar,
   onDesassociar,
}: ProjetoTenantsModalProps) {
   const [selecionado, setSelecionado] = useState("");
   // Uma confirmação de desassociar aberta por vez.
   const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
   const selectRef = useRef<HTMLSelectElement>(null);
   const fecharRef = useRef<HTMLButtonElement>(null);
   const show = projeto !== null;
   const isBusy = associando !== null || removendo !== null;

   useEffect(() => {
      if (show) setSelecionado("");
   }, [show, projeto?.id_projeto]);

   const associados = projeto?.tenants ?? [];
   const disponiveis = tenants
      .filter((t) => !associados.includes(t.organizacao_id))
      .sort((a, b) =>
         tenantSigla(a.organizacao_id, a).localeCompare(
            tenantSigla(b.organizacao_id, b)
         )
      );

   // O selecionado pode ter saído das opções (associado em outra aba, tenant
   // removido): o select mostraria o vazio, então o estado não vale mais.
   const valor = disponiveis.some((t) => t.organizacao_id === selecionado)
      ? selecionado
      : "";
   const confirmando =
      confirmandoId !== null && associados.includes(confirmandoId)
         ? confirmandoId
         : null;

   function fechar() {
      setConfirmandoId(null);
      onClose();
   }

   async function handleAssociar(e: React.FormEvent) {
      e.preventDefault();
      if (valor === "" || isBusy) return;
      if (await onAssociar(valor)) {
         setSelecionado("");
         focarAposAcao();
      }
   }

   // Depois de associar o Associar fica desabilitado (select vazio) e, depois
   // de desassociar, a linha some — nos dois casos o foco cairia no `body`.
   // Devolve-o ao select, já no render novo; sem opção restante o select está
   // desabilitado e o foco vai para o Fechar.
   function focarAposAcao() {
      requestAnimationFrame(() => {
         const select = selectRef.current;
         if (select && !select.disabled) select.focus();
         else fecharRef.current?.focus();
      });
   }

   async function handleDesassociar(organizacaoId: string) {
      if (await onDesassociar(organizacaoId)) {
         setConfirmandoId(null);
         focarAposAcao();
      }
   }

   return (
      <Modal show={show} onClose={fechar} size="md" dismissible={!isBusy}>
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               Organizações que operam o {projeto?.modelo ?? ""}
            </span>
         </ModalHeader>
         <ModalBody>
            <div className="space-y-3.5">
               <p className="text-xs text-slate-600">
                  Só as organizações associadas enxergam as aeronaves deste
                  projeto e podem escolhê-lo no cadastro de{" "}
                  {projeto?.is_sim ? "aeronave" : "tripulante e de aeronave"}.
               </p>

               {associados.length > 0 ? (
                  <ul className="divide-y divide-slate-200 rounded border border-slate-200">
                     {associados.map((id) => (
                        <TenantAssociadoItem
                           key={id}
                           id={id}
                           tenant={tenantsById.get(id)}
                           modelo={projeto?.modelo ?? ""}
                           confirmando={confirmando === id}
                           onConfirmar={() => setConfirmandoId(id)}
                           onCancelar={() => setConfirmandoId(null)}
                           isRemovendo={removendo === id}
                           isBusy={isBusy}
                           onConfirm={() => handleDesassociar(id)}
                        />
                     ))}
                  </ul>
               ) : (
                  <p className="rounded border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500">
                     Nenhuma organização opera este projeto.
                  </p>
               )}

               <form onSubmit={handleAssociar} className="space-y-2">
                  <Label className="text-xs" htmlFor="projeto-tenant">
                     Associar organização
                  </Label>
                  <div className="flex items-center gap-2">
                     <Select
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="projeto-tenant"
                        ref={selectRef}
                        className="min-w-0 flex-1"
                        value={valor}
                        disabled={
                           tenantsLoading ||
                           tenantsError ||
                           disponiveis.length === 0
                        }
                        onChange={(e) => setSelecionado(e.target.value)}
                     >
                        <option value="">
                           {tenantsLoading
                              ? "Carregando organizações…"
                              : !tenantsError && disponiveis.length === 0
                                ? "Nenhuma disponível"
                                : "Selecione uma organização…"}
                        </option>
                        {disponiveis.map((t) => (
                           <option
                              key={t.organizacao_id}
                              value={t.organizacao_id}
                           >
                              {tenantSigla(t.organizacao_id, t)} —{" "}
                              {t.organizacao.sigla_3}
                              {t.active ? "" : " (inativo)"}
                           </option>
                        ))}
                     </Select>
                     <Button
                        size="sm"
                        type="submit"
                        color="dark"
                        className="shrink-0 text-xs"
                        // Em voo, `aria-disabled` (não `disabled`): o botão
                        // focado por teclado perderia o foco para o `body`.
                        disabled={valor === "" || removendo !== null}
                        aria-disabled={associando !== null}
                        aria-busy={associando !== null}
                     >
                        {associando !== null ? (
                           <>
                              <Spinner
                                 size="sm"
                                 color="white"
                                 className="mr-2"
                              />
                              Associando…
                           </>
                        ) : (
                           "Associar"
                        )}
                     </Button>
                  </div>
                  {tenantsError && (
                     <p role="alert" className="text-xs text-red-600">
                        Não foi possível carregar as organizações.{" "}
                        <button
                           type="button"
                           onClick={onRetryTenants}
                           disabled={tenantsFetching}
                           className="min-h-[24px] font-semibold underline underline-offset-2 disabled:opacity-50"
                        >
                           Tentar novamente
                        </button>
                     </p>
                  )}
                  {!tenantsLoading &&
                     !tenantsError &&
                     disponiveis.length === 0 && (
                        <p className="text-xs text-slate-500">
                           {tenants.length === 0
                              ? "Nenhum tenant registrado."
                              : "Todas as organizações já operam este projeto."}
                        </p>
                     )}
               </form>
            </div>
         </ModalBody>
         <ModalFooter className="justify-end">
            <Button
               className="text-xs"
               size="sm"
               ref={fecharRef}
               color="light"
               onClick={fechar}
               disabled={isBusy}
            >
               Fechar
            </Button>
         </ModalFooter>
      </Modal>
   );
}
