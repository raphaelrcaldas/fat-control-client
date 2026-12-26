/** Data de cadastro e observação das horas anteriores. Grava só o que mudou,
 *  sobre o cadastro que estiver no servidor. */

import { useRef, useState, type FormEvent } from "react";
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
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { HorasAnteriores } from "services/routes/ops/horasAnteriores";
import {
   DATA_MIN,
   dataMaxEtapa,
} from "@/app/(home)/estatistica/etapas/missao/context/validators";
import {
   AGUARDE,
   alterarCadastro,
   DATA_INCOMPLETA,
   mensagemDeFalha,
   OBS_MAX,
   validarDataCadastro,
   type Alteracao,
   type ResultadoGravacao,
} from "./horasAnterioresForm";

interface HorasAnterioresCadastroModalProps {
   show: boolean;
   /** `false` tira a janela da tela sem perder o que foi digitado. */
   visivel: boolean;
   cadastro: HorasAnteriores;
   salvando: boolean;
   onGravar: (alterar: Alteracao) => Promise<ResultadoGravacao>;
   onSalvo: () => void;
   onFechar: () => void;
}

export function HorasAnterioresCadastroModal({
   show,
   ...props
}: HorasAnterioresCadastroModalProps) {
   return show ? <Formulario {...props} /> : null;
}

/** Dono do rascunho: fica acima do `Dialog`, que desmonta o conteúdo. */
function Formulario({
   visivel,
   cadastro,
   salvando,
   onGravar,
   onSalvo,
   onFechar,
}: Omit<HorasAnterioresCadastroModalProps, "show">) {
   const dataRef = useRef<HTMLInputElement>(null);
   // Parte do cadastro de quando a janela abriu; um refetch não o reescreve, e
   // é ele que diz se a intenção era criar.
   const [inicial] = useState(cadastro);
   const [data, setData] = useState(inicial.data_cadastro ?? "");
   const [obs, setObs] = useState(inicial.obs ?? "");
   const [erroData, setErroData] = useState<string>();
   const [falha, setFalha] = useState<string>();
   const hoje = dataMaxEtapa();
   const criando = !inicial.data_cadastro;
   const tamanho = obs.trim().length;
   const obsLonga = tamanho > OBS_MAX;
   const sujo =
      data !== (inicial.data_cadastro ?? "") || obs !== (inicial.obs ?? "");

   async function enviar(e: FormEvent) {
      e.preventDefault();
      if (salvando || obsLonga) return;
      setFalha(undefined);
      const mudou = {
         data: data === inicial.data_cadastro ? undefined : data,
         obs: obs.trim() === (inicial.obs ?? "") ? undefined : obs.trim(),
      };
      // Data pela metade chega como "": só o `validity` a distingue de vazia.
      const invalida = dataRef.current?.validity.badInput
         ? DATA_INCOMPLETA
         : mudou.data !== undefined && validarDataCadastro(data, hoje);
      if (invalida) {
         setErroData(invalida);
         dataRef.current?.focus();
         return;
      }
      if (mudou.data === undefined && mudou.obs === undefined)
         return onFechar();
      try {
         const resultado = await onGravar((atual) =>
            alterarCadastro(atual, mudou, criando)
         );
         if (resultado === "salvo") onSalvo();
         if (resultado === "ocupado") setFalha(AGUARDE);
      } catch (err: unknown) {
         setFalha(mensagemDeFalha(err, "Erro ao salvar as horas anteriores"));
      }
   }

   return (
      <Dialog
         open={visivel}
         onOpenChange={onFechar}
         dismissible={!salvando}
         closeOnOutsideClick={!sujo}
      >
         {/* O foco na volta é da página: o botão de origem pode ter sumido. */}
         <DialogContent initialFocus={dataRef} finalFocus={false}>
            <DialogHeader>
               <DialogTitle>
                  {criando
                     ? "Cadastrar horas anteriores"
                     : "Editar horas anteriores"}
               </DialogTitle>
            </DialogHeader>
            <form
               noValidate
               onSubmit={enviar}
               className="flex min-h-0 flex-1 flex-col"
            >
               <DialogBody className="space-y-4">
                  <Field
                     id="horas-ant-data"
                     label="Data de cadastro"
                     required
                     error={erroData ? { message: erroData } : undefined}
                     hint="Data do extrato do sistema oficial. Voos a partir dela contam pelas etapas lançadas aqui."
                  >
                     <Input
                        ref={dataRef}
                        type="date"
                        min={DATA_MIN}
                        max={hoje}
                        value={data}
                        readOnly={salvando}
                        onChange={(e) => {
                           setData(e.target.value);
                           setErroData(undefined);
                           setFalha(undefined);
                        }}
                     />
                  </Field>
                  <Field
                     id="horas-ant-obs"
                     label="Observação"
                     error={
                        obsLonga
                           ? { message: `${tamanho} de ${OBS_MAX} caracteres` }
                           : undefined
                     }
                     hint={`${tamanho} de ${OBS_MAX} caracteres`}
                  >
                     <Textarea
                        rows={3}
                        value={obs}
                        readOnly={salvando}
                        onChange={(e) => setObs(e.target.value)}
                     />
                  </Field>
                  {falha && (
                     <Alert tone="danger" className="whitespace-pre-line">
                        {falha}
                     </Alert>
                  )}
               </DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     disabled={salvando}
                     onClick={onFechar}
                  >
                     Cancelar
                  </Button>
                  <Button
                     size="sm"
                     type="submit"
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
