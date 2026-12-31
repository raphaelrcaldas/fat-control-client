import { FaRegClone } from "react-icons/fa";
import { HiCheck, HiPencilAlt, HiX } from "react-icons/hi";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PermBased } from "@/app/(home)/hooks/usePermBased";

interface MissionActionBarProps {
   editMode: boolean;
   isNew: boolean;
   podeSalvar: boolean;
   isLoading: boolean;
   onEdit: () => void;
   onCancelEdit: () => void;
   onSave: () => void;
   onClone?: () => void;
}

/**
 * Ações da missão, dentro do MissionHeader.
 *
 * A exclusão não fica aqui: mora numa seção própria no fim da página
 * (`MissionPage`), longe das ações do dia a dia.
 *
 * Sem moldura própria: o cabeçalho já é o cartão.
 */
export function MissionActionBar({
   editMode,
   isNew,
   podeSalvar,
   isLoading,
   onEdit,
   onCancelEdit,
   onSave,
   onClone,
}: MissionActionBarProps) {
   if (!editMode) {
      return (
         <PermBased resource="cegep.missoes" requiredPerm="create">
            <HeaderAction
               size="xs"
               icon={HiPencilAlt}
               label="Editar"
               onClick={onEdit}
            />
            {onClone && (
               <HeaderAction
                  size="xs"
                  variant="outline"
                  icon={FaRegClone}
                  label="Clonar"
                  onClick={onClone}
               />
            )}
         </PermBased>
      );
   }

   return (
      <>
         {!isNew && (
            <HeaderAction
               size="xs"
               variant="outline"
               icon={HiX}
               label="Cancelar"
               onClick={onCancelEdit}
               disabled={isLoading}
            />
         )}
         <PermBased resource="cegep.missoes" requiredPerm="create">
            <HeaderAction
               size="xs"
               icon={HiCheck}
               label={isNew ? "Criar Missão" : "Salvar Alterações"}
               busy={isLoading}
               busyLabel="Salvando…"
               onClick={onSave}
               disabled={!podeSalvar || isLoading}
            />
         </PermBased>
      </>
   );
}
