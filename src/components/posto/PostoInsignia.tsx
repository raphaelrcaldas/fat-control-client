import { useId, type CSSProperties } from "react";
import clsx from "clsx";
import { Barretas } from "./barretas";
import { codigoInsignia, EXTENSAO_VERTICAL } from "./desenhos";
import { nomeDoPosto } from "./nomes";

/**
 * Insígnia sem o círculo do avatar e sem cor de organização, para aplicar
 * sobre qualquer superfície. Dimensione pela largura: a escala é a mesma em
 * todos os postos e a altura acompanha o desenho. Posto sem insígnia não
 * renderiza nada.
 */
export function PostoInsignia({
   posto,
   className,
   superficie = "white",
   decorativo = false,
}: {
   posto: string | null | undefined;
   className: string;
   /** Cor do fundo onde ela pousa: preenche o vazado em volta da estrela. */
   superficie?: string;
   /** O posto já está em texto ao lado: fora do leitor de tela. */
   decorativo?: boolean;
}) {
   const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
   const codigo = codigoInsignia(posto);
   if (!codigo) return null;

   const nome = nomeDoPosto(codigo);
   const [topo, base] = EXTENSAO_VERTICAL[codigo];

   return (
      <svg
         viewBox={`14 ${topo - 2} 72 ${base - topo + 6}`}
         {...(decorativo
            ? { "aria-hidden": true }
            : { role: "img", "aria-label": nome })}
         className={clsx("h-auto shrink-0", className)}
         style={{ "--fab-vazado": superficie } as CSSProperties}
      >
         <title>{nome}</title>
         <Barretas codigo={codigo} id={id} />
      </svg>
   );
}
