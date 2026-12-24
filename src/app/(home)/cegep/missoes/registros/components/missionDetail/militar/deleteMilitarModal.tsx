import { Modal, ModalBody, Button } from "flowbite-react";
import { HiXMark, HiTrash } from "react-icons/hi2";
import { UserMission } from "services/routes/cegep/missoes";

type DeleteMilitarModalProps = {
   show: boolean;
   setShow: (show: boolean) => void;
   userMis: UserMission;
   onConfirm: () => void;
};

export function DeleteMilitarModal({
   show,
   setShow,
   userMis,
   onConfirm,
}: DeleteMilitarModalProps) {
   const handleConfirm = () => {
      onConfirm();
      setShow(false);
   };

   return (
      <Modal
         show={show}
         size="md"
         onClose={() => setShow(false)}
         dismissible
         popup
      >
         <ModalBody className="p-0">
            <div className="relative">
               {/* Botão fechar */}
               <button
                  onClick={() => setShow(false)}
                  aria-label="Fechar"
                  className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
               >
                  <HiXMark className="h-6 w-6" />
               </button>

               {/* Conteúdo */}
               <div className="space-y-5 p-5">
                  <div className="space-y-3 text-center">
                     <h3 className="text-xl font-bold text-gray-900">
                        Confirmar Exclusão
                     </h3>
                     <p className="text-sm text-gray-600">
                        Tem certeza que deseja excluir este militar da missão?
                     </p>
                  </div>

                  {/* Card com informações do militar */}
                  <div className="space-y-3 rounded border border-slate-200 bg-gray-50 p-4">
                     <div className="text-center">
                        <p className="text-base font-bold text-gray-900 uppercase">
                           <span className="text-blue-600 uppercase">
                              {userMis.p_g}
                           </span>{" "}
                           <span className="text-gray-700">
                              {userMis.user.nome_guerra}
                           </span>
                        </p>
                     </div>
                  </div>

                  {/* Botões de ação */}
                  <div className="flex gap-3 pt-2">
                     <Button
                        size="sm"
                        color="gray"
                        onClick={() => setShow(false)}
                        className="flex-1 text-xs"
                     >
                        <HiXMark className="mr-2 h-4 w-4" />
                        Cancelar
                     </Button>
                     <Button
                        size="sm"
                        color="red"
                        onClick={handleConfirm}
                        className="flex-1 text-xs"
                     >
                        <HiTrash className="mr-2 h-4 w-4" />
                        Excluir
                     </Button>
                  </div>
               </div>
            </div>
         </ModalBody>
      </Modal>
   );
}
