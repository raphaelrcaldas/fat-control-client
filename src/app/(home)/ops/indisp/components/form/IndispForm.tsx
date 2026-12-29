"use client";

import { useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { useAuth } from "@/app/context/auth";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { Historico } from "@/components/audit/Historico";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
   getIndispOption,
   INDISP_OPTIONS,
   type IndispMtv,
} from "@/constants/ops/indisponibilidades";
import { formatPgDisplay } from "@/constants/militar/postos";
import {
   useCreateIndisp,
   useDeleteIndisp,
   useIndispActionLogs,
   useUpdateIndisp,
} from "@/hooks/queries/useIndisps";
import type { CrewIndisp, IndispType } from "services/routes/indisps";
import { daysInclusive, formatDateFull, todayIso } from "utils/dateHandler";
import { contar } from "utils/plural";

const ROTULOS = {
   date_start: "Data Início",
   date_end: "Data Fim",
   mtv: "Motivo",
   obs: "Observações",
};

const schema = z
   .object({
      mtv: z.string().min(1, "Escolha um motivo"),
      date_start: z
         .string()
         .min(1, "Informe a data")
         // Ano pela metade ("0002") também é data completa para o navegador.
         .refine((v) => v >= "1900", "Confira o ano"),
      date_end: z.string().min(1, "Informe a data"),
      obs: z.string(),
   })
   .refine((v) => v.date_end >= v.date_start, {
      message: "Fim antes do início",
      path: ["date_end"],
   });

interface IndispFormProps {
   trip: CrewIndisp;
   indisp: IndispType | null;
   readOnly: boolean;
   /** Data que a criação já nasce preenchendo (vaga "+" da grade). */
   initialDate?: string;
   onClose: () => void;
}

export function IndispForm({
   trip,
   indisp,
   readOnly,
   initialDate,
   onClose,
}: IndispFormProps) {
   /**
    * Espelha `ensure_org_permission_or_owner` do backend: **dono OU
    * permissão**, e a permissão é por AÇÃO, uma a uma.
    *
    * Só o "Adicionar" era gateado, então quem tinha apenas `ops.indisp.create`
    * via "Atualizar" e "Excluir" e levava 403 ao clicar — a tela prometia o
    * que a API recusa. Gatear só por permissão também estaria errado no outro
    * sentido: o militar sem role perderia o botão da PRÓPRIA
    * indisponibilidade, que o backend deixa passar por ser dele.
    */
   const { hasPerm } = usePermBased();
   const { userId } = useAuth();
   const isOwner = userId !== null && userId === trip.user.id;
   const podeGravar =
      isOwner || hasPerm("ops.indisp", indisp ? "update" : "create");
   const podeExcluir = isOwner || hasPerm("ops.indisp", "delete");
   // Sem nenhuma das duas, editar campo não leva a lugar nenhum: a tela
   // assume a consulta em vez de oferecer um formulário que não salva.
   const somenteLeitura = readOnly || (!podeGravar && !podeExcluir);
   // Espelha o gate de `GET /indisp/{id}/logs` (dono OU `ops.indisp.view`), mais
   // restrito que o do `GET /indisp/{id}`. Sem ele o backend responde 403 e a
   // seção de histórico cairia em erro.
   const podeVerHistorico = isOwner || hasPerm("ops.indisp", "view");

   const criar = useCreateIndisp();
   const atualizar = useUpdateIndisp();
   const remover = useDeleteIndisp();
   const logs = useIndispActionLogs(indisp?.id, podeVerHistorico);

   const [origem] = useState(() => document.activeElement as HTMLElement);
   const excluida = useRef(false);

   const [padrao] = useState(() => initialDate ?? todayIso());
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         mtv: indisp?.mtv ?? "",
         date_start: indisp?.date_start ?? padrao,
         date_end: indisp?.date_end ?? padrao,
         obs: indisp?.obs ?? "",
      },
   });
   const { errors, isSubmitted } = form.formState;
   const [inicio, fim] = useWatch({
      control: form.control,
      name: ["date_start", "date_end"],
   });
   const dias = daysInclusive(inicio, fim);

   return (
      <JanelaCadastro
         titulo={
            <>
               <span className="uppercase">
                  {formatPgDisplay(trip.user.p_g)}
               </span>{" "}
               <span className="capitalize">{trip.user.nome_guerra}</span>
            </>
         }
         descricao={
            somenteLeitura
               ? "Consultar indisponibilidade"
               : indisp
                 ? "Editar indisponibilidade"
                 : "Nova indisponibilidade"
         }
         form={form}
         novo={!indisp}
         pronto={!indisp}
         rotulos={ROTULOS}
         readOnly={somenteLeitura || !podeGravar}
         salvar={(dados, soAlterados) => {
            const campos = {
               ...dados,
               mtv: dados.mtv as IndispMtv,
               obs: dados.obs.trim() || null,
            };
            return indisp
               ? atualizar.mutateAsync({
                    id: indisp.id,
                    ...soAlterados(campos),
                 } as IndispType)
               : criar.mutateAsync({ ...campos, user_id: trip.user.id });
         }}
         salvo={`Indisponibilidade ${indisp ? "atualizada" : "cadastrada"}.`}
         exclusao={
            indisp && podeExcluir && !somenteLeitura
               ? {
                    titulo: "Excluir indisponibilidade",
                    descricao: `${getIndispOption(indisp.mtv)?.label ?? indisp.mtv}, de ${formatDateFull(indisp.date_start)} a ${formatDateFull(indisp.date_end)}.`,
                    excluir: async () => {
                       await remover.mutateAsync(indisp.id!);
                       excluida.current = true;
                    },
                    excluido: "Indisponibilidade excluída.",
                 }
               : undefined
         }
         aposFormulario={
            indisp &&
            podeVerHistorico && (
               <div className="mt-4">
                  <Historico
                     title="Histórico"
                     // No celular o corpo do modal já rola; um teto próprio na
                     // trilha criaria duas barras aninhadas.
                     maxHeight="max-h-none sm:max-h-48"
                     logs={logs.data}
                     createdAt={indisp.created_at}
                     createdBy={indisp.user_created}
                     fieldLabels={ROTULOS}
                     formatFieldValue={(field, value) =>
                        field === "mtv"
                           ? getIndispOption(value)?.label || value
                           : value
                     }
                     // A falha sobe junto: como lista vazia, o registro pareceria
                     // nunca ter sido alterado.
                     isError={logs.isError}
                     isRetrying={logs.isFetching}
                     onRetry={logs.refetch}
                  />
               </div>
            )
         }
         // Quem abriu pode ter saído da tela (registro excluído) ou ser a vaga
         // "+", fora do teclado: aí o foco vai para os filtros da lista ou para a grade.
         finalFocus={() => {
            setTimeout(() => {
               const alvo =
                  !excluida.current &&
                  origem.isConnected &&
                  origem !== document.body &&
                  origem.tabIndex >= 0
                     ? origem
                     : (document.getElementById("filtro-de") ??
                       document.querySelector<HTMLElement>(
                          '[aria-label^="Grade de indisponibilidades"]'
                       ));
               alvo?.focus({ preventScroll: true });
            });
            return false;
         }}
         onClose={onClose}
      >
         {somenteLeitura && (
            <p className="rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
               Registro disponível apenas para consulta.
            </p>
         )}

         <Field id="indisp-mtv" label="Motivo" error={errors.mtv}>
            <NativeSelect {...form.register("mtv")}>
               <option value="" disabled>
                  Selecione um motivo
               </option>
               {INDISP_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                     {item.label}
                  </option>
               ))}
            </NativeSelect>
         </Field>

         <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-2 sm:gap-3">
            <Field id="indisp-inicio" label="Início" error={errors.date_start}>
               <Input
                  type="date"
                  {...form.register("date_start", {
                     deps: ["date_end"],
                     onChange: (e) => {
                        const novo = e.target.value;
                        const atual = form.getValues("date_end");
                        if (novo && atual && atual < novo)
                           form.setValue("date_end", novo, {
                              shouldDirty: true,
                              shouldValidate: isSubmitted,
                           });
                     },
                  })}
               />
            </Field>
            <Field id="indisp-fim" label="Fim" error={errors.date_end}>
               <Input type="date" min={inicio} {...form.register("date_end")} />
            </Field>
            {/* Largura fixa: os campos não se mexem quando a conta some. */}
            <p className="mt-6 flex h-[34px] w-12 items-center text-xs font-semibold whitespace-nowrap text-slate-600 tabular-nums">
               {dias !== null && contar(dias, ["dia", "dias"])}
            </p>
         </div>

         <Field id="indisp-obs" label="Observações" error={errors.obs}>
            <Textarea
               rows={3}
               placeholder="Detalhes, se houver"
               {...form.register("obs")}
            />
         </Field>
      </JanelaCadastro>
   );
}
