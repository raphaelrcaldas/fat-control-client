import { MdError } from "react-icons/md";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";

interface ErrorModalProps {
   show: boolean;
   onClose: () => void;
   errorMessage: string;
   errorTitle?: string;
}

export function ErrorModal({
   show,
   onClose,
   errorMessage,
   errorTitle = "Erro",
}: ErrorModalProps) {
   return (
      <Dialog open={show} onOpenChange={onClose}>
         <DialogContent size="xl">
            <DialogHeader>
               <DialogTitle className="flex gap-2.5">
                  <MdError
                     aria-hidden
                     className="mt-0.5 size-6 shrink-0 text-red-600"
                  />
                  {errorTitle}
               </DialogTitle>
            </DialogHeader>
            <DialogBody>
               <DialogDescription className="whitespace-pre-wrap text-slate-800">
                  {errorMessage}
               </DialogDescription>
            </DialogBody>
            <DialogFooter>
               <Button variant="outline" size="sm" onClick={onClose}>
                  Fechar
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
