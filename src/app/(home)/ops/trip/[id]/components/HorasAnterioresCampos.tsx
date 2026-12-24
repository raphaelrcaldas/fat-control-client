/**
 * Data de cadastro e observação, cada uma com edição inline própria, no padrão
 * de `EditableTripField` (chip, lápis, ✓/✕ de `FieldActions`). Cada campo tem o
 * próprio rascunho e erro; os dois podem ficar abertos ao mesmo tempo.
 * Salvar com outra gravação em voo responde "aguarde" no próprio campo.
 */

import {
   useEffect,
   useRef,
   useState,
   type KeyboardEvent,
   type ReactNode,
} from "react";
import clsx from "clsx";
import { Textarea, TextInput } from "flowbite-react";
import { HiAnnotation, HiCalendar } from "react-icons/hi";
import { formatDateFull } from "utils/dateHandler";
import {
   DATA_MIN,
   dataMaxEtapa,
} from "@/app/(home)/estatistica/etapas/missao/context/validators";
import { FieldIconChip } from "@/app/(home)/users/[id]/components/FieldIconChip";
import {
   FieldEditButton,
   FieldSaveCancel,
} from "@/app/(home)/users/[id]/components/FieldActions";
import { useReturnFocusOnClose } from "@/app/(home)/users/[id]/components/useReturnFocusOnClose";
import {
   CONTROL_TEXT,
   EDITOR_W,
} from "@/app/(home)/users/[id]/components/fieldStyles";
import {
   AGUARDE,
   DATA_INCOMPLETA,
   mensagemDeFalha,
   OBS_MAX,
   Recusa,
   validarDataCadastro,
} from "./horasAnterioresForm";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

const AJUDA_DATA =
   "Data do extrato do sistema oficial. Voos a partir desta data contam pelas etapas lançadas aqui.";

/** `ocupado`: outra gravação em voo. `descartado`: conflito já avisado. */
export type ResultadoGravacao = "salvo" | "ocupado" | "descartado";

interface CampoProps {
   podeEditar: boolean;
   editando: boolean;
   /** Alguma gravação da aba em voo. */
   ocupado: boolean;
   onEditar: () => void;
   onFechar: () => void;
}

/** Trava síncrona, erro no próprio campo e Enter/Esc. */
function useSalvarCampo(
   onFechar: () => void,
   ocupado: boolean,
   onCancelar?: () => void
) {
   const [salvando, setSalvando] = useState(false);
   // `regra`: recusado pelas regras contra o cadastro, que pode mudar depois.
   const [erro, setErro] = useState<{ texto: string; regra?: boolean }>();
   const salvandoRef = useRef(false);

   // A recusa por gravação alheia perde o sentido quando ela termina.
   if (erro?.texto === AGUARDE && !ocupado) setErro(undefined);

   async function enviar(gravar: () => Promise<ResultadoGravacao>) {
      if (salvandoRef.current) return;
      salvandoRef.current = true;
      setSalvando(true);
      setErro(undefined);
      try {
         const resultado = await gravar();
         if (resultado === "salvo") onFechar();
         if (resultado === "ocupado") setErro({ texto: AGUARDE });
      } catch (err: unknown) {
         setErro({
            texto: mensagemDeFalha(err, "Erro ao salvar as horas anteriores"),
            regra: err instanceof Recusa,
         });
      } finally {
         salvandoRef.current = false;
         setSalvando(false);
      }
   }

   function cancelar() {
      setErro(undefined);
      onFechar();
      onCancelar?.();
   }

   /** `salvar` ausente: o Enter é do controle (quebra de linha). */
   function teclas(salvar?: () => void) {
      return (e: KeyboardEvent) => {
         if (e.key !== "Escape" && !(salvar && e.key === "Enter")) return;
         // Sem isto o keypress do Enter cai no lápis recém-focado e reabre.
         e.preventDefault();
         if (salvando || e.repeat) return;
         if (e.key === "Enter") salvar();
         else cancelar();
      };
   }

   return {
      salvando,
      erro,
      setErro,
      enviar,
      cancelar,
      teclas,
   };
}

interface LinhaCampoProps {
   icon: typeof HiCalendar;
   label: string;
   editando: boolean;
   children: ReactNode;
}

function LinhaCampo({ icon, label, editando, children }: LinhaCampoProps) {
   return (
      <div
         className={clsx(
            "flex items-center gap-3 px-4",
            editando ? "py-2.5" : "py-3"
         )}
      >
         <FieldIconChip icon={icon} tone={editando ? "blue" : undefined} />
         <div className="min-w-0 flex-1">
            <p className="mb-0.5 text-xs font-medium tracking-wide text-gray-500 uppercase">
               {label}
            </p>
            {children}
         </div>
      </div>
   );
}

function ErroCampo({ id, erro }: { id: string; erro?: string }) {
   if (!erro) return null;
   return (
      <p
         id={id}
         role="alert"
         className="mt-1 text-xs whitespace-pre-line text-red-600"
      >
         {erro}
      </p>
   );
}

interface CampoDataProps extends CampoProps {
   valor: string | null;
   /** Motivo que impede a data nova, ou `undefined`. */
   conflito: (data: string) => string | undefined;
   onSalvar: (data: string) => Promise<ResultadoGravacao>;
   /** Só o cancelamento; salvar fecha sem passar por aqui. */
   onCancelar: () => void;
}

export function CampoDataCadastro({
   valor,
   conflito,
   onSalvar,
   onCancelar,
   ...props
}: CampoDataProps) {
   const editando = props.editando && props.podeEditar;
   const inputRef = useRef<HTMLInputElement>(null);
   const lapisRef = useReturnFocusOnClose(editando);
   const [data, setData] = useState("");
   const {
      salvando,
      erro: falha,
      setErro,
      enviar,
      cancelar,
      teclas,
   } = useSalvarCampo(props.onFechar, props.ocupado, onCancelar);
   // Conflito com as linhas é recalculado: corrigida a linha, o aviso sai.
   const erro = falha?.regra ? conflito(data) : falha?.texto;
   const hoje = dataMaxEtapa();

   function abrir() {
      setData(valor ?? "");
      setErro(undefined);
      props.onEditar();
   }

   function salvar() {
      // Data pela metade chega como "": só o `validity` a distingue de vazia.
      const invalida = inputRef.current?.validity.badInput
         ? DATA_INCOMPLETA
         : validarDataCadastro(data, hoje);
      const recusa = invalida ? undefined : conflito(data);
      const problema = invalida ?? recusa;
      if (problema) {
         setErro({ texto: problema, regra: !!recusa });
         inputRef.current?.focus();
         return;
      }
      if (data === valor) return props.onFechar();
      enviar(() => onSalvar(data));
   }

   return (
      <LinhaCampo
         icon={HiCalendar}
         label="Data de cadastro"
         editando={editando}
      >
         {editando ? (
            <>
               <div className="flex items-center gap-1.5">
                  <div className={clsx(EDITOR_W, CONTROL_TEXT)}>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        ref={inputRef}
                        aria-label="Data de cadastro"
                        aria-invalid={!!erro}
                        aria-describedby={clsx(
                           "horas-ant-data-ajuda",
                           erro && "horas-ant-data-erro"
                        )}
                        color={erro ? "failure" : "gray"}
                        type="date"
                        min={DATA_MIN}
                        max={hoje}
                        value={data}
                        readOnly={salvando}
                        onChange={(e) => {
                           setData(e.target.value);
                           setErro(undefined);
                        }}
                        onKeyDown={teclas(salvar)}
                        autoFocus
                     />
                  </div>
                  <FieldSaveCancel
                     onSave={salvar}
                     onCancel={cancelar}
                     saving={salvando}
                  />
               </div>
               <ErroCampo id="horas-ant-data-erro" erro={erro} />
            </>
         ) : (
            <div className="flex items-center gap-1.5">
               <p className="text-xs leading-tight font-semibold text-gray-900 tabular-nums">
                  {valor ? formatDateFull(valor) : "—"}
               </p>
               {props.podeEditar && (
                  <FieldEditButton
                     ref={lapisRef}
                     label="Data de cadastro"
                     onClick={abrir}
                  />
               )}
            </div>
         )}
         <p id="horas-ant-data-ajuda" className="mt-1 text-xs text-gray-500">
            {AJUDA_DATA}
         </p>
      </LinhaCampo>
   );
}

interface CampoObsProps extends CampoProps {
   valor: string | null;
   onSalvar: (obs: string | null) => Promise<ResultadoGravacao>;
}

export function CampoObservacao({ valor, onSalvar, ...props }: CampoObsProps) {
   const editando = props.editando && props.podeEditar;
   const lapisRef = useReturnFocusOnClose(editando);
   const [obs, setObs] = useState("");
   const {
      salvando,
      erro: falha,
      setErro,
      enviar,
      cancelar,
      teclas,
   } = useSalvarCampo(props.onFechar, props.ocupado);
   const erro = falha?.texto;
   const textoRef = useRef<HTMLTextAreaElement>(null);
   const tamanho = obs.trim().length;

   // O `autoFocus` deixa o cursor no início do texto.
   useEffect(() => {
      const el = textoRef.current;
      if (editando && el)
         el.setSelectionRange(el.value.length, el.value.length);
   }, [editando]);

   function abrir() {
      setObs(valor ?? "");
      setErro(undefined);
      props.onEditar();
   }

   function salvar() {
      if (tamanho > OBS_MAX) {
         setErro({ texto: `Máximo de ${OBS_MAX} caracteres` });
         return;
      }
      const nova = obs.trim() || null;
      if (nova === valor) return props.onFechar();
      enviar(() => onSalvar(nova));
   }

   return (
      <LinhaCampo icon={HiAnnotation} label="Observação" editando={editando}>
         {editando ? (
            <>
               <div className="flex items-start gap-1.5">
                  <div className={EDITOR_W}>
                     <Textarea
                        ref={textoRef}
                        aria-label="Observação"
                        aria-invalid={!!erro}
                        aria-describedby={clsx(
                           "horas-ant-obs-contador",
                           erro && "horas-ant-obs-erro"
                        )}
                        color={erro ? "failure" : "gray"}
                        rows={3}
                        className="text-xs"
                        value={obs}
                        readOnly={salvando}
                        onChange={(e) => {
                           setObs(e.target.value);
                           setErro(undefined);
                        }}
                        onKeyDown={teclas()}
                        autoFocus
                     />
                     <p
                        id="horas-ant-obs-contador"
                        className={clsx(
                           "mt-1 text-right text-xs tabular-nums",
                           tamanho > OBS_MAX ? "text-red-600" : "text-gray-500"
                        )}
                     >
                        {tamanho}/{OBS_MAX}
                     </p>
                  </div>
                  <FieldSaveCancel
                     onSave={salvar}
                     onCancel={cancelar}
                     saving={salvando}
                     enterSaves={false}
                  />
               </div>
               <ErroCampo id="horas-ant-obs-erro" erro={erro} />
            </>
         ) : (
            <div className="flex items-center gap-1.5">
               <p className="min-w-0 text-xs font-semibold break-words whitespace-pre-line text-gray-900">
                  {valor || "—"}
               </p>
               {props.podeEditar && (
                  <FieldEditButton
                     ref={lapisRef}
                     label="Observação"
                     onClick={abrir}
                  />
               )}
            </div>
         )}
      </LinhaCampo>
   );
}
