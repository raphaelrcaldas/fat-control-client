"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import clsx from "clsx";
import { FaSave } from "react-icons/fa";
import { useToast } from "@/app/context/toast";
import {
   useOrcamento,
   useOrcamentoLogs,
   useCreateOrcamento,
   useUpdateOrcamento,
} from "@/hooks/queries/useOrcamento";
import { AuditChange, AuditChanges } from "@/components/audit/AuditChanges";
import {
   AuditTimeline,
   AuditTimelineItem,
   auditTone,
} from "@/components/audit/AuditTimelineItem";
import { AuditTimelineSkeleton } from "@/components/audit/AuditTimelineSkeleton";
import { AuditValueDelta } from "@/components/audit/AuditValueDelta";
import { realCurrency } from "utils/financeiro";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/native-select";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import type { OrcamentoLog } from "services/routes/cegep/orcamento";
import { OrcamentoFormSkeleton } from "./OrcamentoFormSkeleton";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { getDefaultFiscalYear, getFiscalYears } from "../fiscalYears";
import { DetailHeader } from "@/components/header/DetailHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import {
   confirmarSaida,
   useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";
import { useVoltar } from "@/hooks/useVoltar";

const ACTION_LABEL: Record<string, string> = {
   create: "Criação",
   update: "Atualização",
};

export default function OrcamentoAnualPage() {
   const searchParams = useSearchParams();
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const canCreate = hasPerm("cegep.orcamento", "create");
   const canUpdate = hasPerm("cegep.orcamento", "update");

   const yearsRange = useMemo(() => getFiscalYears(), []);

   const anoParam = Number(searchParams.get("ano"));
   const initialAno = yearsRange.includes(anoParam)
      ? anoParam
      : getDefaultFiscalYear();

   const [ano, setAno] = useState<number>(initialAno);
   // Estado dos valores armazenado em centavos (inteiro) para mascara precisa
   const [totalCents, setTotalCents] = useState(0);
   const [aberturaCents, setAberturaCents] = useState(0);
   const [fechamentoCents, setFechamentoCents] = useState(0);
   // Os três valores carregados (ou salvos) por último, em centavos.
   const [base, setBase] = useState({ total: 0, abertura: 0, fechamento: 0 });
   const isDirty =
      totalCents !== base.total ||
      aberturaCents !== base.abertura ||
      fechamentoCents !== base.fechamento;
   useUnsavedChangesGuard({ enabled: isDirty });
   const urlGestaoFiscal = `/cegep/comiss?tab=gestao_fiscal&ano=${ano}`;
   const { voltar } = useVoltar(urlGestaoFiscal);

   const {
      data: orcamento,
      isLoading,
      isFetching,
      isError,
      isPlaceholderData,
      refetch,
   } = useOrcamento(ano);
   // Com o dado do ano anterior em tela (placeholder), o formulário fica
   // travado e o histórico espera: `orcamento.id` ainda é o do outro exercício.
   const {
      data: logs = [],
      isLoading: logsLoading,
      isError: logsError,
      isFetching: logsFetching,
      refetch: refetchLogs,
   } = useOrcamentoLogs(isPlaceholderData ? undefined : orcamento?.id);

   const createMutation = useCreateOrcamento();
   const updateMutation = useUpdateOrcamento();

   // Com alteração o digitado fica quando o orçamento recarrega; o dado
   // provisório do ano anterior não entra. Com alteração o exercício também não
   // troca, então o digitado não vai parar em outro ano. `ano` é dependência
   // porque dois exercícios sem teto em cache têm o mesmo dado (`null`).
   useEffect(() => {
      if (isPlaceholderData) return;
      const nova = {
         total: Math.round((orcamento?.total ?? 0) * 100),
         abertura: Math.round((orcamento?.abertura ?? 0) * 100),
         fechamento: Math.round((orcamento?.fechamento ?? 0) * 100),
      };
      setBase(nova);
      if (isDirty) return;
      setTotalCents(nova.total);
      setAberturaCents(nova.abertura);
      setFechamentoCents(nova.fechamento);
   }, [ano, orcamento, isPlaceholderData]);

   const totalNum = totalCents / 100;
   const aberturaNum = aberturaCents / 100;
   const fechamentoNum = fechamentoCents / 100;
   const distribuidoCents = aberturaCents + fechamentoCents;
   const diffCents = totalCents - distribuidoCents;
   const isBalanced = diffCents === 0 && totalCents > 0;
   const pct = (cents: number) =>
      totalCents > 0 ? (cents / totalCents) * 100 : 0;
   const [corTexto, corBarra] = isBalanced
      ? ["text-green-700", "bg-green-600"]
      : diffCents < 0
        ? ["text-red-700", "bg-red-600"]
        : ["text-yellow-700", "bg-yellow-500"];

   // O exercício pode já ter teto (editar) ou não (cadastrar)
   const canSave = orcamento ? canUpdate : canCreate;
   const isSaving = createMutation.isPending || updateMutation.isPending;

   async function handleSave() {
      const payload = {
         ano_ref: ano,
         total: totalNum,
         abertura: aberturaNum,
         fechamento: fechamentoNum,
      };

      try {
         if (orcamento) {
            await updateMutation.mutateAsync({
               id: orcamento.id,
               payload,
               previousAnoRef: orcamento.ano_ref,
            });
         } else {
            await createMutation.mutateAsync(payload);
         }
         // O digitado durante o envio difere do enviado: segue pendente.
         setBase({
            total: totalCents,
            abertura: aberturaCents,
            fechamento: fechamentoCents,
         });
         push({
            title: "Sucesso!",
            message: "Orçamento salvo com sucesso.",
            type: "success",
         });
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao salvar orçamento";
         push({ title: "Erro", message, type: "error" });
      }
   }

   function handleYearChange(newYear: number) {
      if (isDirty) {
         push({
            title: "Alterações não salvas",
            message:
               "Salve ou cancele as alterações antes de trocar o exercício.",
            type: "warning",
         });
         return;
      }
      setAno(newYear);
   }

   function handleBack() {
      if (!confirmarSaida()) return;
      voltar();
   }

   const cabecalho = (
      <DetailHeader
         backHref={urlGestaoFiscal}
         backLabel="Comissionamentos"
         onBack={handleBack}
         eyebrow="Gestão Fiscal"
         title="Teto Orçamentário"
      />
   );

   if (!canCreate && !canUpdate) {
      return (
         <div className="flex w-full justify-center">
            <div className="flex w-full max-w-7xl flex-col gap-2">
               {cabecalho}
               <div className="rounded border border-slate-200 bg-white p-10 text-center shadow-sm">
                  <p className="text-xs font-medium text-gray-700">
                     Você não tem permissão para editar o teto orçamentário.
                  </p>
               </div>
            </div>
         </div>
      );
   }

   return (
      <div className="flex w-full justify-center">
         <div className="flex w-full max-w-7xl flex-col gap-2">
            {cabecalho}

            {/* CARD DE EDIÇÃO */}
            <div className="rounded border border-slate-200 bg-white shadow-sm">
               {isLoading ? (
                  <OrcamentoFormSkeleton />
               ) : isError && !orcamento ? (
                  // Sem isto o formulário abriria zerado e "Salvar" criaria um
                  // orçamento por cima de um que só não foi lido.
                  <ErrorState
                     embedded
                     title={`Não foi possível carregar o orçamento de ${ano}`}
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               ) : (
                  <div
                     className={clsx(
                        "divide-y divide-slate-200 transition-opacity",
                        isPlaceholderData && "opacity-50"
                     )}
                  >
                     <div className="grid grid-cols-2 gap-x-4 p-3.5">
                        <Field id="ano" label="Exercício">
                           <NativeSelect
                              value={ano}
                              onChange={(e) =>
                                 handleYearChange(Number(e.target.value))
                              }
                           >
                              {yearsRange.map((y) => (
                                 <option key={y} value={y}>
                                    {y}
                                 </option>
                              ))}
                           </NativeSelect>
                        </Field>
                        <Field id="total" label="Orçamento total" required>
                           <MoneyInput
                              value={totalCents || null}
                              onChange={(c) => setTotalCents(c ?? 0)}
                              disabled={isPlaceholderData || !canSave}
                           />
                        </Field>
                     </div>

                     <div className="p-3.5">
                        <h2 className="mb-3 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                           Distribuição de cotas
                        </h2>
                        <div className="grid grid-cols-2 gap-x-4">
                           <Field
                              id="abertura"
                              label="Aberturas"
                              hint={`${Math.round(pct(aberturaCents))}% do total`}
                           >
                              <MoneyInput
                                 value={aberturaCents || null}
                                 onChange={(c) => setAberturaCents(c ?? 0)}
                                 disabled={isPlaceholderData || !canSave}
                              />
                           </Field>
                           <Field
                              id="fechamento"
                              label="Fechamentos"
                              hint={`${Math.round(pct(fechamentoCents))}% do total`}
                           >
                              <MoneyInput
                                 value={fechamentoCents || null}
                                 onChange={(c) => setFechamentoCents(c ?? 0)}
                                 disabled={isPlaceholderData || !canSave}
                              />
                           </Field>
                        </div>
                        <div className="mt-3.5 mb-1.5 flex flex-wrap justify-between gap-x-2 text-xs">
                           <span className="text-slate-600">
                              Distribuído{" "}
                              <span className="font-semibold text-slate-900">
                                 {realCurrency(distribuidoCents / 100)}
                              </span>
                           </span>
                           {(totalCents > 0 || distribuidoCents > 0) && (
                              <span className={clsx("font-semibold", corTexto)}>
                                 {isBalanced
                                    ? "100% alocado"
                                    : diffCents > 0
                                      ? `Faltam ${realCurrency(diffCents / 100)}`
                                      : `Excede ${realCurrency(-diffCents / 100)}`}
                              </span>
                           )}
                        </div>
                        {/* `floor`: 99,9% não enche a barra. */}
                        <Progress
                           value={Math.floor(pct(distribuidoCents))}
                           label="Cotas distribuídas"
                           barClassName={corBarra}
                           className="h-2.5"
                        />
                     </div>

                     <div className="space-y-2 px-3.5 py-3">
                        {!canSave && !isPlaceholderData && (
                           <p className="text-xs text-slate-600">
                              {orcamento
                                 ? "Seu perfil não permite alterar o teto deste exercício."
                                 : "Seu perfil não permite cadastrar o teto deste exercício."}
                           </p>
                        )}
                        <div className="flex justify-end gap-2">
                           <Button
                              variant="outline"
                              size="sm"
                              onClick={handleBack}
                              disabled={isSaving}
                           >
                              Cancelar
                           </Button>
                           <Button
                              size="sm"
                              onClick={handleSave}
                              disabled={
                                 isSaving ||
                                 !isBalanced ||
                                 isPlaceholderData ||
                                 !canSave
                              }
                              aria-busy={isSaving}
                           >
                              {isSaving ? (
                                 <>
                                    <Spinner />
                                    Salvando…
                                 </>
                              ) : (
                                 <>
                                    <FaSave aria-hidden />
                                    Salvar
                                 </>
                              )}
                           </Button>
                        </div>
                     </div>
                  </div>
               )}
            </div>

            {/* HISTÓRICO */}
            <div className="rounded border border-slate-200 bg-white shadow-sm">
               <h2 className="px-3.5 pt-3.5 text-xs font-semibold tracking-wide text-slate-700 uppercase">
                  Histórico de alterações
               </h2>
               <div className="px-3.5 pt-2.5 pb-3.5">
                  {isLoading ? (
                     <AuditTimelineSkeleton linhasPorEvento={[1, 1, 1]} />
                  ) : isError && !orcamento ? (
                     <p className="py-6 text-center text-xs text-gray-500">
                        Histórico indisponível: o orçamento não foi carregado.
                     </p>
                  ) : !orcamento ? (
                     <p className="py-6 text-center text-xs text-gray-500">
                        Nenhum orçamento cadastrado para este ano.
                     </p>
                  ) : isPlaceholderData || logsLoading ? (
                     <AuditTimelineSkeleton linhasPorEvento={[1, 1, 1]} />
                  ) : logsError && logs.length === 0 ? (
                     <ErrorState
                        embedded
                        compact
                        title="Não foi possível carregar o histórico"
                        onRetry={refetchLogs}
                        retrying={logsFetching}
                     />
                  ) : logs.length === 0 ? (
                     <p className="py-6 text-center text-xs text-gray-500">
                        Sem registros de alteração.
                     </p>
                  ) : (
                     <AuditTimeline events={logs}>
                        {(log) => <OrcamentoLogEntry key={log.id} log={log} />}
                     </AuditTimeline>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}

function OrcamentoLogEntry({ log }: { log: OrcamentoLog }) {
   const action = ACTION_LABEL[log.action] ?? log.action;
   const before = log.before;
   const after = log.after;

   const diffs: { label: string; before?: number; after?: number }[] = [];
   if (after) {
      const keys: (keyof typeof after)[] = ["total", "abertura", "fechamento"];
      const labels: Record<string, string> = {
         total: "Total",
         abertura: "Abertura",
         fechamento: "Fechamento",
      };
      for (const k of keys) {
         const b = before ? (before[k] as number) : undefined;
         const a = after[k] as number;
         if (b !== a) diffs.push({ label: labels[k], before: b, after: a });
      }
   }

   return (
      <AuditTimelineItem
         tone={auditTone(log.action)}
         label={action}
         timestamp={log.timestamp}
         user={log.user}
      >
         {diffs.length > 0 && (
            <AuditChanges>
               {diffs.map((d) => (
                  <AuditChange key={d.label} label={d.label}>
                     <AuditValueDelta
                        before={
                           d.before === undefined
                              ? null
                              : realCurrency(d.before)
                        }
                        after={realCurrency(d.after ?? 0)}
                     />
                  </AuditChange>
               ))}
            </AuditChanges>
         )}
      </AuditTimelineItem>
   );
}
