import type { ComponentProps } from "react";
import { SelectAllHead } from "@/components/lista/MilitarRow";
import { TableHead, TableHeader, TableRow } from "@/components/ui/table";

/**
 * Cabeçalho da tabela de tripulantes.
 *
 * Fica num arquivo só porque a lista e o skeleton precisam das MESMAS dez
 * colunas e das mesmas larguras — duplicado, o par diverge no primeiro ajuste
 * e o skeleton passa a mentir sobre o layout que vem.
 */
export function TripTableHead({
   selection,
}: ComponentProps<typeof SelectAllHead>) {
   return (
      <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
         <TableRow>
            <SelectAllHead selection={selection} />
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
