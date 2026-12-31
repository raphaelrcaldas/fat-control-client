"use client";

import {
   useCreateUpdateEtiqueta,
   useDeleteEtiqueta,
} from "@/hooks/queries/useEtiquetasMissoes";
import {
   EtiquetaManager,
   type EtiquetaDoCatalogo,
} from "@/components/etiqueta/EtiquetaManager";

type GerenciarEtiquetasProps = {
   onClose: () => void;
   labels: EtiquetaDoCatalogo[];
   labelsLoading?: boolean;
   labelsError?: boolean;
   labelsFetching?: boolean;
   onRetry: () => void;
   /** Criar e editar são o mesmo POST, com a mesma permissão. */
   podeCriar: boolean;
   podeExcluir: boolean;
   onEditada: (etiqueta: EtiquetaDoCatalogo) => void;
   onExcluida: (id: number) => void;
};

/** A janela comum de etiquetas, ligada ao catálogo de missões do CEGEP. */
export function GerenciarEtiquetas({
   podeCriar,
   onEditada,
   onExcluida,
   ...props
}: GerenciarEtiquetasProps) {
   const salvar = useCreateUpdateEtiqueta();
   const remover = useDeleteEtiqueta();

   return (
      <EtiquetaManager
         {...props}
         podeCriar={podeCriar}
         podeEditar={podeCriar}
         criar={salvar.mutateAsync}
         atualizar={async (id, dados) => {
            await salvar.mutateAsync({ id, ...dados });
            onEditada({ id, ...dados });
         }}
         excluir={remover.mutateAsync}
         salvando={salvar.isPending}
         excluindo={remover.isPending}
         onLabelDeleted={onExcluida}
         avisoExclusao="Ela será removida de todas as missões que a usam."
      />
   );
}
