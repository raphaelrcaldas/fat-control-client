import { useId } from "react";
import clsx from "clsx";
import { CustoMilitarLinha } from "./CustoMilitarLinha";
import type { GrupoSituacaoCusto } from "./custosMissao";

interface CustoGrupoSituacaoProps {
   grupo: GrupoSituacaoCusto;
   /** Nível do título: `h3` na prévia (sob o `h2`), `h4` no painel. */
   nivelTitulo: "h3" | "h4";
   onSelecionar: (userId: number) => void;
   /**
    * Onde o cabeçalho gruda: o negativo do `padding-top` do contêiner
    * rolável. O `sticky` para na borda do padding, e sem o recuo as linhas
    * rolariam visíveis na faixa acima do cabeçalho.
    */
   grudaEm: "-top-1.5" | "-top-3";
   className?: string;
}

/**
 * Bloco de uma situação no custo da missão, compartilhado pela prévia e pela
 * lista "Todos" do painel: cabeçalho (`grupo.cabecalho`, com a cor da
 * situação), a ressalva visível e os militares do grupo.
 *
 * O cabeçalho gruda no topo do contêiner rolável enquanto o grupo passa
 * (`sticky`), para quem rola uma lista longa saber de que situação é a linha.
 * O marcador da situação é redondo; o quadrado fica para a cidade.
 */
export function CustoGrupoSituacao({
   grupo,
   nivelTitulo: Titulo,
   onSelecionar,
   grudaEm,
   className,
}: CustoGrupoSituacaoProps) {
   const tituloId = useId();
   return (
      <section aria-labelledby={tituloId} className={className}>
         <Titulo
            id={tituloId}
            className={clsx(
               "sticky z-10 flex items-center gap-2 bg-white px-2 pt-1 text-xs font-semibold",
               grudaEm
            )}
         >
            <span
               aria-hidden
               className={clsx(
                  "h-2.5 w-2.5 shrink-0 rounded-full",
                  grupo.cores.badgeColor
               )}
            />
            <span
               title={grupo.cabecalho}
               className={clsx(
                  "min-w-0 truncate whitespace-nowrap tabular-nums",
                  grupo.cores.textColor
               )}
            >
               {grupo.cabecalho}
            </span>
         </Titulo>
         {grupo.ressalva && (
            // Sempre visível (nunca só `title`): é prosa e pode quebrar.
            <p className="px-2 text-xs text-slate-500">{grupo.ressalva}</p>
         )}
         <ul className="mt-0.5">
            {grupo.militares.map((militar) => (
               <li key={militar.userId}>
                  <CustoMilitarLinha
                     militar={militar}
                     onSelect={onSelecionar}
                  />
               </li>
            ))}
         </ul>
      </section>
   );
}
