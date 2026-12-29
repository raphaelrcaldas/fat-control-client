import { flushSync } from "react-dom";
import {
   useId,
   useRef,
   useState,
   type ComponentProps,
   type FormEvent,
   type ReactNode,
} from "react";
import {
   useFormState,
   type FieldValues,
   type Path,
   type UseFormReturn,
} from "react-hook-form";
import { HiTrash } from "react-icons/hi";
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
import { Spinner } from "@/components/ui/spinner";
import { formatPhone, formatSaram } from "@/constants/formats";
import { formatPgDisplay } from "@/constants/militar/postos";
import {
   fieldErrorsFrom,
   formatSaveError,
   translatePydanticMessage,
} from "utils/apiErrors";
import { cn } from "@/lib/utils";
import { toastSucesso } from "utils/toastSucesso";

/** Cabeçalho da janela de um militar: "MJ Bastos" e, embaixo, quem é. */
export function MilitarDialogHeader({
   militar: { p_g, nome_guerra, nome_completo, saram, telefone },
   actions,
   children,
}: {
   militar: {
      p_g: string;
      nome_guerra: string;
      nome_completo?: string | null;
      saram?: string | null;
      telefone?: string | null;
   };
   actions?: ReactNode;
   /** Mais dados, depois do nome completo. */
   children?: ReactNode;
}) {
   return (
      <DialogHeader className="px-5 py-3.5" actions={actions}>
         <DialogTitle className="sm:text-base">
            <span className="uppercase">{formatPgDisplay(p_g)}</span>{" "}
            <span className="capitalize">{nome_guerra}</span>
         </DialogTitle>
         <DialogDescription className="flex flex-wrap gap-x-3">
            {nome_completo && (
               <span className="capitalize">{nome_completo}</span>
            )}
            {saram && <span>SARAM {formatSaram(saram)}</span>}
            {telefone && <span>{formatPhone(telefone)}</span>}
            {children}
         </DialogDescription>
      </DialogHeader>
   );
}

/** Rodapé da janela de cadastro: Excluir à esquerda, Cancelar e Salvar à
 *  direita. */
export function CadastroFooter({
   form,
   readOnly,
   ocupado,
   salvando,
   impedimento,
   textoExcluir = "Excluir",
   textoSalvar = "Salvar",
   exclusaoTravada,
   onExcluir,
   onClose,
   className,
}: {
   /** `id` do formulário, quando o rodapé fica fora dele. */
   form?: string;
   readOnly: boolean;
   /** Alguma gravação em curso. */
   ocupado: boolean;
   salvando: boolean;
   /** Por que ainda não dá para salvar. */
   impedimento?: string;
   textoExcluir?: string;
   textoSalvar?: string;
   exclusaoTravada?: boolean;
   /** Ausente: nada a excluir, ou sem permissão. */
   onExcluir?: () => void;
   onClose: () => void;
   className?: string;
}) {
   return (
      <DialogFooter className={cn("gap-2", className)}>
         {onExcluir && (
            <Button
               variant="ghost"
               size="sm"
               className="mr-auto max-md:flex-none"
               disabled={ocupado || exclusaoTravada}
               onClick={onExcluir}
            >
               <HiTrash />
               {textoExcluir}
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
               form={form}
               disabled={ocupado || !!impedimento}
               aria-busy={salvando}
               title={impedimento}
            >
               {salvando && <Spinner />}
               {salvando ? "Salvando…" : textoSalvar}
            </Button>
         )}
      </DialogFooter>
   );
}

export const SEM_ALTERACAO = "Nenhuma alteração para salvar";

/**
 * Janela de um cadastro simples: formulário, gravação, exclusão e a pergunta antes
 * de descartar. A tela entrega o `useForm` e os campos. Erro de validação do
 * servidor volta ao campo dele. Referência: `admin/tipos-missao`.
 */
export function JanelaCadastro<F extends FieldValues>({
   titulo,
   descricao,
   form,
   novo,
   rotulos,
   itens,
   salvar,
   salvo,
   exclusao,
   readOnly = false,
   pronto = false,
   finalFocus,
   size,
   textoSalvar,
   aposFormulario,
   onClose,
   children,
}: {
   titulo: ReactNode;
   /** Embaixo do título: de quem ou de onde é o registro. */
   descricao?: ReactNode;
   form: UseFormReturn<F>;
   novo: boolean;
   /** Nome de cada campo nas mensagens de erro do servidor. */
   rotulos: Record<string, string>;
   /** Nome de cada item dos campos em lista: "ICAO 2". */
   itens?: Record<string, string>;
   /** Só consulta: campos travados e sem Salvar. */
   readOnly?: boolean;
   /** Os valores iniciais já podem ser gravados, sem mexer em nada. */
   pronto?: boolean;
   /** Para onde vai o foco ao fechar, quando quem abriu a janela sai da tela. */
   finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
   /** Grava; a falha é lançada e a janela continua aberta. `soAlterados` tira do
    *  pedido os campos em que não se mexeu: a tela pode estar com dado antigo, e
    *  reenviá-lo desfaria a gravação de outra pessoa. */
   salvar: (
      dados: F,
      soAlterados: <D extends object>(pedido: D) => Partial<D>
   ) => Promise<unknown>;
   /** Aviso de sucesso. */
   salvo: string;
   exclusao?: {
      titulo: string;
      descricao: ReactNode;
      /** Texto dos botões, quando não é "Excluir". */
      botao?: string;
      /** Já se sabe que o servidor recusaria: o motivo fica à vista. */
      impedimento?: ReactNode;
      excluir: () => Promise<unknown>;
      excluido: string;
   };
   size?: "md" | "xl" | "2xl";
   /** Texto do botão de gravar, quando não é "Salvar". */
   textoSalvar?: string;
   /** Rola junto, mas fora do formulário: o `fieldset` travado em consulta
    *  travaria também os botões daqui. */
   aposFormulario?: ReactNode;
   onClose: () => void;
   children: ReactNode;
}) {
   const { push } = useToast();
   const { isDirty, isSubmitting, dirtyFields } = useFormState({
      control: form.control,
   });
   const id = useId();
   const formRef = useRef<HTMLFormElement>(null);
   // O segundo de dois cliques chega antes de o botão desabilitar.
   const enviando = useRef(false);
   const [dataIncompleta, setDataIncompleta] = useState<Path<F>>();
   const alterado = isDirty || !!dataIncompleta;
   const [gravando, setGravando] = useState(false);
   const [descartando, setDescartando] = useState(false);
   const [perguntando, setPerguntando] = useState(false);
   const [excluindo, setExcluindo] = useState(false);
   // `isSubmitting` sozinho não basta: volta a `false` se o formulário recomeçar
   // com a releitura, antes de a gravação terminar.
   const ocupado = isSubmitting || gravando || excluindo;

   // Num grupo de radios, o foco é do marcado.
   const primeiroCampo = () => {
      const campos = [
         ...(formRef.current?.querySelectorAll<HTMLInputElement>(
            "input:enabled:not([readonly]), select:enabled"
         ) ?? []),
      ];
      const [primeiro] = campos;
      return (
         campos.find(
            ({ name, checked }) =>
               primeiro.type === "radio" && name === primeiro.name && checked
         ) ?? primeiro
      );
   };

   const falhou = (err: unknown, texto: string) => {
      // Se a recusa trouxe dados novos, o botão que tinha o foco pode desabilitar
      // ou sumir logo depois, e o foco cairia fora da janela.
      setTimeout(() => {
         const foco = document.activeElement;
         if (!foco || foco === document.body || foco.matches(":disabled"))
            primeiroCampo()?.focus();
      }, 100);
      const message = formatSaveError(err, texto, {
         fields: rotulos,
         arrays: itens,
      });
      push({
         message,
         type: "error",
         // Lista de campos ou de missões: tempo para ler.
         ...(message.includes("\n") && { duration: 12000 }),
      });
   };

   /** O servidor pode ter gravado e devolvido pendências, uma por linha. */
   const deuCerto = (resposta: unknown, texto: string) => {
      const doServidor = (resposta as { message?: string | null } | undefined)
         ?.message;
      push(
         doServidor?.includes("\n")
            ? toastSucesso(doServidor, texto)
            : { message: texto, type: "success" }
      );
      onClose();
   };

   async function gravar(dados: F) {
      const foco = document.activeElement as HTMLElement | null;
      setGravando(true);
      try {
         const resposta = await salvar(
            dados,
            (pedido) =>
               Object.fromEntries(
                  Object.entries(pedido).filter(
                     ([campo]) => campo in dirtyFields
                  )
               ) as Partial<typeof pedido>
         );
         deuCerto(resposta, salvo);
      } catch (err: unknown) {
         // Os campos travados perderam o foco, e só o recebem depois de soltos.
         flushSync(() => setGravando(false));
         foco?.focus();
         for (const [chave, msg] of Object.entries(
            fieldErrorsFrom(err) ?? {}
         )) {
            const campo = chave.replace(/^body\./, "");
            if (campo.split(".")[0] in dados)
               form.setError(campo as Path<F>, {
                  message: translatePydanticMessage(String(msg)),
               });
         }
         falhou(err, "Erro ao salvar");
      }
   }

   /** Data pela metade chega ao formulário como "", igual a campo vazio: sem esta
    *  conferência, seria gravada como sem data. */
   function conferirDatas() {
      const campo = [
         ...formRef.current!.querySelectorAll<HTMLInputElement>(
            'input[type="date"]'
         ),
      ].find(({ validity }) => validity.badInput)?.name as Path<F> | undefined;
      if (dataIncompleta && campo !== dataIncompleta)
         form.clearErrors(dataIncompleta);
      setDataIncompleta(campo);
      return campo;
   }

   async function enviar(e: FormEvent) {
      e.preventDefault();
      const campo = conferirDatas();
      if (campo) {
         form.setError(
            campo,
            { message: "Complete a data" },
            { shouldFocus: true }
         );
         return;
      }
      // Enter envia mesmo com o Salvar desabilitado.
      if ((!isDirty && !pronto) || enviando.current) return;
      enviando.current = true;
      try {
         await form.handleSubmit(gravar)();
      } finally {
         enviando.current = false;
      }
   }

   async function excluir() {
      setExcluindo(true);
      try {
         deuCerto(await exclusao!.excluir(), exclusao!.excluido);
      } catch (err: unknown) {
         falhou(err, "Erro ao excluir");
         setPerguntando(false);
      } finally {
         setExcluindo(false);
      }
   }

   const fechar = () => (alterado ? setDescartando(true) : onClose());

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!ocupado}
         closeOnOutsideClick={!alterado}
      >
         <DialogContent
            size={size}
            // O primeiro alvo da janela seria o X.
            initialFocus={() => primeiroCampo() ?? true}
            finalFocus={finalFocus}
         >
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">{titulo}</DialogTitle>
               {descricao && <DialogDescription>{descricao}</DialogDescription>}
            </DialogHeader>
            <DialogBody className="px-5 py-4">
               <form
                  ref={formRef}
                  id={id}
                  noValidate
                  // Dígito em data incompleta não dispara `change`.
                  onKeyUp={conferirDatas}
                  onChange={conferirDatas}
                  onSubmit={enviar}
               >
                  <fieldset
                     disabled={gravando || readOnly}
                     className="min-w-0 space-y-3.5"
                  >
                     {children}
                     {exclusao?.impedimento && (
                        <div className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                           {exclusao.impedimento}
                        </div>
                     )}
                  </fieldset>
               </form>
               {aposFormulario}
            </DialogBody>
            <CadastroFooter
               form={id}
               readOnly={readOnly}
               ocupado={ocupado}
               salvando={isSubmitting || gravando}
               impedimento={
                  alterado || pronto
                     ? undefined
                     : novo
                       ? "Preencha os dados"
                       : SEM_ALTERACAO
               }
               textoExcluir={exclusao?.botao}
               textoSalvar={textoSalvar}
               exclusaoTravada={!!exclusao?.impedimento}
               onExcluir={exclusao && (() => setPerguntando(true))}
               onClose={fechar}
            />
            {exclusao && (
               <ConfirmModal
                  show={perguntando}
                  title={exclusao.titulo}
                  description={exclusao.descricao}
                  icon={HiTrash}
                  confirmButtonText={exclusao.botao ?? "Excluir"}
                  isLoading={excluindo}
                  onClose={() => setPerguntando(false)}
                  onConfirm={excluir}
               />
            )}
            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description={
                  novo
                     ? "O que você preencheu será perdido."
                     : "O que você mudou será perdido."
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
