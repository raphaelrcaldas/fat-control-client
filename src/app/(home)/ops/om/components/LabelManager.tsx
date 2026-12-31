"use client";

import {
   useCreateEtiqueta,
   useUpdateEtiqueta,
   useDeleteEtiquetaOrdem,
} from "@/hooks/queries";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import {
   EtiquetaManager,
   type EtiquetaDoCatalogo,
} from "@/components/etiqueta/EtiquetaManager";

type LabelManagerProps = {
   onClose: () => void;
   labels: EtiquetaDoCatalogo[];
   labelsLoading?: boolean;
   labelsError?: boolean;
   labelsFetching?: boolean;
   onRetry: () => void;
   onLabelDeleted?: (id: number) => void;
};

// Mesmo recurso do backend (`routers/ops/om_etiquetas.py`): quem edita a OM
// administra as etiquetas dela, cada ação com a sua permissão
const RECURSO = "ops.ordem_missao";

/** A janela comum de etiquetas, ligada ao catálogo da ordem de missão. */
export function LabelManager(props: LabelManagerProps) {
   const { hasPerm } = usePermBased();
   const createMutation = useCreateEtiqueta();
   const updateMutation = useUpdateEtiqueta();
   const deleteMutation = useDeleteEtiquetaOrdem();

   return (
      <EtiquetaManager
         {...props}
         podeCriar={hasPerm(RECURSO, "create")}
         podeEditar={hasPerm(RECURSO, "update")}
         podeExcluir={hasPerm(RECURSO, "delete")}
         criar={createMutation.mutateAsync}
         atualizar={(id, data) => updateMutation.mutateAsync({ id, data })}
         excluir={deleteMutation.mutateAsync}
         salvando={createMutation.isPending || updateMutation.isPending}
         excluindo={deleteMutation.isPending}
         avisoExclusao="Ela será removida de todas as Ordens de Missão que a usam."
      />
   );
}
