"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { useCreateProposta } from "@/hooks/queries/usePropostas";
import { useToast } from "@/app/context/toast";
import { getDefaultFiscalYear, getFiscalYears } from "../../fiscalYears";

interface CreatePropostaModalProps {
   show: boolean;
   /** Exercício já selecionado na lista — vira o default do formulário. */
   anoInicial?: number;
   /** Nome sugerido no placeholder (ex.: "Proposta 4"). */
   sugestaoNome: string;
   onClose: () => void;
   /** Recebe o id da proposta recém-criada (a lista navega para o simulador). */
   onCreated: (id: number) => void;
}

/**
 * Criação de proposta: só nome e exercício de referência. Os cenários e as
 * linhas são montados depois, no simulador.
 */
export function CreatePropostaModal({
   show,
   anoInicial,
   sugestaoNome,
   onClose,
   onCreated,
}: CreatePropostaModalProps) {
   const { push } = useToast();
   const yearsRange = useMemo(() => getFiscalYears(), []);
   const anoPadrao = anoInicial ?? getDefaultFiscalYear();

   const [nome, setNome] = useState("");
   const [anoRef, setAnoRef] = useState<number>(anoPadrao);
   const [erroNome, setErroNome] = useState<string | null>(null);
   const nomeInputRef = useRef<HTMLInputElement>(null);

   const createMutation = useCreateProposta();
   const isSaving = createMutation.isPending;

   // Reabrir o modal recomeça o formulário do zero.
   useEffect(() => {
      if (show) {
         setNome("");
         setAnoRef(anoPadrao);
         setErroNome(null);
      }
   }, [show, anoPadrao]);

   async function handleSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (isSaving) return;
      const nomeLimpo = nome.trim();
      if (!nomeLimpo) {
         setErroNome("Informe um nome para a proposta.");
         nomeInputRef.current?.focus();
         return;
      }

      try {
         const result = await createMutation.mutateAsync({
            nome: nomeLimpo,
            ano_ref: anoRef,
         });
         if (result.data) onCreated(result.data.id);
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao criar a proposta";
         push({ title: "Erro", message, type: "error" });
      }
   }

   return (
      <Dialog open={show} onOpenChange={onClose} dismissible={!isSaving}>
         <DialogContent initialFocus={nomeInputRef}>
            <DialogHeader>
               <DialogTitle>Nova Proposta</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
               <DialogBody className="space-y-4">
                  <Field
                     id="proposta-nome"
                     label="Nome"
                     error={erroNome ? { message: erroNome } : undefined}
                  >
                     <Input
                        ref={nomeInputRef}
                        value={nome}
                        /* Mesmo teto do schema (`nome: str max_length=120`). */
                        maxLength={120}
                        placeholder={sugestaoNome}
                        onChange={(e) => {
                           setNome(e.target.value);
                           if (erroNome) setErroNome(null);
                        }}
                     />
                  </Field>

                  <Field
                     id="proposta-ano"
                     label="Exercício de referência"
                     hint="O exercício em análise pode ser trocado no simulador."
                  >
                     <NativeSelect
                        value={anoRef}
                        onChange={(e) => setAnoRef(Number(e.target.value))}
                     >
                        {yearsRange.map((y) => (
                           <option key={y} value={y}>
                              {y}
                           </option>
                        ))}
                     </NativeSelect>
                  </Field>
               </DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     onClick={onClose}
                     disabled={isSaving}
                  >
                     Cancelar
                  </Button>
                  <Button
                     type="submit"
                     size="sm"
                     disabled={isSaving}
                     aria-busy={isSaving}
                  >
                     {isSaving && <Spinner />}
                     {isSaving ? "Criando…" : "Criar proposta"}
                  </Button>
               </DialogFooter>
            </form>
         </DialogContent>
      </Dialog>
   );
}
