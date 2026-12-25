/**
 * Modal de UMA linha de projeto. Salvar envia o cadastro inteiro com essa
 * única alteração.
 */

import {
   useEffect,
   useRef,
   useState,
   type FormEvent,
   type ReactNode,
} from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import type {
   HorasAnteriores,
   HorasAntLinha,
   ProjetoRef,
} from "services/routes/ops/horasAnteriores";
import { addDays, dateToIso, isoStrToDate } from "utils/dateHandler";
import { fieldErrorsFrom } from "utils/apiErrors";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import {
   AGUARDE,
   errosDaApi,
   mensagemDeFalha,
   novaLinha,
   rascunhoDe,
   Recusa,
   salvarLinha,
   validarLinha,
   type Alteracao,
   type CampoLinha,
   type ErrosLinha,
} from "./horasAnterioresForm";
import type { ResultadoGravacao } from "./HorasAnterioresCampos";

interface HorasAnterioresLinhaModalProps {
   show: boolean;
   /** `false` tira o modal da tela sem perder o que foi digitado. */
   visivel: boolean;
   cadastro: HorasAnteriores;
   /** `null` = adicionar. */
   original: HorasAntLinha | null;
   salvando: boolean;
   onGravar: (alterar: Alteracao) => Promise<ResultadoGravacao>;
   /** `total` = linhas do cadastro enviado. */
   onSalvo: (projeto: string, total: number) => void;
   onFechar: () => void;
}

export function HorasAnterioresLinhaModal({
   show,
   ...props
}: HorasAnterioresLinhaModalProps) {
   return show ? <Formulario {...props} /> : null;
}

/** Dono do rascunho: fica acima do `Dialog`, que desmonta o conteúdo. */
function Formulario({
   visivel,
   cadastro,
   original,
   salvando,
   onGravar,
   onSalvo,
   onFechar,
}: Omit<HorasAnterioresLinhaModalProps, "show">) {
   const projetoRef = useRef<HTMLSelectElement>(null);
   const formRef = useRef<HTMLFormElement>(null);
   const vooRef = useRef<HTMLInputElement>(null);
   const falhaRef = useRef<HTMLDivElement>(null);
   // Trava síncrona: `salvando` só muda após o render.
   const salvandoRef = useRef(false);

   // Parte da linha de quando o modal abriu; um refetch não a reescreve.
   const [inicial] = useState(() =>
      original ? rascunhoDe(original) : novaLinha()
   );
   const [rascunho, setRascunho] = useState(inicial);
   const [erros, setErros] = useState<ErrosLinha>({});
   const [falha, setFalha] = useState<string>();

   const sujo = JSON.stringify(rascunho) !== JSON.stringify(inicial);
   // F5 e fechar a aba; o fechamento do modal é tratado em `fechar`.
   useUnsavedChangesGuard({ enabled: sujo });
   // O alerta fica no fim do corpo rolável: traz à vista.
   useEffect(() => {
      falhaRef.current?.scrollIntoView({ block: "nearest" });
   }, [falha]);

   const usados = new Set(
      cadastro.linhas
         .map((l) => l.projeto)
         .filter((projeto) => projeto !== original?.projeto)
   );
   // O escolhido fica na lista mesmo que um refetch o mostre já usado: sem a
   // opção, o `select` esconderia o que o usuário marcou.
   const opcoes = cadastro.catalogo.filter(
      (p) => !usados.has(p.projeto) || p.projeto === rascunho.projeto
   );
   const data = cadastro.data_cadastro;

   function editar(campo: CampoLinha, valor: string) {
      if (salvandoRef.current) return;
      setRascunho((atual) => ({ ...atual, [campo]: valor }));
      setErros((atual) => ({ ...atual, [campo]: undefined, geral: undefined }));
      setFalha(undefined);
   }

   function fechar() {
      if (salvando) return;
      if (sujo && !window.confirm("Há mudanças não salvas. Sair mesmo assim?"))
         return;
      onFechar();
   }

   function focarPrimeiroErro() {
      // Depois do render que pinta os erros.
      requestAnimationFrame(() =>
         formRef.current
            ?.querySelector<HTMLElement>('[aria-invalid="true"]')
            ?.focus()
      );
   }

   async function enviar(e: FormEvent) {
      e.preventDefault();
      if (salvandoRef.current) return;
      const vooIncompleto = vooRef.current?.validity.badInput;
      setFalha(undefined);
      // Sem data o cadastro sumiu num refetch: não há contra o que validar, e
      // `onGravar` é quem confirma, avisa e fecha.
      if (data) {
         const { erros: locais, linha } = validarLinha(rascunho, {
            dataCadastro: data,
            usados,
            vooIncompleto,
         });
         setErros(locais);
         if (!linha) return focarPrimeiroErro();
      }
      // Posição e tamanho no cadastro enviado, montado sobre o atual.
      let indice = -1;
      let total = 0;
      salvandoRef.current = true;
      try {
         const resultado = await onGravar((atual) => {
            const preparo = salvarLinha(atual, rascunho, {
               original: original?.projeto,
               vooIncompleto,
            });
            if ("payload" in preparo) {
               indice = preparo.indice ?? -1;
               total = preparo.payload.linhas.length;
            }
            return preparo;
         });
         if (resultado === "salvo") onSalvo(rascunho.projeto, total);
         if (resultado === "ocupado") setFalha(AGUARDE);
      } catch (err: unknown) {
         const daApi = fieldErrorsFrom(err);
         const campos =
            err instanceof Recusa
               ? err.erros
               : daApi && errosDaApi(daApi, indice);
         setFalha(mensagemDeFalha(err, "Erro ao salvar as horas anteriores"));
         if (campos) {
            setErros(campos);
            focarPrimeiroErro();
         }
      } finally {
         salvandoRef.current = false;
      }
   }

   /** Props comuns: valor, erro e ligação com a mensagem. */
   const controle = (campo: CampoLinha) => ({
      id: `horas-ant-linha-${campo}`,
      value: rascunho[campo],
      "aria-invalid": !!erros[campo],
      "aria-describedby": erros[campo]
         ? `horas-ant-linha-${campo}-erro`
         : undefined,
      onChange: (e: { target: { value: string } }) =>
         editar(campo, e.target.value),
   });

   const grupo = (rotulo: string, projetos: ProjetoRef[]) =>
      projetos.length > 0 && (
         <optgroup label={rotulo}>
            {projetos.map((p) => (
               <option key={p.projeto} value={p.projeto}>
                  {p.modelo.toUpperCase()}
               </option>
            ))}
         </optgroup>
      );

   return (
      <Dialog
         open={visivel}
         onOpenChange={fechar}
         dismissible={!salvando}
         closeOnOutsideClick={!sujo}
      >
         {/* O foco na volta é da aba: o botão de origem pode ter sumido. */}
         <DialogContent initialFocus={projetoRef} finalFocus={false}>
            <DialogHeader>
               <DialogTitle>
                  {original ? "Editar projeto" : "Adicionar projeto"}
               </DialogTitle>
            </DialogHeader>
            <form
               ref={formRef}
               noValidate
               onSubmit={enviar}
               className="flex min-h-0 flex-1 flex-col"
            >
               <DialogBody className="space-y-4">
                  {/* A ordem no DOM é a visual: Tab e primeiro erro a seguem. */}
                  <div className="grid grid-cols-2 items-start gap-x-3 gap-y-4">
                     <Campo
                        campo="projeto"
                        label="Projeto"
                        erro={erros.projeto}
                     >
                        {/* `select` não tem `readOnly`. */}
                        <NativeSelect
                           {...controle("projeto")}
                           ref={projetoRef}
                           disabled={salvando}
                        >
                           <option value="" disabled>
                              Selecione…
                           </option>
                           {grupo(
                              "Aeronaves",
                              opcoes.filter((p) => !p.is_sim)
                           )}
                           {grupo(
                              "Simuladores",
                              opcoes.filter((p) => p.is_sim)
                           )}
                        </NativeSelect>
                     </Campo>
                     <Campo
                        campo="ultimoVoo"
                        label="Último voo"
                        erro={erros.ultimoVoo}
                     >
                        <Input
                           {...controle("ultimoVoo")}
                           ref={vooRef}
                           readOnly={salvando}
                           type="date"
                           max={
                              data
                                 ? dateToIso(addDays(isoStrToDate(data), -1))
                                 : undefined
                           }
                        />
                     </Campo>

                     <Campo
                        campo="total"
                        label="Horas totais"
                        erro={erros.total}
                     >
                        <Input
                           {...controle("total")}
                           readOnly={salvando}
                           placeholder="HHHH:MM"
                           autoComplete="off"
                           className="tabular-nums"
                        />
                     </Campo>
                     <Campo campo="ano" label="Horas no ano" erro={erros.ano}>
                        <Input
                           {...controle("ano")}
                           readOnly={salvando}
                           placeholder="HHHH:MM"
                           autoComplete="off"
                           className="tabular-nums"
                        />
                     </Campo>
                  </div>

                  {/* O alerta abaixo já traz o erro geral da API. */}
                  {erros.geral && !falha && (
                     <p role="alert" className="text-xs text-red-600">
                        {erros.geral}
                     </p>
                  )}
                  {falha && (
                     <div ref={falhaRef}>
                        <Alert tone="danger" className="whitespace-pre-line">
                           {falha}
                        </Alert>
                     </div>
                  )}
               </DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     onClick={fechar}
                     disabled={salvando}
                  >
                     Cancelar
                  </Button>
                  <Button
                     type="submit"
                     size="sm"
                     disabled={salvando}
                     aria-busy={salvando}
                  >
                     {salvando && <Spinner />}
                     {salvando ? "Salvando…" : "Salvar"}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}

interface CampoProps {
   campo: CampoLinha;
   label: string;
   erro?: string;
   children: ReactNode;
}

function Campo({ campo, label, erro, children }: CampoProps) {
   return (
      <div className="min-w-0">
         <Label htmlFor={`horas-ant-linha-${campo}`} className="mb-1 block">
            {label}
         </Label>
         {children}
         {erro && (
            <p
               id={`horas-ant-linha-${campo}-erro`}
               className="mt-1 text-xs text-red-600"
            >
               {erro}
            </p>
         )}
      </div>
   );
}
