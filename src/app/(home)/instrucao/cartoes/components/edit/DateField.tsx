import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useRef, type ReactNode } from "react";
import { Button, Label, TextInput } from "flowbite-react";
import { HiX } from "react-icons/hi";
import ValidadeHint from "./ValidadeHint";
import AlteradoMarker from "./AlteradoMarker";

interface DateFieldProps {
   /** Aceita nó para o sufixo `sr-only` ("Validade de Inglês"). */
   label: ReactNode;
   /** Texto puro do rótulo, para o nome do botão de limpar. */
   labelText: string;
   name: string;
   value: string;
   onChange: React.ChangeEventHandler<HTMLInputElement>;
   /** Ausente no modo leitura: sem botão de limpar. */
   onClear?: () => void;
   disabled?: boolean;
   changed?: boolean;
   error?: string;
}

export default function DateField({
   label,
   labelText,
   name,
   value,
   onChange,
   onClear,
   disabled,
   changed,
   error,
}: DateFieldProps) {
   const inputRef = useRef<HTMLInputElement>(null);
   const hintId = `${name}-situacao`;
   const errorId = `${name}-error`;

   return (
      <div className="relative">
         {/* min-h fixo: o botão de limpar (24px), posicionado nesta linha,
             aparece e some sem empurrar o campo. */}
         <div className="flex min-h-[24px] items-center gap-2 pr-[32px]">
            <Label htmlFor={name} className="flex items-center gap-1.5 text-xs">
               {label}
               {changed && <AlteradoMarker />}
            </Label>
         </div>
         <div className="mt-1">
            <TextInput
               sizing="sm"
               theme={CAMPO_COMPACTO}
               ref={inputRef}
               id={name}
               name={name}
               type="date"
               // Sem `max`, o Chromium aceita ano de até 6 dígitos ("20270").
               max="9999-12-31"
               value={value}
               onChange={onChange}
               disabled={disabled}
               color={error ? "failure" : undefined}
               aria-invalid={!!error}
               aria-describedby={error ? `${hintId} ${errorId}` : hintId}
            />
         </div>
         {/* No celular, apagar um `<input type="date">` é difícil: o teclado
             não abre e o seletor nativo nem sempre tem "Limpar". Vem DEPOIS
             do input no DOM (ordem de Tab: campo, depois limpar) e sobe para
             a linha do rótulo por posição absoluta. */}
         {onClear && value && !disabled && (
            <Button
               type="button"
               color="light"
               size="xs"
               title={`Limpar ${labelText}`}
               aria-label={`Limpar ${labelText}`}
               className="absolute top-0 right-0 h-[24px] w-[24px] border-0 p-0 text-gray-500 hover:text-gray-900"
               onClick={() => {
                  onClear();
                  // O botão desmonta junto com o valor: sem isto o foco
                  // cairia no <body>.
                  inputRef.current?.focus();
               }}
            >
               <HiX aria-hidden className="h-4 w-4" />
            </Button>
         )}
         <ValidadeHint id={hintId} value={value} />
         {error && (
            <p id={errorId} className="mt-1 text-xs text-red-600">
               {error}
            </p>
         )}
      </div>
   );
}
