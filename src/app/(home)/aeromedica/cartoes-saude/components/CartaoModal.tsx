import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { HiTrash } from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs } from "@/components/ui/tabs";
import { formatPhone, formatSaram } from "@/constants/formats";
import { formatPgDisplay } from "@/constants/militar/postos";
import {
   useCreateCartaoSaude,
   useDeleteCartaoSaude,
   useExtrairAta,
   useUpdateCartaoSaude,
   useUploadAta,
} from "@/hooks/queries";
import { getDateStatus, getStatusConfig } from "@/utils/dateStatus";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { DOCS, type Documento } from "../types";
import { AtasSecao } from "./AtasSecao";
import type { AtaEmConferencia } from "./ConferirAta";
import HistoricoTab from "./HistoricoTab";

type Aba = "cartao" | "historico";
type CartaoForm = Record<"prontuario" | Documento, string>;

/**
 * Cartão de saúde de um militar, com as atas e o histórico. `item` acompanha a
 * lista (anexar uma ata pode criar o cartão): o formulário recebe o que mudou
 * nela, menos nos campos já alterados aqui. Sem permissão de gravar, só leitura.
 */
export function CartaoModal({
   item,
   onClose,
}: {
   item: UserCartaoSaude;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const { user, cartao } = item;
   const readOnly = !hasPerm(
      "aeromedica.cartoes",
      cartao ? "update" : "create"
   );

   const cadastro = useCreateCartaoSaude();
   const edicao = useUpdateCartaoSaude();
   const exclusao = useDeleteCartaoSaude();
   const leituraAta = useExtrairAta();
   const envioAta = useUploadAta();
   const salvando = cadastro.isPending || edicao.isPending;
   const ocupado = salvando || exclusao.isPending || envioAta.isPending;

   const [aba, setAba] = useState<Aba>("cartao");
   const [excluindo, setExcluindo] = useState(false);
   const [conferindo, setConferindo] = useState<AtaEmConferencia | null>(null);

   // Salvar fecha a janela, e a ata ainda não anexada se perderia.
   const ataPendente = leituraAta.isPending || !!conferindo;
   const enviando = useRef(false);

   const form = useForm<CartaoForm>({
      values: {
         prontuario: cartao?.prontuario ?? "",
         cemal: cartao?.cemal ?? "",
         tovn: cartao?.tovn ?? "",
         imae: cartao?.imae ?? "",
      },
      resetOptions: { keepDirtyValues: true, keepDirty: true },
   });
   const { isDirty } = form.formState;
   const campo = { readOnly, className: "read-only:bg-gray-50" };

   const erro = (err: unknown, padrao: string) =>
      push({
         message: err instanceof Error ? err.message : padrao,
         type: "error",
      });

   async function salvar(valores: CartaoForm) {
      // Enter envia o formulário mesmo sem o botão Salvar em tela, e o segundo de
      // dois cliques chega antes de o botão desabilitar.
      if (readOnly || ataPendente || enviando.current) return;
      enviando.current = true;
      const data = {
         prontuario: valores.prontuario || null,
         cemal: valores.cemal || null,
         tovn: valores.tovn || null,
         imae: valores.imae || null,
      };
      try {
         if (cartao) await edicao.mutateAsync({ id: cartao.id, data });
         else await cadastro.mutateAsync({ user_id: user.id, ...data });
         push({
            message: cartao
               ? "Cartão de saúde atualizado com sucesso"
               : "Cartão de saúde cadastrado com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         erro(err, "Erro ao salvar cartão de saúde");
      } finally {
         enviando.current = false;
      }
   }

   async function excluir() {
      if (!cartao) return;
      try {
         await exclusao.mutateAsync(cartao.id);
         push({
            message: "Cartão de saúde excluído com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         erro(err, "Erro ao excluir cartão de saúde");
      } finally {
         setExcluindo(false);
      }
   }

   return (
      <Dialog
         open
         onOpenChange={onClose}
         dismissible={!ocupado}
         closeOnOutsideClick={!isDirty && !ataPendente}
      >
         <DialogContent size="3xl">
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  <span className="uppercase">{formatPgDisplay(user.p_g)}</span>{" "}
                  <span className="capitalize">{user.nome_guerra}</span>
               </DialogTitle>
               <DialogDescription className="flex flex-wrap gap-x-3">
                  <span className="capitalize">{user.nome_completo}</span>
                  {user.saram && <span>SARAM {formatSaram(user.saram)}</span>}
                  {user.telefone && <span>{formatPhone(user.telefone)}</span>}
               </DialogDescription>
            </DialogHeader>
            {/* `min-h`: trocar de aba não encolhe a janela. */}
            <DialogBody className="p-0 md:min-h-96">
               <Tabs<Aba>
                  label="Seções do cartão de saúde"
                  value={aba}
                  onChange={setAba}
                  tabs={[
                     {
                        key: "cartao",
                        label: "Cartão",
                        keepMounted: true,
                        content: (
                           <div className="space-y-4 px-5 py-4">
                              {!cartao && readOnly ? (
                                 <p className="text-xs text-slate-600">
                                    Nenhum cartão de saúde cadastrado. Você não
                                    tem permissão para cadastrar.
                                 </p>
                              ) : (
                                 <form
                                    id="cartao-form"
                                    onSubmit={form.handleSubmit(salvar)}
                                    noValidate
                                    className="grid grid-cols-2 gap-3 md:grid-cols-4"
                                 >
                                    <Field id="prontuario" label="Prontuário">
                                       <Input
                                          {...form.register("prontuario")}
                                          {...campo}
                                          maxLength={20}
                                          autoComplete="off"
                                       />
                                    </Field>
                                    {DOCS.map((doc) => {
                                       const { color, label } = getStatusConfig(
                                          getDateStatus(form.watch(doc))
                                       );
                                       return (
                                          <Field
                                             key={doc}
                                             id={doc}
                                             label={doc.toUpperCase()}
                                             hint={
                                                <span
                                                   className={`font-medium ${color}`}
                                                >
                                                   {label}
                                                </span>
                                             }
                                          >
                                             <Input
                                                type="date"
                                                title={`Validade do ${doc.toUpperCase()}`}
                                                {...form.register(doc)}
                                                {...campo}
                                             />
                                          </Field>
                                       );
                                    })}
                                 </form>
                              )}
                              <AtasSecao
                                 item={item}
                                 conferindo={conferindo}
                                 setConferindo={setConferindo}
                                 leitura={leituraAta}
                                 envio={envioAta}
                                 onCemal={(cemal) =>
                                    // Já gravado: não conta como alteração.
                                    form.resetField("cemal", {
                                       defaultValue: cemal,
                                    })
                                 }
                              />
                           </div>
                        ),
                     },
                     {
                        // Dado de saúde: a trilha só é buscada se abrirem a aba.
                        key: "historico",
                        label: "Histórico",
                        content: (
                           <div className="px-5 py-4">
                              <HistoricoTab userId={user.id} />
                           </div>
                        ),
                     },
                  ]}
               />
            </DialogBody>
            <DialogFooter className="gap-2">
               {cartao && hasPerm("aeromedica.cartoes", "delete") && (
                  <Button
                     variant="ghost"
                     size="sm"
                     className="mr-auto max-md:flex-none"
                     disabled={ocupado}
                     onClick={() => setExcluindo(true)}
                  >
                     <HiTrash />
                     Excluir
                  </Button>
               )}
               <Button
                  variant="outline"
                  size="sm"
                  disabled={ocupado}
                  onClick={onClose}
               >
                  {readOnly ? "Fechar" : "Cancelar"}
               </Button>
               {!readOnly && (
                  <Button
                     size="sm"
                     type="submit"
                     form="cartao-form"
                     disabled={ocupado || !isDirty || ataPendente}
                     aria-busy={salvando}
                     title={
                        leituraAta.isPending
                           ? "Aguarde a leitura da ata"
                           : conferindo
                             ? "Anexe ou descarte a ata antes de salvar"
                             : isDirty
                               ? undefined
                               : "Nenhuma alteração para salvar"
                     }
                  >
                     {salvando && <Spinner />}
                     {salvando ? "Salvando…" : "Salvar"}
                  </Button>
               )}
            </DialogFooter>

            <ConfirmModal
               show={excluindo}
               title="Excluir cartão de saúde"
               description={`Excluir o cartão de saúde de ${`${user.p_g} ${user.nome_guerra}`.toUpperCase()}? Esta ação não pode ser desfeita.`}
               isLoading={exclusao.isPending}
               onClose={() => setExcluindo(false)}
               onConfirm={excluir}
               confirmButtonText="Excluir"
               icon={HiTrash}
            />
         </DialogContent>
      </Dialog>
   );
}
