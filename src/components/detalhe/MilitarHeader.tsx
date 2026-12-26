import { HiPencil } from "react-icons/hi";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Situacao } from "@/components/lista/MilitarRow";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { ActionMenu, type MenuAction } from "@/components/ui/action-menu";
import { Skeleton } from "@/components/ui/Skeleton";

/** Cabeçalho da página de um militar: identidade, situação, Editar e o menu
 *  "⋯". Sem `militar`, a identidade fica em esqueleto. */
export function MilitarHeader({
   backHref,
   backLabel,
   militar,
   ativo = false,
   onEdit,
   actions,
}: {
   backHref: string;
   backLabel: string;
   militar?: {
      p_g: string;
      nome_guerra: string;
      nome_completo: string | null;
   };
   ativo?: boolean;
   /** Ausente para quem não pode editar: o botão não aparece. */
   onEdit?: () => void;
   actions: MenuAction[];
}) {
   return (
      <DetailHeader
         embedded
         backHref={backHref}
         backLabel={backLabel}
         title={
            militar &&
            `${militar.p_g} ${militar.nome_guerra}`.trim().toUpperCase()
         }
         subtitle={
            militar ? (
               <>
                  {/* No celular a situação vem aqui: na linha das ações, tomaria
                      o espaço do nome. */}
                  <span className="sm:hidden">
                     <Situacao ativo={ativo} />
                     {militar.nome_completo && " · "}
                  </span>
                  <span
                     title={militar.nome_completo ?? undefined}
                     className="capitalize"
                  >
                     {militar.nome_completo}
                  </span>
               </>
            ) : null
         }
         media={
            militar ? (
               <PostoInsignia posto={militar.p_g} decorativo className="w-11" />
            ) : (
               <Skeleton className="h-7 w-11" />
            )
         }
      >
         {militar ? (
            <>
               <span className="hidden h-8 items-center rounded bg-slate-100 px-2.5 text-xs font-medium sm:inline-flex">
                  <Situacao ativo={ativo} />
               </span>
               {onEdit && (
                  <HeaderAction
                     size="xs"
                     icon={HiPencil}
                     label="Editar"
                     onClick={onEdit}
                  />
               )}
               <ActionMenu actions={actions} />
            </>
         ) : (
            <Skeleton className="h-8 w-20" />
         )}
      </DetailHeader>
   );
}
