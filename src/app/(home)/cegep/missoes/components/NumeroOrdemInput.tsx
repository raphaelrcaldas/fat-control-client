"use client";

import { Input } from "@/components/ui/input";

type Props = {
   id: string;
   value: string;
   /** Só é chamado quando os dígitos mudam. */
   onChange: (digitos: string) => void;
};

/**
 * Nº da Ordem: só dígitos. Filtra o valor, e não a tecla: colar, atalhos e
 * navegação seguem funcionando.
 */
export function NumeroOrdemInput({ id, value, onChange }: Props) {
   return (
      <Input
         id={id}
         inputMode="numeric"
         value={value}
         onChange={(e) => {
            const campo = e.target;
            const digitado = campo.value;
            const digitos = digitado.replace(/\D/g, "");
            if (digitos !== digitado) {
               // Reescrito aqui, com o cursor no lugar: deixado para o React,
               // ele iria para o fim.
               const cursor = digitado
                  .slice(0, campo.selectionStart ?? digitado.length)
                  .replace(/\D/g, "").length;
               campo.value = digitos;
               campo.setSelectionRange(cursor, cursor);
            }
            // Caractere recusado não é escolha: o filtro voltaria à página 1.
            if (digitos !== value) onChange(digitos);
         }}
         placeholder="Número"
      />
   );
}
