import { useId, type CSSProperties } from "react";
import clsx from "clsx";
import { Barretas } from "./barretas";
import { codigoInsignia } from "./desenhos";
import { nomeDoPosto } from "./nomes";

interface PostoAvatarProps {
   /** Código de `posto_grad` (`cp`, `1s`...), em qualquer caixa. */
   posto: string | null | undefined;
   /** Tamanho e efeitos externos do avatar (vale para desenho e texto). */
   className: string;
   /** Cores e fonte do círculo de texto, quando não há insígnia. */
   fallbackClassName?: string;
   /** Sem a cor da marca e com a insígnia esmaecida (militar inativo). */
   neutro?: boolean;
   /** O posto já está em texto ao lado: fora do leitor de tela. */
   decorativo?: boolean;
}

const tom = (percentual: number) =>
   `color-mix(in srgb, var(--fab-cor) ${percentual}%, white)`;

/** Insígnia do posto no lugar do texto do avatar, tingida pela organização. */
export function PostoAvatar({
   posto,
   className,
   fallbackClassName = "bg-primary-600 text-sm text-white",
   neutro = false,
   decorativo = false,
}: PostoAvatarProps) {
   // `useId` traz pontuação que não é segura dentro de `url(#...)`
   const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
   const codigo = codigoInsignia(posto);
   const a11y = (nome: string) =>
      decorativo
         ? { "aria-hidden": true }
         : { role: "img", "aria-label": nome };

   if (!codigo) {
      return (
         <span
            {...a11y(posto || "Posto não informado")}
            title={posto || "Posto não informado"}
            className={clsx(
               "flex shrink-0 items-center justify-center rounded-full font-bold uppercase",
               fallbackClassName,
               className
            )}
         >
            {posto || "??"}
         </span>
      );
   }

   const nome = nomeDoPosto(codigo);

   return (
      <svg
         viewBox="0 0 100 100"
         {...a11y(nome)}
         className={clsx("shrink-0 rounded-full", className)}
         style={
            {
               "--fab-cor": neutro
                  ? "var(--color-slate-500)"
                  : "var(--primary-600)",
               "--fab-vazado": tom(25),
            } as CSSProperties
         }
      >
         <title>{nome}</title>
         <defs>
            <clipPath id={`${id}-recorte`}>
               <circle cx="50" cy="50" r="46" />
            </clipPath>
            <radialGradient id={`${id}-fundo`} cx="35%" cy="28%" r="75%">
               <stop offset="0%" style={{ stopColor: tom(10) }} />
               <stop offset="55%" style={{ stopColor: tom(22) }} />
               <stop offset="100%" style={{ stopColor: tom(38) }} />
            </radialGradient>
         </defs>
         <circle cx="50" cy="50" r="50" fill={`url(#${id}-fundo)`} />
         <circle
            cx="50"
            cy="50"
            r="46.5"
            fill="none"
            style={{ stroke: tom(65) }}
            strokeOpacity="0.55"
            strokeWidth="1.5"
         />
         <g clipPath={`url(#${id}-recorte)`} opacity={neutro ? 0.55 : 1}>
            <Barretas codigo={codigo} id={id} />
         </g>
      </svg>
   );
}
