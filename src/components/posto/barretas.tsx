import { INSIGNIAS, type CodigoInsignia } from "./desenhos";

/** Gradiente do metal. */
const PRATA = [
   {
      offset: "0%",
      cor: "#CBD5E1",
   },
   {
      offset: "28%",
      cor: "#64748B",
   },
   {
      offset: "55%",
      cor: "#475569",
   },
   {
      offset: "80%",
      cor: "#334155",
   },
   {
      offset: "100%",
      cor: "#1E293B",
   },
];

/** Só o metal da insígnia, para dentro de um `<svg>` com `--fab-vazado`. */
export function Barretas({
   codigo,
   id,
}: {
   codigo: CodigoInsignia;
   id: string;
}) {
   return (
      <>
         <defs>
            <linearGradient
               id={`${id}-prata`}
               x1="0%"
               y1="0%"
               x2="100%"
               y2="100%"
            >
               {PRATA.map(({ offset, cor }) => (
                  <stop key={offset} offset={offset} stopColor={cor} />
               ))}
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
         <g
            filter={`url(#${id}-sombra)`}
            stroke="#1E293B"
            strokeOpacity="0.35"
            strokeWidth="0.6"
            strokeLinejoin="round"
         >
            {INSIGNIAS[codigo](`url(#${id}-prata)`)}
         </g>
      </>
   );
}
