"use client";

import { useEffect, useRef, type RefObject } from "react";
import { HiCheck, HiPlus } from "react-icons/hi";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { PALETA } from "@/components/etiqueta/paletaEtiquetas";

export interface EtiquetaRascunho {
   nome: string;
   cor: string;
   descricao: string;
}

interface EtiquetaFormProps {
   nova: boolean;
   valor: EtiquetaRascunho;
   onChange: (valor: EtiquetaRascunho) => void;
   nomeDuplicado: boolean;
   podeSalvar: boolean;
   salvando: boolean;
   onSalvar: () => void;
   onCancelar: () => void;
   nomeRef: RefObject<HTMLInputElement | null>;
}

/** Criação ou edição de uma etiqueta, aberta dentro da própria lista. */
export function EtiquetaForm({
   nova,
   valor,
   onChange,
   nomeDuplicado,
   podeSalvar,
   salvando,
   onSalvar,
   onCancelar,
   nomeRef,
}: EtiquetaFormProps) {
   const formRef = useRef<HTMLFormElement>(null);
   const cor = valor.cor.toLowerCase();
   const corLivre = !PALETA.some((p) => p.cor === cor);

   // Aberto no fim da lista, o Salvar ficaria fora da área visível.
   useEffect(() => {
      nomeRef.current?.focus({ preventScroll: true });
      formRef.current?.scrollIntoView({ block: "nearest" });
   }, [nomeRef]);

   return (
      <form
         ref={formRef}
         aria-label={nova ? "Nova etiqueta" : "Editar etiqueta"}
         className="space-y-3.5 bg-slate-50 px-5 py-4 shadow-[inset_3px_0_0_var(--primary)]"
         noValidate
         onSubmit={(e) => {
            e.preventDefault();
            // O portal propaga o submit pela árvore do React
            e.stopPropagation();
            onSalvar();
         }}
      >
         {/* Prévia fiel: o mesmo chip das telas */}
         <div className="flex">
            <EtiquetaChip
               etiqueta={{ nome: valor.nome.trim() || "Prévia", cor }}
            />
         </div>

         <div className="grid items-start gap-3.5 sm:grid-cols-[2fr_3fr]">
            <Field
               id="etiqueta-nome"
               label="Nome"
               className="gap-1"
               error={
                  nomeDuplicado
                     ? { message: "Já existe uma etiqueta com esse nome." }
                     : undefined
               }
            >
               <Input
                  ref={nomeRef}
                  placeholder="LOCAL, NACIONAL, REVO…"
                  value={valor.nome}
                  maxLength={100}
                  onChange={(e) =>
                     onChange({ ...valor, nome: e.target.value.toUpperCase() })
                  }
               />
            </Field>
            <Field
               id="etiqueta-descricao"
               className="gap-1"
               label={
                  <>
                     Descrição{" "}
                     <span className="font-normal text-slate-500">
                        (opcional)
                     </span>
                  </>
               }
            >
               <Input
                  placeholder="Quando usar esta etiqueta"
                  value={valor.descricao}
                  maxLength={255}
                  onChange={(e) =>
                     onChange({ ...valor, descricao: e.target.value })
                  }
               />
            </Field>
         </div>

         <fieldset className="min-w-0">
            <legend className="mb-1.5 text-xs font-semibold">Cor</legend>
            <div className="flex flex-wrap items-center gap-2">
               {PALETA.map((p) => (
                  <label
                     key={p.cor}
                     title={p.nome}
                     className="has-focus-visible:outline-primary grid size-[26px] cursor-pointer rounded-full ring-slate-800 ring-offset-2 ring-offset-slate-50 has-checked:ring-2 has-focus-visible:outline-2 has-focus-visible:outline-offset-4"
                     style={{ backgroundColor: p.cor }}
                  >
                     <input
                        type="radio"
                        name="etiqueta-cor"
                        aria-label={p.nome}
                        className="size-full cursor-pointer appearance-none rounded-full outline-hidden"
                        checked={p.cor === cor}
                        onChange={() => onChange({ ...valor, cor: p.cor })}
                     />
                  </label>
               ))}
               {/* Cor livre (decisão do usuário): o nome sai sempre escuro no
                   chip, então a cor não compromete a leitura */}
               <label
                  className={cn(
                     "has-focus-visible:outline-primary border-input bg-background ml-1 flex min-h-[28px] cursor-pointer items-center gap-1.5 rounded border px-2 text-xs text-slate-700 ring-slate-800 ring-offset-2 ring-offset-slate-50 hover:bg-slate-100 has-focus-visible:outline-2 has-focus-visible:outline-offset-4",
                     corLivre && "ring-2"
                  )}
               >
                  <input
                     type="color"
                     value={cor}
                     onChange={(e) =>
                        onChange({ ...valor, cor: e.target.value })
                     }
                     className="size-[18px] cursor-pointer border-0 bg-transparent p-0 outline-hidden"
                  />
                  Outra cor
               </label>
            </div>
         </fieldset>

         <div className="flex justify-end gap-2">
            <Button
               variant="outline"
               size="xs"
               onClick={onCancelar}
               disabled={salvando}
            >
               Cancelar
            </Button>
            <Button
               type="submit"
               size="xs"
               disabled={!podeSalvar}
               aria-busy={salvando}
            >
               {salvando ? <Spinner /> : nova ? <HiPlus /> : <HiCheck />}
               {salvando ? "Salvando…" : nova ? "Criar etiqueta" : "Salvar"}
            </Button>
         </div>
      </form>
   );
}
