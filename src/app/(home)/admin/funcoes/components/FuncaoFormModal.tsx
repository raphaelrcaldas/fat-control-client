"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useEffect, useState } from "react";
import {
   Button,
   Spinner,
   Checkbox,
   Label,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Select,
   TextInput,
} from "flowbite-react";
import clsx from "clsx";
import { FUNC_CORES, getFuncColors } from "@/constants/tripulantes/funcoes";
import type { Funcao, FuncaoUpsert } from "services/routes/funcs";

interface FuncaoFormModalProps {
   show: boolean;
   /** null = criação; a função existente entra em edição (código imutável). */
   funcao: Funcao | null;
   isSaving: boolean;
   onClose: () => void;
   onSubmit: (data: FuncaoUpsert & { cod: string }) => void;
}

const VAZIO: FuncaoUpsert & { cod: string } = {
   cod: "",
   nome: "",
   nome_curto: "",
   cor: "gray",
   ordem: 1,
   esporadica: false,
   active: true,
};

export function FuncaoFormModal({
   show,
   funcao,
   isSaving,
   onClose,
   onSubmit,
}: FuncaoFormModalProps) {
   const [form, setForm] = useState(VAZIO);

   useEffect(() => {
      if (!show) return;
      setForm(
         funcao
            ? {
                 cod: funcao.cod,
                 nome: funcao.nome,
                 nome_curto: funcao.nome_curto,
                 cor: funcao.cor,
                 ordem: funcao.ordem,
                 esporadica: funcao.esporadica,
                 active: funcao.active,
              }
            : VAZIO
      );
   }, [show, funcao]);

   const editando = funcao !== null;
   const codValido = /^[a-z]{2,3}$/.test(form.cod.trim().toLowerCase());
   const podeSalvar =
      form.nome.trim() !== "" && form.nome_curto.trim() !== "" && codValido;

   return (
      <Modal
         show={show}
         onClose={isSaving ? undefined : onClose}
         size="sm"
         dismissible={!isSaving}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               {editando ? `Editar função ${funcao.cod}` : "Nova função"}
            </span>
         </ModalHeader>
         <ModalBody>
            <div className="grid grid-cols-2 gap-3.5">
               <div className="flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="func-cod">
                     Código
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="func-cod"
                     value={form.cod}
                     maxLength={3}
                     disabled={editando}
                     placeholder="pil"
                     color={form.cod === "" || codValido ? "gray" : "failure"}
                     onChange={(e) =>
                        setForm((f) => ({
                           ...f,
                           cod: e.target.value.toLowerCase(),
                        }))
                     }
                  />
                  <p className="text-xs text-slate-500">
                     2 a 3 letras. É a chave usada no tripulante — não muda
                     depois de criada.
                  </p>
               </div>

               <div className="flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="func-ordem">
                     Ordem
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="func-ordem"
                     type="number"
                     min={0}
                     max={99}
                     value={form.ordem}
                     onChange={(e) =>
                        setForm((f) => ({
                           ...f,
                           ordem: Number(e.target.value),
                        }))
                     }
                  />
               </div>

               <div className="col-span-2 flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="func-nome">
                     Nome
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="func-nome"
                     value={form.nome}
                     placeholder="Piloto"
                     onChange={(e) =>
                        setForm((f) => ({ ...f, nome: e.target.value }))
                     }
                  />
               </div>

               <div className="flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="func-curto">
                     Nome curto
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="func-curto"
                     value={form.nome_curto}
                     placeholder="Obs-SAR"
                     onChange={(e) =>
                        setForm((f) => ({ ...f, nome_curto: e.target.value }))
                     }
                  />
               </div>

               <div className="flex flex-col gap-2">
                  <Label className="text-xs" htmlFor="func-cor">
                     Cor
                  </Label>
                  <div className="flex items-center gap-2">
                     <Select
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="func-cor"
                        className="flex-1"
                        value={form.cor}
                        onChange={(e) =>
                           setForm((f) => ({ ...f, cor: e.target.value }))
                        }
                     >
                        {FUNC_CORES.map((cor) => (
                           <option key={cor} value={cor}>
                              {cor}
                           </option>
                        ))}
                     </Select>
                     <span
                        aria-hidden
                        className={clsx(
                           "size-8 shrink-0 rounded-md",
                           getFuncColors(form.cor).bar
                        )}
                     />
                  </div>
               </div>

               <Label
                  htmlFor="func-esporadica"
                  className="col-span-2 flex cursor-pointer items-center gap-2 text-xs"
               >
                  <Checkbox
                     id="func-esporadica"
                     color="primary"
                     checked={form.esporadica}
                     onChange={() =>
                        setForm((f) => ({ ...f, esporadica: !f.esporadica }))
                     }
                  />
                  <span className="text-xs text-slate-700">
                     Função esporádica (sem controle de posição a bordo)
                  </span>
               </Label>

               <Label
                  htmlFor="func-active"
                  className="col-span-2 flex cursor-pointer items-center gap-2 text-xs"
               >
                  <Checkbox
                     id="func-active"
                     color="primary"
                     checked={form.active}
                     onChange={() =>
                        setForm((f) => ({ ...f, active: !f.active }))
                     }
                  />
                  <span className="text-xs text-slate-700">
                     Ativa (disponível para as unidades escolherem)
                  </span>
               </Label>
            </div>
         </ModalBody>
         <ModalFooter>
            <Button
               className="text-xs"
               size="sm"
               color="primary"
               disabled={!podeSalvar || isSaving}
               aria-busy={isSaving}
               onClick={() =>
                  onSubmit({ ...form, cod: form.cod.trim().toLowerCase() })
               }
            >
               {isSaving ? (
                  <>
                     <Spinner size="sm" color="white" className="mr-2" />
                     Salvando…
                  </>
               ) : (
                  "Salvar"
               )}
            </Button>
            <Button
               className="text-xs"
               size="sm"
               color="light"
               onClick={onClose}
               disabled={isSaving}
            >
               Cancelar
            </Button>
         </ModalFooter>
      </Modal>
   );
}
