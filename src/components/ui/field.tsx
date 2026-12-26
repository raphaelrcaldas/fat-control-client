import {
   cloneElement,
   type AriaAttributes,
   type ReactElement,
   type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { Label } from "./label";

/** Rótulo, controle e mensagem de um campo. O controle é o único filho e recebe
 *  daqui o `id`, o estado de erro e a ligação com a mensagem. */
export function Field({
   id,
   label,
   required,
   error,
   hint,
   className,
   children,
}: {
   id: string;
   label: ReactNode;
   required?: boolean;
   /** Erro do campo no React Hook Form. */
   error?: { message?: unknown };
   /** Ajuda abaixo do campo; o erro toma o lugar dela. */
   hint?: ReactNode;
   className?: string;
   children: ReactElement<{ id?: string } & AriaAttributes>;
}) {
   const mensagem = error ? String(error.message || "Campo inválido") : hint;
   const mensagemId = `${id}-mensagem`;
   return (
      <div className={cn("flex min-w-0 flex-col gap-2", className)}>
         <Label htmlFor={id} className="font-semibold">
            {label}
            {required && <span className="text-red-500"> *</span>}
         </Label>
         {cloneElement(children, {
            id,
            "aria-invalid": error ? true : undefined,
            "aria-describedby": mensagem ? mensagemId : undefined,
         })}
         {mensagem && (
            <p
               id={mensagemId}
               className={cn(
                  "text-xs",
                  error ? "text-red-600" : "text-gray-500"
               )}
            >
               {mensagem}
            </p>
         )}
      </div>
   );
}
