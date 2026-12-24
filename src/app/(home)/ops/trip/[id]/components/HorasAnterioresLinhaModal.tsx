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
import {
   Alert,
   Button,
   Label,
   Modal,
   ModalBody,
   ModalHeader,
   Select,
   Spinner,
   TextInput,
} from "flowbite-react";
import { HiExclamation } from "react-icons/hi";
import type {
   HorasAnteriores,
   HorasAntLinha,
   ProjetoRef,
} from "services/routes/ops/horasAnteriores";
import { addDays, dateToIso, isoStrToDate } from "utils/dateHandler";
import { fieldErrorsFrom } from "utils/apiErrors";
import { useUnsavedChangesGuard } from "@/app/(home)/estatistica/etapas/missao/hooks/useUnsavedChangesGuard";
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
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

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

/** Dono do rascunho: fica acima do `Modal`, que desmonta o conteúdo. */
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
      if (sujo) {
         // Clique fora não descarta o que foi digitado. O `onClose` do
         // Flowbite não diz a origem, e o X só existe com `dismissible`.
         if (window.event?.type === "mousedown") return;
         if (!window.confirm("Há mudanças não salvas. Sair mesmo assim?"))
            return;
      }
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

   /** Props comuns: valor, cor de erro e ligação com a mensagem. */
   const controle = (campo: CampoLinha) => ({
      id: `horas-ant-linha-${campo}`,
      value: rascunho[campo],
      color: erros[campo] ? "failure" : "gray",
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
      <Modal
         show={visivel}
         size="md"
         onClose={fechar}
         dismissible={!salvando}
         initialFocus={projetoRef}
      >
         <ModalHeader as="h2">
            <span className="block text-base sm:text-lg">
               {original ? "Editar projeto" : "Adicionar projeto"}
            </span>
         </ModalHeader>
         <ModalBody>
            <form
               ref={formRef}
               noValidate
               onSubmit={enviar}
               className="space-y-4"
            >
               {/* A ordem no DOM é a visual: Tab e primeiro erro a seguem. */}
               <div className="grid grid-cols-2 items-start gap-x-3 gap-y-4">
                  <Campo campo="projeto" label="Projeto" erro={erros.projeto}>
                     {/* `select` não tem `readOnly`. */}
                     <Select
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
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
                     </Select>
                  </Campo>
                  <Campo
                     campo="ultimoVoo"
                     label="Último voo"
                     erro={erros.ultimoVoo}
                  >
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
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

                  <Campo campo="total" label="Horas totais" erro={erros.total}>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        {...controle("total")}
                        readOnly={salvando}
                        placeholder="HHHH:MM"
                        autoComplete="off"
                        className="tabular-nums"
                     />
                  </Campo>
                  <Campo campo="ano" label="Horas no ano" erro={erros.ano}>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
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
                     <Alert color="failure" icon={HiExclamation}>
                        <span className="text-xs whitespace-pre-line">
                           {falha}
                        </span>
                     </Alert>
                  </div>
               )}

               <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                  <Button
                     color="gray"
                     size="sm"
                     className="text-xs"
                     onClick={fechar}
                     disabled={salvando}
                  >
                     Cancelar
                  </Button>
                  {/* `aria-disabled`: `disabled` tiraria o foco de quem enviou pelo
                      teclado; a trava é `salvandoRef`. */}
                  <Button
                     type="submit"
                     color="primary"
                     size="sm"
                     className="text-xs"
                     aria-disabled={salvando}
                     aria-busy={salvando}
                  >
                     {salvando ? (
                        <>
                           <Spinner size="sm" color="white" className="mr-2" />
                           Salvando…
                        </>
                     ) : (
                        "Salvar"
                     )}
                  </Button>
               </div>
            </form>
         </ModalBody>
      </Modal>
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
         <Label
            htmlFor={`horas-ant-linha-${campo}`}
            className="mb-1 block text-xs"
         >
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
