"use client";

import { useRef, useState } from "react";
import clsx from "clsx";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/native-select";
import type { PropostaLinha } from "services/routes/cegep/propostas";
import { realCurrency } from "utils/financeiro";
import type { LinhaDraft } from "../draftReducer";
import { getFiscalYears } from "../../../fiscalYears";

interface EditLinhaModalProps {
   /** `null` fecha o modal. */
   linha: LinhaDraft | null;
   anoSelecionado: number;
   /** Exercício da proposta — impõe o ano da abertura. */
   anoRef: number;
   onClose: () => void;
   onSave: (linhaId: string, patch: Partial<PropostaLinha>) => void;
}

/**
 * Quantidades de ajuda de custo aceitas pelo domínio — as mesmas do formulário
 * de comissionamento (`ComissForm`: `step 0.5`, teto 2, zero reprova). Lista
 * fechada em botões: com quatro opções, o `input[type=number]` só entregava
 * setinhas minúsculas e a chance de deixar 0.
 */
const QTDS_AJUDA = [0.5, 1, 1.5, 2] as const;

const formatQtd = (q: number): string => q.toLocaleString("pt-BR");

/**
 * Edição de uma linha. O formulário é 100% local (valores em centavos) e só
 * toca o rascunho no "Aplicar" — digitar aqui não pode redesenhar a tabela nem
 * recalcular os cartões a cada tecla.
 *
 * A janela fica sempre montada (controlada por `open`), para o foco voltar a
 * quem a abriu; quem reseta o formulário a cada linha é o `LinhaFormContent`,
 * com `key={linha.localId}`.
 */
export function EditLinhaModal({
   linha,
   anoSelecionado,
   anoRef,
   onClose,
   onSave,
}: EditLinhaModalProps) {
   const primeiroCampoRef = useRef<HTMLInputElement>(null);

   return (
      <Dialog open={!!linha} onOpenChange={onClose}>
         <DialogContent size="2xl" initialFocus={primeiroCampoRef}>
            {linha && (
               <LinhaFormContent
                  key={linha.localId}
                  linha={linha}
                  anoSelecionado={anoSelecionado}
                  anoRef={anoRef}
                  onClose={onClose}
                  onSave={onSave}
                  primeiroCampoRef={primeiroCampoRef}
               />
            )}
         </DialogContent>
      </Dialog>
   );
}

interface LinhaFormContentProps {
   linha: LinhaDraft;
   anoSelecionado: number;
   anoRef: number;
   onClose: () => void;
   onSave: (linhaId: string, patch: Partial<PropostaLinha>) => void;
   primeiroCampoRef: React.RefObject<HTMLInputElement | null>;
}

function LinhaFormContent({
   linha,
   anoSelecionado,
   anoRef,
   onClose,
   onSave,
   primeiroCampoRef,
}: LinhaFormContentProps) {
   // `null` é o campo esvaziado; vale zero na conta.
   const [baseAb, setBaseAbCents] = useState<number | null>(
      Math.round((linha.base_ab ?? 0) * 100)
   );
   const baseAbCents = baseAb ?? 0;
   const [qtdAb, setQtdAb] = useState(linha.qtd_ab ?? 0);
   // A abertura é SEMPRE o exercício da proposta: uma proposta de 2026 não
   // planeja comissionamento que começa em outro ano. Não é campo, é fato.
   const anoAb = anoRef;

   const [baseFc, setBaseFcCents] = useState<number | null>(
      Math.round((linha.base_fc ?? 0) * 100)
   );
   const baseFcCents = baseFc ?? 0;
   const [qtdFc, setQtdFc] = useState(linha.qtd_fc ?? 0);
   const [anoFc, setAnoFc] = useState(linha.ano_fc || anoRef);

   const valorAb = (baseAbCents / 100) * qtdAb;
   const valorFc = (baseFcCents / 100) * qtdFc;
   const subtotal = valorAb + valorFc;

   const impactoNoAno =
      (anoAb === anoSelecionado ? valorAb : 0) +
      (anoFc === anoSelecionado ? valorFc : 0);

   // Mesmas travas do `ComissForm`: quantidade zerada e valor zerado não são
   // planejamento, são linha esquecida. Bloqueiam o "Aplicar" e dizem por quê.
   const qtdAbOk = qtdAb > 0;
   const qtdFcOk = qtdFc > 0;
   const baseAbOk = baseAbCents > 0;
   const baseFcOk = baseFcCents > 0;
   const ordemOk = !anoFc || anoFc >= anoAb;

   const erros: string[] = [];
   if (!anoFc) erros.push("Escolha o exercício do fechamento.");
   if (!ordemOk)
      erros.push("O fechamento não pode cair antes do exercício da abertura.");
   if (!qtdAbOk || !qtdFcOk)
      erros.push("Escolha a quantidade de ajudas nas duas pernas.");
   if (!baseAbOk || !baseFcOk)
      erros.push("O valor-base não pode ficar zerado.");

   const podeSalvar = erros.length === 0;

   function aplicar() {
      if (!podeSalvar) return;
      onSave(linha.localId, {
         base_ab: baseAbCents / 100,
         qtd_ab: qtdAb,
         ano_ab: anoAb,
         base_fc: baseFcCents / 100,
         qtd_fc: qtdFc,
         ano_fc: anoFc,
      });
   }

   const militar = linha.user;

   return (
      <>
         <DialogHeader>
            <DialogTitle>Editar linha</DialogTitle>
            <DialogDescription className="uppercase">
               {militar
                  ? [
                       militar.p_g,
                       militar.quadro,
                       militar.esp,
                       militar.nome_guerra,
                    ]
                       .filter(Boolean)
                       .join(" ")
                  : `Militar #${linha.user_id}`}
            </DialogDescription>
         </DialogHeader>
         <DialogBody className="space-y-4 max-md:p-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-0">
               <Perna
                  titulo="Abertura"
                  cor="text-emerald-800"
                  ponto="bg-emerald-500"
                  className="md:pr-5"
                  idPrefix="ab"
                  base={baseAb}
                  onBaseChange={setBaseAbCents}
                  baseOk={baseAbOk}
                  qtd={qtdAb}
                  onQtdChange={setQtdAb}
                  qtdOk={qtdAbOk}
                  ano={anoAb}
                  fixo
                  valor={valorAb}
                  anoSelecionado={anoSelecionado}
                  inputRef={primeiroCampoRef}
               />

               <Perna
                  titulo="Fechamento"
                  cor="text-orange-800"
                  ponto="bg-orange-500"
                  className="border-t border-slate-200 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5"
                  idPrefix="fc"
                  base={baseFc}
                  onBaseChange={setBaseFcCents}
                  baseOk={baseFcOk}
                  qtd={qtdFc}
                  onQtdChange={setQtdFc}
                  qtdOk={qtdFcOk}
                  ano={anoFc}
                  onAnoChange={setAnoFc}
                  anoMin={anoAb}
                  anoInvalido={!ordemOk}
                  valor={valorFc}
                  anoSelecionado={anoSelecionado}
               />
            </div>

            {/* Duas pernas no mesmo exercício: um número só, dito uma vez —
                repeti-lo sugere que são valores diferentes. */}
            <p className="flex flex-wrap justify-between gap-x-3 border-t border-slate-200 pt-3 text-xs text-slate-600">
               {Math.abs(impactoNoAno - subtotal) < 0.005 ? (
                  <span>
                     Subtotal da linha, todo em {anoSelecionado}:{" "}
                     <strong className="font-semibold text-slate-900 tabular-nums">
                        {realCurrency(subtotal)}
                     </strong>
                  </span>
               ) : (
                  <>
                     <span>
                        Impacta {anoSelecionado} em{" "}
                        <strong className="font-semibold text-slate-900 tabular-nums">
                           {realCurrency(impactoNoAno)}
                        </strong>
                     </span>
                     <span>
                        Subtotal da linha{" "}
                        <strong className="font-semibold text-slate-900 tabular-nums">
                           {realCurrency(subtotal)}
                        </strong>
                     </span>
                  </>
               )}
            </p>

            {erros.length > 0 && (
               <Alert tone="danger">
                  <ul className="space-y-0.5">
                     {erros.map((e) => (
                        <li key={e}>{e}</li>
                     ))}
                  </ul>
               </Alert>
            )}
         </DialogBody>
         <DialogFooter>
            <Button variant="outline" size="sm" onClick={onClose}>
               Cancelar
            </Button>
            <Button size="sm" onClick={aplicar} disabled={!podeSalvar}>
               Aplicar ao cenário
            </Button>
         </DialogFooter>
      </>
   );
}

interface PernaProps {
   titulo: string;
   /** Cor do título e do ponto que identifica a perna. */
   cor: string;
   ponto: string;
   className: string;
   idPrefix: string;
   /** Valor-base em centavos; `null` = campo vazio. */
   base: number | null;
   onBaseChange: (cents: number | null) => void;
   baseOk: boolean;
   qtd: number;
   onQtdChange: (qtd: number) => void;
   qtdOk: boolean;
   /** Exercício da perna; `0` = ainda não escolhido. */
   ano: number;
   /** Ausente quando o exercício é fixo (abertura). */
   onAnoChange?: (ano: number) => void;
   /** Exercício imposto pela proposta — exibido, não escolhido. */
   fixo?: boolean;
   /** Piso do fechamento: não faz sentido fechar antes de abrir. */
   anoMin?: number;
   /** Fechamento antes da abertura — marca o campo, o texto vai no alerta. */
   anoInvalido?: boolean;
   valor: number;
   anoSelecionado: number;
   /** Só a "Abertura" recebe: é o foco inicial da janela. */
   inputRef?: React.Ref<HTMLInputElement>;
}

const ROTULO = "mb-1.5 block font-semibold";

function Perna({
   titulo,
   cor,
   ponto,
   className,
   idPrefix,
   base,
   onBaseChange,
   baseOk,
   qtd,
   onQtdChange,
   qtdOk,
   ano,
   onAnoChange,
   fixo = false,
   anoMin,
   anoInvalido = false,
   valor,
   anoSelecionado,
   inputRef,
}: PernaProps) {
   const noExercicio = ano === anoSelecionado;
   // Exercícios oferecidos — os mesmos do resto do módulo de comissionamentos.
   // Lido no render: a lista não pode ficar velha na virada do ano.
   const anosFiscais = getFiscalYears(ano ? [ano] : []);

   return (
      <section
         aria-label={titulo}
         className={clsx("min-w-0 space-y-3", className)}
      >
         <h3
            className={clsx(
               "flex items-center gap-2 text-xs font-semibold",
               cor
            )}
         >
            <span aria-hidden className={clsx("size-2 rounded-full", ponto)} />
            {titulo}
         </h3>

         <div>
            <Label htmlFor={`${idPrefix}-base`} className={ROTULO}>
               Valor-base
            </Label>
            <MoneyInput
               id={`${idPrefix}-base`}
               ref={inputRef}
               value={base}
               onChange={onBaseChange}
               aria-invalid={!baseOk}
            />
         </div>

         <div>
            <span
               aria-hidden
               className={clsx("text-foreground text-xs", ROTULO)}
            >
               Qtd. ajudas
            </span>
            <SegmentedControl
               ariaLabel={`Qtd. ajudas (${titulo})`}
               sizing="sm"
               className={clsx("tabular-nums", !qtdOk && "ring-1 ring-red-400")}
               options={QTDS_AJUDA.map((q) => ({
                  value: String(q),
                  label: formatQtd(q),
               }))}
               value={String(qtd)}
               onChange={(q) => onQtdChange(Number(q))}
            />
         </div>

         <div>
            {/* Lista fechada de exercícios — a proposta planeja por ANO. */}
            {fixo ? (
               // Abertura: a proposta É de um exercício, então abrir fora dele
               // não existe. Campo lido, não escolhido.
               <>
                  <span className={clsx("text-foreground text-xs", ROTULO)}>
                     Exercício
                  </span>
                  <p className="border border-transparent py-2 text-xs text-slate-900 tabular-nums">
                     {ano}{" "}
                     <span className="text-slate-500">
                        · exercício da proposta
                     </span>
                  </p>
               </>
            ) : (
               <>
                  <Label htmlFor={`${idPrefix}-ano`} className={ROTULO}>
                     Exercício
                  </Label>
                  <NativeSelect
                     id={`${idPrefix}-ano`}
                     value={ano || ""}
                     onChange={(e) => onAnoChange?.(Number(e.target.value))}
                     aria-invalid={anoInvalido || !ano}
                     className="tabular-nums"
                  >
                     <option value="" disabled>
                        Selecione
                     </option>
                     {anosFiscais
                        .filter((y) => !anoMin || y >= anoMin)
                        .map((y) => (
                           <option key={y} value={y}>
                              {y}
                           </option>
                        ))}
                  </NativeSelect>
               </>
            )}
         </div>

         <div className="flex flex-wrap justify-between gap-x-2 text-xs">
            <span className="text-slate-500 tabular-nums">
               {formatQtd(qtd)} × {realCurrency((base ?? 0) / 100)}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">
               {realCurrency(valor)}
            </span>
         </div>
         <p
            className={clsx(
               "text-xs",
               ano && !noExercicio ? "text-amber-800" : "text-slate-500"
            )}
         >
            {ano
               ? noExercicio
                  ? `Impacta ${anoSelecionado}`
                  : `Cai em ${ano}, fora do exercício`
               : "Sem exercício"}
         </p>
      </section>
   );
}
