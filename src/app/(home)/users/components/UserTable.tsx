import type { ComponentProps } from "react";
import {
   MilitarRow,
   SelectAllHead,
   Situacao,
} from "@/components/lista/MilitarRow";
import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { ExportCart } from "@/components/export/useExportCart";
import { formatSaram } from "@/constants/formats/saram";
import type { UserPublic } from "services/routes/users";

/** Colunas entre a caixa de seleção e a seta. `barra` é a largura do texto real
 *  no esqueleto: mais larga, alargaria a coluna e a tabela mudaria ao carregar. */
const COLUNAS = [
   { titulo: "P/G", barra: "w-5" },
   { titulo: "Quadro", barra: "w-9" },
   { titulo: "Especialidade", barra: "w-6" },
   { titulo: "Nome de Guerra", barra: "w-20" },
   // Única elástica: recebe a sobra da tabela e só trunca quando ela acaba.
   { titulo: "Nome Completo", barra: "w-40 max-w-full", celula: "w-full" },
   { titulo: "SARAM", barra: "w-14 mx-auto", celula: "text-center" },
   { titulo: "ID", barra: "w-10 mx-auto", celula: "text-center" },
   { titulo: "Unidade", barra: "w-12 mx-auto", celula: "text-center" },
   { titulo: "Status", barra: "w-10 mx-auto", celula: "text-center" },
];

/** Moldura e cabeçalho, iguais na lista e no esqueleto. */
function Moldura({
   selection,
   children,
}: ComponentProps<typeof SelectAllHead> & { children: React.ReactNode }) {
   return (
      <div className="hidden min-h-96 lg:block">
         <Table
            // Recuo menor até `2xl`: em 1024px, com o menu aberto, o padrão
            // empurrava a seta de detalhes para fora da tela.
            className="[--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(2.5)] 2xl:[--cell-px:--spacing(4)]"
            containerClassName="overflow-x-visible"
         >
            <TableHeader className="sticky -top-2 z-10 shadow-[0_1px_0_var(--border)]">
               <TableRow>
                  <SelectAllHead selection={selection} />
                  {COLUNAS.map(({ titulo, celula }) => (
                     <TableHead key={titulo} className={celula}>
                        {titulo}
                     </TableHead>
                  ))}
                  <TableHead>
                     <span className="sr-only">Ações</span>
                  </TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>{children}</TableBody>
         </Table>
      </div>
   );
}

export function UserTable({
   usuarios,
   cart,
   nomeDaUnidade,
   selection,
}: {
   usuarios: UserPublic[];
   cart: ExportCart<UserPublic>;
   nomeDaUnidade: (user: UserPublic) => string;
   selection: ComponentProps<typeof SelectAllHead>["selection"];
}) {
   return (
      <Moldura selection={selection}>
         {usuarios.map((user) => (
            <MilitarRow
               key={user.id}
               militar={user}
               href={`/users/${user.id}`}
               checked={cart.has(user.id)}
               onToggle={() => cart.toggle(user)}
            >
               <TableCell className="font-medium whitespace-nowrap text-slate-600 uppercase">
                  {user.posto.short}
               </TableCell>
               <TableCell className="text-slate-600 uppercase">
                  {user.quadro || "—"}
               </TableCell>
               <TableCell className="text-slate-600 uppercase">
                  {user.esp || "—"}
               </TableCell>
               <TableCell className="font-medium text-slate-800 capitalize">
                  <span
                     className="block max-w-36 truncate"
                     title={user.nome_guerra.toUpperCase()}
                  >
                     {user.nome_guerra}
                  </span>
               </TableCell>
               {/* `max-w-0`: sem ele o nome longo alargaria a tabela. */}
               <TableCell className="w-full max-w-0 text-slate-600 capitalize">
                  <span
                     className="block truncate"
                     title={user.nome_completo ?? undefined}
                  >
                     {user.nome_completo}
                  </span>
               </TableCell>
               <TableCell className="text-center font-mono whitespace-nowrap">
                  {formatSaram(user.saram)}
               </TableCell>
               <TableCell className="text-center font-mono">
                  {user.id_fab ?? "—"}
               </TableCell>
               <TableCell className="text-center">
                  <span
                     className="mx-auto block max-w-24 truncate"
                     title={nomeDaUnidade(user)}
                  >
                     {nomeDaUnidade(user)}
                  </span>
               </TableCell>
               <TableCell className="text-center">
                  <Situacao ativo={user.active} />
               </TableCell>
            </MilitarRow>
         ))}
      </Moldura>
   );
}

export function UserTableSkeleton({ rows }: { rows: number }) {
   return (
      <Moldura>
         {Array.from({ length: rows }, (_, i) => (
            <TableRow key={i}>
               <TableCell className="w-10 pr-0 pl-3 2xl:pl-5">
                  <Skeleton className="size-5" />
               </TableCell>
               {COLUNAS.map(({ titulo, barra, celula }) => (
                  <TableCell key={titulo} className={celula}>
                     <Skeleton className={`h-3 ${barra}`} />
                  </TableCell>
               ))}
               <TableCell>
                  <Skeleton className="ml-auto size-6.5" />
               </TableCell>
            </TableRow>
         ))}
      </Moldura>
   );
}
