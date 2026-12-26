import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiCloudDownload, HiExternalLink, HiTrash } from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { UserSearch } from "@/app/(home)/users/components/searchUser";
import { useToast } from "@/app/context/toast";
import {
   CadastroFooter,
   MilitarDialogHeader,
   SEM_ALTERACAO,
} from "@/components/lista/CadastroDialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import {
   useCreateDadosBancarios,
   useDeleteDadosBancarios,
   useSyncRemuneracaoPortal,
   useUpdateDadosBancarios,
} from "@/hooks/queries";
import type { DadosBancariosWithUser } from "services/routes/cegep/dadosBancarios";
import type { UserPublic } from "services/routes/users";
import {
   fieldErrorsFrom,
   formatSaveError,
   translatePydanticMessage,
   type ApiErrorLabels,
} from "utils/apiErrors";
import {
   isoToMonthInput,
   monthInputToIso,
   previousMonthInput,
   splitMonthInput,
} from "utils/dateHandler";
import { realCurrency } from "utils/financeiro";
import { getYearOptions } from "utils/years";
import { BANCOS_BRASILEIROS, MESES_PT } from "../constants/bancos";
import {
   dadosBancariosSchema,
   type DadosBancariosForm,
} from "../schemas/dadosBancariosSchema";

const ROTULOS: ApiErrorLabels = {
   fields: {
      user_id: "Militar",
      banco: "Banco",
      codigo_banco: "Código do banco",
      agencia: "Agência",
      conta: "Conta",
      remuneracao: "Remuneração",
      mes_ano: "Mês/Ano",
      aux_transp: "Auxílio-transporte",
   },
};

const centavos = (valor: number | null | undefined) =>
   valor == null ? null : Math.round(Number(valor) * 100);
const reais = (cents: number | null) => (cents === null ? null : cents / 100);

/** Conta e remuneração de um militar. Sem `dados`, cadastro: começa pela escolha
 *  do militar. Sem permissão de gravar, só leitura. */
export function DadosBancariosModal({
   dados,
   cadastrados,
   onClose,
}: {
   dados?: DadosBancariosWithUser;
   /** Quem já tem conta: aparece na busca sem poder ser escolhido. */
   cadastrados?: number[];
   onClose: () => void;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const readOnly = !hasPerm(
      "cegep.dados_bancarios",
      dados ? "update" : "create"
   );

   const criacao = useCreateDadosBancarios();
   const edicao = useUpdateDadosBancarios();
   const exclusao = useDeleteDadosBancarios();
   const portal = useSyncRemuneracaoPortal();
   const salvando = criacao.isPending || edicao.isPending;
   const ocupado = salvando || exclusao.isPending;

   const [militar, setMilitar] = useState<UserPublic | null>(
      dados?.user ?? null
   );
   const [excluindo, setExcluindo] = useState(false);
   const [descartando, setDescartando] = useState(false);
   const enviando = useRef(false);
   const buscaRef = useRef<HTMLInputElement>(null);

   const {
      register,
      handleSubmit,
      getValues,
      watch,
      setValue,
      setError,
      clearErrors,
      setFocus,
      formState: { errors, isDirty },
   } = useForm<DadosBancariosForm>({
      resolver: zodResolver(dadosBancariosSchema),
      defaultValues: {
         codigo_banco: dados?.codigo_banco ?? "",
         agencia: dados?.agencia ?? "",
         conta: dados?.conta ?? "",
         // Registro sem mês abre sem mês: preenchê-lo gravaria uma referência
         // que ninguém escolheu.
         ...splitMonthInput(
            dados ? isoToMonthInput(dados.mes_ano) : previousMonthInput()
         ),
         remuneracao: centavos(dados?.remuneracao),
         aux_transp: centavos(dados?.aux_transp),
      },
   });

   // A etapa que sai leva o foco embora com ela.
   useEffect(() => {
      if (dados) return;
      if (militar) setFocus("codigo_banco");
      else buscaRef.current?.focus();
   }, [dados, militar, setFocus]);

   // O que já está gravado continua escolhido, mesmo fora das listas.
   const bancos =
      !dados || BANCOS_BRASILEIROS.some((b) => b.codigo === dados.codigo_banco)
         ? BANCOS_BRASILEIROS
         : [
              { codigo: dados.codigo_banco, nome: dados.banco },
              ...BANCOS_BRASILEIROS,
           ];
   const anoGravado = Number(splitMonthInput(dados?.mes_ano ?? "").ano);
   const anos = getYearOptions({ incluir: anoGravado ? [anoGravado] : [] });

   async function salvar(form: DadosBancariosForm) {
      // Enter envia o formulário mesmo sem o botão Salvar em tela, e o segundo de
      // dois cliques chega antes de o botão desabilitar.
      if (
         readOnly ||
         !isDirty ||
         !militar ||
         portal.isPending ||
         enviando.current
      )
         return;
      const { mes, ano, codigo_banco, remuneracao, aux_transp, ...conta } =
         form;
      const data = {
         ...conta,
         codigo_banco,
         banco:
            codigo_banco === dados?.codigo_banco
               ? dados.banco
               : bancos.find((b) => b.codigo === codigo_banco)!.nome,
         mes_ano: mes ? monthInputToIso(`${ano}-${mes}`) : null,
         remuneracao: reais(remuneracao),
         aux_transp: reais(aux_transp),
      };
      enviando.current = true;
      try {
         if (dados) await edicao.mutateAsync({ id: dados.id, data });
         else await criacao.mutateAsync({ user_id: militar.id, ...data });
         push({
            message: `Dados bancários ${dados ? "atualizados" : "cadastrados"} com sucesso`,
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         for (const [chave, msg] of Object.entries(
            fieldErrorsFrom(err) ?? {}
         )) {
            const nome = chave.replace(/^body\./, "").split(".")[0];
            const campo =
               { banco: "codigo_banco", mes_ano: "mes" }[nome] ?? nome;
            if (campo in form)
               setError(campo as keyof DadosBancariosForm, {
                  message: translatePydanticMessage(String(msg)),
               });
         }
         push({
            message: formatSaveError(
               err,
               "Erro ao salvar dados bancários",
               ROTULOS
            ),
            type: "error",
         });
      } finally {
         enviando.current = false;
      }
   }

   const mudarValor = (
      nome: "remuneracao" | "aux_transp",
      cents: number | null
   ) => setValue(nome, cents, { shouldDirty: true, shouldValidate: true });

   function buscarNoPortal() {
      const { mes, ano } = getValues();
      if (!mes || !ano) {
         setError(
            mes ? "ano" : "mes",
            { message: "Informe o mês e o ano" },
            { shouldFocus: true }
         );
         return;
      }
      // `mutate`, e não `mutateAsync`: com a janela fechada, a resposta não avisa
      // que preencheu um campo que já não existe.
      portal.mutate(
         { user_id: militar!.id, mes_ano: monthInputToIso(`${ano}-${mes}`) },
         {
            onSuccess: ({ remuneracao_bruta: valor }) => {
               if (valor == null) {
                  push({
                     message:
                        "Portal não retornou remuneração bruta para este mês.",
                     type: "warning",
                  });
                  return;
               }
               mudarValor("remuneracao", centavos(valor));
               push({
                  message: `Remuneração bruta de ${realCurrency(valor)} preenchida. Revise e clique em Salvar.`,
                  type: "success",
               });
            },
            onError: (err) =>
               push({
                  title: "Erro Portal da Transparência",
                  message: err.message,
                  type: "error",
               }),
         }
      );
   }

   async function excluir() {
      try {
         await exclusao.mutateAsync(dados!.id);
         push({
            message: "Dados bancários excluídos com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         push({
            message:
               err instanceof Error
                  ? err.message
                  : "Erro ao excluir dados bancários",
            type: "error",
         });
      } finally {
         setExcluindo(false);
      }
   }

   const referencia = (deps: "mes" | "ano") => ({
      deps: [deps],
      // O erro de um pode ter vindo da falta do outro.
      onChange: () => clearErrors(["mes", "ano"]),
   });

   const fechar = () => (isDirty ? setDescartando(true) : onClose());

   const dinheiro = (nome: "remuneracao" | "aux_transp", label: string) => (
      <Field id={nome} label={label} error={errors[nome]}>
         <MoneyInput
            readOnly={readOnly}
            className="read-only:bg-gray-50"
            value={watch(nome)}
            onChange={(cents) => mudarValor(nome, cents)}
         />
      </Field>
   );

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!ocupado}
         closeOnOutsideClick={!isDirty}
      >
         <DialogContent
            size="2xl"
            // Na edição, o primeiro alvo seria o link que sai da tela.
            initialFocus={() =>
               dados
                  ? readOnly || document.getElementById("codigo_banco")
                  : buscaRef.current
            }
         >
            {militar ? (
               <MilitarDialogHeader
                  militar={{
                     p_g: militar.p_g,
                     nome_guerra: militar.nome_guerra,
                     nome_completo: militar.nome_completo,
                  }}
                  actions={
                     dados ? (
                        // Outra aba: aqui pode haver alteração por salvar.
                        <Link
                           href={`/users/${militar.id}`}
                           target="_blank"
                           className={buttonVariants({
                              variant: "ghost",
                              size: "xs",
                           })}
                        >
                           <HiExternalLink aria-hidden className="size-4" />
                           Abrir cadastro
                           <span className="sr-only"> (em outra aba)</span>
                        </Link>
                     ) : (
                        <Button
                           variant="ghost"
                           size="xs"
                           disabled={ocupado || portal.isPending}
                           onClick={() => {
                              // O que veio do Portal é do militar que sai.
                              mudarValor("remuneracao", null);
                              setMilitar(null);
                           }}
                        >
                           Trocar militar
                        </Button>
                     )
                  }
               />
            ) : (
               <DialogHeader className="px-5 py-3.5">
                  <DialogTitle className="sm:text-base">
                     Cadastrar dados bancários
                  </DialogTitle>
                  <DialogDescription>Escolha o militar</DialogDescription>
               </DialogHeader>
            )}
            <DialogBody className="px-5 py-4">
               {!militar ? (
                  <UserSearch
                     inputRef={buscaRef}
                     userIdsIgnr={cadastrados}
                     onSelect={setMilitar}
                  />
               ) : (
                  <form
                     id="dados-bancarios-form"
                     onSubmit={handleSubmit(salvar)}
                     noValidate
                     className="space-y-4"
                  >
                     <fieldset className="min-w-0">
                        <legend className="mb-2 text-sm font-semibold">
                           Conta
                        </legend>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.6fr_1fr_1.1fr]">
                           <Field
                              id="codigo_banco"
                              label="Banco"
                              required
                              error={errors.codigo_banco}
                              className="max-sm:col-span-2"
                           >
                              <NativeSelect
                                 disabled={readOnly}
                                 {...register("codigo_banco")}
                              >
                                 <option value="">Selecione o banco</option>
                                 {bancos.map(({ codigo, nome }) => (
                                    <option key={codigo} value={codigo}>
                                       {codigo} - {nome}
                                    </option>
                                 ))}
                              </NativeSelect>
                           </Field>
                           <Field
                              id="agencia"
                              label="Agência"
                              required
                              error={errors.agencia}
                           >
                              <Input
                                 readOnly={readOnly}
                                 autoComplete="off"
                                 placeholder="0000"
                                 className="tabular-nums read-only:bg-gray-50"
                                 {...register("agencia")}
                              />
                           </Field>
                           <Field
                              id="conta"
                              label="Conta corrente"
                              required
                              error={errors.conta}
                           >
                              <Input
                                 readOnly={readOnly}
                                 autoComplete="off"
                                 placeholder="00000-0"
                                 className="tabular-nums read-only:bg-gray-50"
                                 {...register("conta")}
                              />
                           </Field>
                        </div>
                     </fieldset>

                     <fieldset className="min-w-0 border-t border-slate-200 pt-4">
                        <legend className="float-left mb-2 w-full text-sm font-semibold">
                           Remuneração
                        </legend>
                        <div className="clear-both grid grid-cols-2 gap-3 sm:grid-cols-[1.6fr_1fr_1.1fr]">
                           <Field id="mes" label="Mês" error={errors.mes}>
                              <NativeSelect
                                 // O valor que chegar do Portal é deste mês.
                                 disabled={readOnly || portal.isPending}
                                 {...register("mes", referencia("ano"))}
                              >
                                 <option value="">Mês</option>
                                 {MESES_PT.map((nome, i) => (
                                    <option
                                       key={nome}
                                       value={String(i + 1).padStart(2, "0")}
                                    >
                                       {nome}
                                    </option>
                                 ))}
                              </NativeSelect>
                           </Field>
                           <Field id="ano" label="Ano" error={errors.ano}>
                              <NativeSelect
                                 disabled={readOnly || portal.isPending}
                                 {...register("ano", referencia("mes"))}
                              >
                                 <option value="">Ano</option>
                                 {anos.map((ano) => (
                                    <option key={ano}>{ano}</option>
                                 ))}
                              </NativeSelect>
                           </Field>
                           {!readOnly && (
                              <div className="flex flex-col gap-2 max-sm:col-span-2">
                                 {/* A altura do rótulo dos vizinhos. */}
                                 <Label
                                    aria-hidden
                                    className="invisible max-sm:hidden"
                                 >
                                    .
                                 </Label>
                                 <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={portal.isPending || ocupado}
                                    aria-busy={portal.isPending}
                                    title="Buscar remuneração no Portal da Transparência"
                                    onClick={buscarNoPortal}
                                 >
                                    {portal.isPending ? (
                                       <Spinner />
                                    ) : (
                                       <HiCloudDownload />
                                    )}
                                    {portal.isPending
                                       ? "Buscando…"
                                       : "Buscar no Portal"}
                                 </Button>
                              </div>
                           )}
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                           {dinheiro("remuneracao", "Remuneração")}
                           {dinheiro("aux_transp", "Auxílio-transporte")}
                        </div>
                     </fieldset>
                  </form>
               )}
            </DialogBody>
            {militar && (
               <CadastroFooter
                  form="dados-bancarios-form"
                  readOnly={readOnly}
                  ocupado={ocupado}
                  salvando={salvando}
                  impedimento={
                     portal.isPending
                        ? "Aguarde a busca no Portal"
                        : isDirty
                          ? undefined
                          : dados
                            ? SEM_ALTERACAO
                            : "Preencha os dados da conta"
                  }
                  onExcluir={
                     dados && hasPerm("cegep.dados_bancarios", "delete")
                        ? () => setExcluindo(true)
                        : undefined
                  }
                  onClose={fechar}
               />
            )}

            <ConfirmModal
               show={excluindo}
               title="Excluir dados bancários"
               description={`Excluir os dados bancários de ${`${militar?.posto.short} ${militar?.nome_guerra}`.toUpperCase()}? Esta ação não pode ser desfeita.`}
               isLoading={exclusao.isPending}
               onClose={() => setExcluindo(false)}
               onConfirm={excluir}
               confirmButtonText="Excluir"
               icon={HiTrash}
            />
            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description={
                  dados
                     ? "O que você mudou nestes dados bancários será perdido."
                     : "O que você preencheu será perdido."
               }
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}
