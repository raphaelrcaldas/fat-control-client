import { useId, type CSSProperties } from "react";
import clsx from "clsx";
import { getPostoByShort } from "@/constants/militar/postos";
import { INSIGNIAS, type CodigoInsignia } from "./postoInsignias";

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
   const codigo = posto?.toLowerCase() ?? "";
   const a11y = (nome: string) =>
      decorativo
         ? { "aria-hidden": true }
         : { role: "img", "aria-label": nome };

   if (!Object.hasOwn(INSIGNIAS, codigo)) {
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

   const desenho = INSIGNIAS[codigo as CodigoInsignia];
   const long = getPostoByShort(codigo)?.long ?? codigo;
   const nome = long.charAt(0).toUpperCase() + long.slice(1);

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
            <linearGradient
               id={`${id}-prata`}
               x1="0%"
               y1="0%"
               x2="100%"
               y2="100%"
            >
               <stop offset="0%" stopColor="#CBD5E1" />
               <stop offset="28%" stopColor="#64748B" />
               <stop offset="55%" stopColor="#475569" />
               <stop offset="80%" stopColor="#334155" />
               <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <filter
               id={`${id}-sombra`}
               x="-15%"
               y="-15%"
               width="130%"
               height="130%"
            >
               <feDropShadow
                  dx="0"
                  dy="1.4"
                  stdDeviation="1.3"
                  floodColor="#0f172a"
                  floodOpacity="0.48"
               />
            </filter>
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
         <g
            clipPath={`url(#${id}-recorte)`}
            filter={`url(#${id}-sombra)`}
            stroke="#1E293B"
            strokeOpacity="0.35"
            strokeWidth="0.6"
            strokeLinejoin="round"
            opacity={neutro ? 0.55 : 1}
         >
            {desenho(`url(#${id}-prata)`)}
         </g>
      </svg>
   );
}
