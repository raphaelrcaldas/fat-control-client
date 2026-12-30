"use client";

import { useEffect, useRef, useState } from "react";
import { HiOutlinePencil } from "react-icons/hi";
import { Input } from "@/components/ui/input";

interface InlineNameInputProps {
   value: string;
   /** Chamado no blur/Enter com o nome já aparado. Nunca a cada tecla. */
   onCommit: (nome: string) => void;
   ariaLabel: string;
   maxLength?: number;
   /** Trava no envio: a resposta do salvamento substitui o rascunho. */
   disabled?: boolean;
}

/**
 * Título editável no lugar. O texto digitado vive em estado local e só chega
 * ao rascunho no commit (Enter ou blur) — teclar aqui não pode disparar
 * re-render da tabela inteira. `Esc` descarta.
 */
export function InlineNameInput({
   value,
   onCommit,
   ariaLabel,
   maxLength = 80,
   disabled,
}: InlineNameInputProps) {
   const [editing, setEditing] = useState(false);
   const [text, setText] = useState(value);
   const inputRef = useRef<HTMLInputElement>(null);

   // Fora do modo de edição o campo espelha o valor externo (ex.: eco do save).
   useEffect(() => {
      if (!editing) setText(value);
   }, [value, editing]);

   useEffect(() => {
      if (editing) inputRef.current?.select();
   }, [editing]);

   function commit() {
      const limpo = text.trim();
      setEditing(false);
      if (!limpo) {
         setText(value);
         return;
      }
      if (limpo !== value) onCommit(limpo);
   }

   if (!editing) {
      return (
         <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={disabled}
            aria-label={`${ariaLabel}: ${value}. Clique para renomear`}
            className="focus-visible:ring-primary-500 group inline-flex min-h-6 max-w-full min-w-0 items-center gap-1 rounded text-left focus:outline-none focus-visible:ring-2"
         >
            <span className="truncate" title={value}>
               {value}
            </span>
            <HiOutlinePencil
               aria-hidden
               className="size-3.5 shrink-0 text-slate-500 transition-colors group-hover:text-slate-700"
            />
         </button>
      );
   }

   return (
      <Input
         ref={inputRef}
         disabled={disabled}
         value={text}
         aria-label={ariaLabel}
         maxLength={maxLength}
         autoFocus
         onChange={(e) => setText(e.target.value)}
         onBlur={commit}
         onKeyDown={(e) => {
            if (e.key === "Enter") {
               e.preventDefault();
               commit();
            }
            if (e.key === "Escape") {
               e.preventDefault();
               setText(value);
               setEditing(false);
            }
         }}
         className="max-w-md py-0.5 text-base font-semibold"
      />
   );
}
