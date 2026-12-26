import type { ReactNode } from "react";
import { HiTrash } from "react-icons/hi";
import { Button } from "@/components/ui/button";
import {
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { formatPhone, formatSaram } from "@/constants/formats";
import { formatPgDisplay } from "@/constants/militar/postos";

/** Cabeçalho da janela de um militar: "MJ Bastos" e, embaixo, quem é. */
export function MilitarDialogHeader({
   militar: { p_g, nome_guerra, nome_completo, saram, telefone },
   actions,
   children,
}: {
   militar: {
      p_g: string;
      nome_guerra: string;
      nome_completo?: string | null;
      saram?: string | null;
      telefone?: string | null;
   };
   actions?: ReactNode;
   /** Mais dados, depois do nome completo. */
   children?: ReactNode;
}) {
   return (
      <DialogHeader className="px-5 py-3.5" actions={actions}>
         <DialogTitle className="sm:text-base">
            <span className="uppercase">{formatPgDisplay(p_g)}</span>{" "}
            <span className="capitalize">{nome_guerra}</span>
         </DialogTitle>
         <DialogDescription className="flex flex-wrap gap-x-3">
            {nome_completo && (
               <span className="capitalize">{nome_completo}</span>
            )}
            {saram && <span>SARAM {formatSaram(saram)}</span>}
            {telefone && <span>{formatPhone(telefone)}</span>}
            {children}
         </DialogDescription>
      </DialogHeader>
   );
}

/** Rodapé da janela de cadastro: Excluir à esquerda, Cancelar e Salvar à
 *  direita. */
export function CadastroFooter({
   form,
   readOnly,
   ocupado,
   salvando,
   impedimento,
   onExcluir,
   onClose,
}: {
   /** `id` do formulário, quando o rodapé fica fora dele. */
   form?: string;
   readOnly: boolean;
   /** Alguma gravação em curso. */
   ocupado: boolean;
   salvando: boolean;
   /** Por que ainda não dá para salvar. */
   impedimento?: string;
   /** Ausente: nada a excluir, ou sem permissão. */
   onExcluir?: () => void;
   onClose: () => void;
}) {
   return (
      <DialogFooter className="gap-2">
         {onExcluir && (
            <Button
               variant="ghost"
               size="sm"
               className="mr-auto max-md:flex-none"
               disabled={ocupado}
               onClick={onExcluir}
            >
               <HiTrash />
               Excluir
            </Button>
         )}
         <Button
            variant="outline"
            size="sm"
            disabled={ocupado}
            onClick={onClose}
         >
            {readOnly ? "Fechar" : "Cancelar"}
         </Button>
         {!readOnly && (
            <Button
               size="sm"
               type="submit"
               form={form}
               disabled={ocupado || !!impedimento}
               aria-busy={salvando}
               title={impedimento}
            >
               {salvando && <Spinner />}
               {salvando ? "Salvando…" : "Salvar"}
            </Button>
         )}
      </DialogFooter>
   );
}

export const SEM_ALTERACAO = "Nenhuma alteração para salvar";
