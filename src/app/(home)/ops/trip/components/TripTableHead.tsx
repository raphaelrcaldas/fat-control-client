import { Checkbox } from "@/components/ui/checkbox";
import { TableHead, TableHeader, TableRow } from "@/components/ui/table";

type TripTableHeadProps = {
   /**
    * Selecao da pagina para o carrinho de exportacao. Ausente no skeleton,
    * que desenha so o espaco do checkbox.
    */
   selection?: {
      selected: number;
      total: number;
      onToggleAll: () => void;
   };
};

/**
 * Cabeçalho da tabela de tripulantes.
 *
 * Fica num arquivo só porque a lista e o skeleton precisam das MESMAS dez
 * colunas e das mesmas larguras — duplicado, o par diverge no primeiro ajuste
 * e o skeleton passa a mentir sobre o layout que vem.
 */
export function TripTableHead({ selection }: TripTableHeadProps) {
   const all =
      selection !== undefined &&
      selection.total > 0 &&
      selection.selected === selection.total;

   return (
      <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
         <TableRow>
            {/* `w-10` e `pr-0`: o checkbox tem 20px, e o padding do tema
                afastaria demais o P/G. */}
            <TableHead className="w-10 pr-0">
               {selection ? (
                  <Checkbox
                     checked={all}
                     // Parte da página marcada.
                     indeterminate={selection.selected > 0 && !all}
                     onCheckedChange={selection.onToggleAll}
                     aria-label={
                        all
                           ? "Desmarcar todos desta página"
                           : "Selecionar todos desta página"
                     }
                  />
               ) : (
                  <div className="h-[20px] w-[20px] animate-pulse rounded bg-slate-200" />
               )}
            </TableHead>
            <TableHead className="w-20">P/G</TableHead>
            {/* Largura da própria tabela, e não da janela: com o menu lateral
                aberto a 1024 faltava espaço, e a seta de detalhes saía da tela. */}
            <TableHead className="hidden w-24 @[960px]:table-cell">
               Quadro
            </TableHead>
            <TableHead className="hidden w-28 @[960px]:table-cell">
               Especialidade
            </TableHead>
            <TableHead className="w-44">Nome de guerra</TableHead>
            <TableHead>Nome completo</TableHead>
            <TableHead className="w-24 text-center">Trigrama</TableHead>
            <TableHead className="w-28 text-center">Funções</TableHead>
            <TableHead className="hidden w-24 text-center lg:table-cell">
               Status
            </TableHead>
            <TableHead className="w-16">
               <span className="sr-only">Ações</span>
            </TableHead>
         </TableRow>
      </TableHeader>
   );
}
