import Link from "next/link";
import type { PostoMissao } from "services/routes/cegep/missoes";

/** Aviso da API sobre o posto do militar na missão. O histórico abre em outra
 *  aba, para não perder a missão em edição. */
export function AvisoPosto({ posto }: { posto: PostoMissao }) {
   return (
      <>
         {posto.aviso}
         {posto.atualizar_historico && (
            <>
               {" "}
               <Link
                  href={`/users/${posto.user_id}?tab=promocoes`}
                  target="_blank"
                  className="font-semibold underline underline-offset-2"
               >
                  Abrir histórico de promoções
                  <span className="sr-only"> (abre em nova aba)</span>
               </Link>
            </>
         )}
      </>
   );
}
