import type { ReactNode } from "react";
import Link from "next/link";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import type { PostoMissao } from "services/routes/cegep/missoes";

/** Em outra aba, para não perder a missão em edição. */
function Abrir({ href, children }: { href: string; children: ReactNode }) {
   return (
      <Link
         href={href}
         target="_blank"
         className="font-semibold whitespace-nowrap underline underline-offset-2"
      >
         {children}
         <span className="sr-only"> (abre em nova aba)</span>
      </Link>
   );
}

export const temAviso = (posto: PostoMissao) =>
   !!posto.aviso || posto.pendencias.length > 0;

/** O que a API diz do militar na missão, um assunto por parágrafo. */
export function AvisoPosto({ posto }: { posto: PostoMissao }) {
   const podeVerComiss = usePermBased().hasPerm("cegep.comiss", "view");
   return (
      <div className="space-y-1.5">
         {posto.aviso && (
            <p>
               {posto.aviso}{" "}
               {posto.atualizar_historico && (
                  <Abrir href={`/users/${posto.user_id}?tab=promocoes`}>
                     Abrir histórico de promoções
                  </Abrir>
               )}
            </p>
         )}
         {posto.pendencias.map(({ texto, missao_id, comiss_id }) => (
            <p key={missao_id ?? texto}>
               {texto}{" "}
               {missao_id && (
                  <Abrir href={`/cegep/missoes/${missao_id}`}>
                     Abrir missão
                  </Abrir>
               )}
               {comiss_id && podeVerComiss && (
                  <Abrir href={`/cegep/comiss/${comiss_id}`}>
                     Abrir comissionamento
                  </Abrir>
               )}
            </p>
         ))}
      </div>
   );
}
