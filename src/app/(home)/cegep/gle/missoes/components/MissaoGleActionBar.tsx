import { HiCheck, HiTrash } from "react-icons/hi";

import { PermBased } from "@/app/(home)/hooks/usePermBased";
import type { MissaoGle } from "services/routes/cegep/gleMissoes";

import { GerarGleDocxButton } from "./GerarGleDocxButton";
import { HeaderAction } from "@/components/header/HeaderAction";

interface MissaoGleActionBarProps {
   isNew: boolean;
   isLoading: boolean;
   missao: MissaoGle | null;
   onSave: () => void;
   onDelete: () => void;
}

/**
 * Ações do editor de GLE, mantidas no cabeçalho.
 *
 * GLE não tem modo de visualização, edição separada ou clonagem: o editor é
 * sempre editável e oferece somente salvar e, quando aplicável, excluir.
 */
export function MissaoGleActionBar({
   isNew,
   isLoading,
   missao,
   onSave,
   onDelete,
}: MissaoGleActionBarProps) {
   return (
      <>
         {/* Sem permissão, o controle some em vez de virar um botão desabilitado
             que sugere uma ação disponível e só falharia no backend. */}
         <PermBased
            resource="cegep.gle"
            requiredPerm={isNew ? "create" : "update"}
         >
            <HeaderAction
               size="xs"
               icon={HiCheck}
               label={isNew ? "Criar missão" : "Salvar"}
               busy={isLoading}
               busyLabel="Salvando…"
               onClick={onSave}
               disabled={isLoading}
            />
         </PermBased>

         {!isNew && missao && (
            <PermBased resource="cegep.gle" requiredPerm="view">
               <GerarGleDocxButton missao={missao} />
            </PermBased>
         )}

         {!isNew && (
            <PermBased resource="cegep.gle" requiredPerm="delete">
               <HeaderAction
                  size="xs"
                  variant="outline"
                  iconClassName="text-red-700"
                  icon={HiTrash}
                  label="Excluir"
                  onClick={onDelete}
                  disabled={isLoading}
               />
            </PermBased>
         )}
      </>
   );
}
