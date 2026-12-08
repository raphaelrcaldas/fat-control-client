import { Button } from "flowbite-react";
import { HiX } from "react-icons/hi";
import { MdBadge } from "react-icons/md";

/**
 * Estado vazio da listagem, compartilhado pela tabela e pelos cards: diz por
 * que a lista está vazia, e não só que está. Com filtro ativo, oferece o
 * Limpar ali mesmo — no celular o da barra pode estar fora da tela.
 */
export default function EmptyState({
   hasActiveFilters,
   onClearFilters,
}: {
   hasActiveFilters: boolean;
   onClearFilters: () => void;
}) {
   return (
      <div className="flex h-64 flex-col items-center justify-center px-4 text-center">
         <MdBadge aria-hidden className="mb-4 h-12 w-12 text-gray-400" />
         <p className="font-medium text-gray-600">
            {hasActiveFilters
               ? "Nenhum piloto neste recorte"
               : "Nenhum piloto encontrado"}
         </p>
         {hasActiveFilters && (
            <Button
               type="button"
               color="light"
               size="xs"
               className="mt-3"
               onClick={onClearFilters}
            >
               <HiX className="mr-1.5 h-4 w-4" />
               Limpar filtros
            </Button>
         )}
      </div>
   );
}
