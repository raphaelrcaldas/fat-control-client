"use client";

import { useRef } from "react";
import {
   Button,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Spinner,
} from "flowbite-react";
import type { RelatorioVoo } from "services/routes/estatistica/relatoriosVoo";
import { formatDiaSemana } from "utils/dateHandler";

interface Props {
   relatorio: RelatorioVoo;
   aberto: boolean;
   excluindo: boolean;
   onFechar: () => void;
   onConfirmar: () => void;
}

export function ExcluirRelatorioModal(props: Props) {
   const { relatorio } = props;
   const cancelarRef = useRef<HTMLButtonElement>(null);
   return (
      <Modal
         show={props.aberto}
         size="md"
         dismissible={!props.excluindo}
         initialFocus={cancelarRef}
         onClose={props.excluindo ? undefined : props.onFechar}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               Excluir relatório
            </span>
         </ModalHeader>
         <ModalBody>
            <p className="text-xs text-slate-700">
               O relatório da{" "}
               <strong className="font-mono">{relatorio.anv}</strong> de{" "}
               {formatDiaSemana(relatorio.data)} será apagado do arquivo e do
               armazenamento. Isso não pode ser desfeito.
            </p>
         </ModalBody>
         <ModalFooter>
            <Button
               color="red"
               size="sm"
               className="text-xs"
               onClick={props.onConfirmar}
               disabled={props.excluindo}
               aria-busy={props.excluindo}
            >
               {props.excluindo ? (
                  <>
                     <Spinner size="sm" color="white" className="mr-2" />
                     Excluindo…
                  </>
               ) : (
                  "Excluir"
               )}
            </Button>
            <Button
               ref={cancelarRef}
               color="light"
               size="sm"
               className="text-xs"
               onClick={props.onFechar}
               disabled={props.excluindo}
            >
               Cancelar
            </Button>
         </ModalFooter>
      </Modal>
   );
}
