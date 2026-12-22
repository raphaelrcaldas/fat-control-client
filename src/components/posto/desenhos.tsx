import type { ReactNode } from "react";

// Geometria transcrita da especificação de insígnias da FAB (viewBox 100x100).
// `prata` é o gradiente da instância; o vazado, a cor de quem a usa.
// Cópia idêntica no `client` e no `fatbird`: mude nos dois.

const VAZADO = { fill: "var(--fab-vazado)" };

export const INSIGNIAS = {
   tb: (prata: string) => (
      <>
         <polygon
            points="50.00,16.00 52.35,22.76 59.51,22.91 53.80,27.24 55.88,34.09 50.00,30.00 44.12,34.09 46.20,27.24 40.49,22.91 47.65,22.76"
            fill={prata}
         />
         <polygon
            points="26.00,40.00 28.35,46.76 35.51,46.91 29.80,51.24 31.88,58.09 26.00,54.00 20.12,58.09 22.20,51.24 16.49,46.91 23.65,46.76"
            fill={prata}
         />
         <polygon
            points="74.00,40.00 76.35,46.76 83.51,46.91 77.80,51.24 79.88,58.09 74.00,54.00 68.12,58.09 70.20,51.24 64.49,46.91 71.65,46.76"
            fill={prata}
         />
         <polygon
            points="50.00,64.00 52.35,70.76 59.51,70.91 53.80,75.24 55.88,82.09 50.00,78.00 44.12,82.09 46.20,75.24 40.49,70.91 47.65,70.76"
            fill={prata}
         />
      </>
   ),
   mb: (prata: string) => (
      <>
         <polygon
            points="50.00,19.00 52.59,26.44 60.46,26.60 54.18,31.36 56.47,38.90 50.00,34.40 43.53,38.90 45.82,31.36 39.54,26.60 47.41,26.44"
            fill={prata}
         />
         <polygon
            points="32.00,51.00 34.59,58.44 42.46,58.60 36.18,63.36 38.47,70.90 32.00,66.40 25.53,70.90 27.82,63.36 21.54,58.60 29.41,58.44"
            fill={prata}
         />
         <polygon
            points="68.00,51.00 70.59,58.44 78.46,58.60 72.18,63.36 74.47,70.90 68.00,66.40 61.53,70.90 63.82,63.36 57.54,58.60 65.41,58.44"
            fill={prata}
         />
      </>
   ),
   br: (prata: string) => (
      <>
         <polygon
            points="33.00,38.00 35.82,46.12 44.41,46.29 37.57,51.48 40.05,59.71 33.00,54.80 25.95,59.71 28.43,51.48 21.59,46.29 30.18,46.12"
            fill={prata}
         />
         <polygon
            points="67.00,38.00 69.82,46.12 78.41,46.29 71.57,51.48 74.05,59.71 67.00,54.80 59.95,59.71 62.43,51.48 55.59,46.29 64.18,46.12"
            fill={prata}
         />
      </>
   ),
   cl: (prata: string) => (
      <>
         <rect x="22.0" y="24.80" width="56" height="3.8" rx="1" fill={prata} />
         <rect x="22.0" y="31.10" width="56" height="3.8" rx="1" fill={prata} />
         <rect x="22.0" y="37.40" width="56" height="3.8" rx="1" fill={prata} />
         <circle cx="50" cy="33" r="9.8" fill={prata} />
         <circle cx="50" cy="33" r="7.5" style={VAZADO} />
         <polygon
            points="50.00,26.80 51.53,30.90 55.90,31.08 52.48,33.80 53.64,38.02 50.00,35.60 46.36,38.02 47.52,33.80 44.10,31.08 48.47,30.90"
            fill={prata}
         />
         <rect x="22.0" y="58.80" width="56" height="3.8" rx="1" fill={prata} />
         <rect x="22.0" y="65.10" width="56" height="3.8" rx="1" fill={prata} />
         <rect x="22.0" y="71.40" width="56" height="3.8" rx="1" fill={prata} />
         <circle cx="50" cy="67" r="9.8" fill={prata} />
         <circle cx="50" cy="67" r="7.5" style={VAZADO} />
         <polygon
            points="50.00,60.80 51.53,64.90 55.90,65.08 52.48,67.80 53.64,72.02 50.00,69.60 46.36,72.02 47.52,67.80 44.10,65.08 48.47,64.90"
            fill={prata}
         />
      </>
   ),
   tc: (prata: string) => (
      <>
         <rect x="22.0" y="24.80" width="56" height="3.8" rx="1" fill={prata} />
         <rect x="22.0" y="31.10" width="56" height="3.8" rx="1" fill={prata} />
         <rect x="22.0" y="37.40" width="56" height="3.8" rx="1" fill={prata} />
         <circle cx="50" cy="33" r="9.8" fill={prata} />
         <circle cx="50" cy="33" r="7.5" style={VAZADO} />
         <polygon
            points="50.00,26.80 51.53,30.90 55.90,31.08 52.48,33.80 53.64,38.02 50.00,35.60 46.36,38.02 47.52,33.80 44.10,31.08 48.47,30.90"
            fill={prata}
         />
         <rect x="22.0" y="61.40" width="56" height="4.2" rx="1" fill={prata} />
         <rect x="22.0" y="68.40" width="56" height="4.2" rx="1" fill={prata} />
         <circle cx="50" cy="67" r="9.8" fill={prata} />
         <circle cx="50" cy="67" r="7.5" style={VAZADO} />
         <polygon
            points="50.00,60.80 51.53,64.90 55.90,65.08 52.48,67.80 53.64,72.02 50.00,69.60 46.36,72.02 47.52,67.80 44.10,65.08 48.47,64.90"
            fill={prata}
         />
      </>
   ),
   mj: (prata: string) => (
      <>
         <rect x="22.0" y="27.40" width="56" height="4.2" rx="1" fill={prata} />
         <rect x="22.0" y="34.40" width="56" height="4.2" rx="1" fill={prata} />
         <circle cx="50" cy="33" r="9.8" fill={prata} />
         <circle cx="50" cy="33" r="7.5" style={VAZADO} />
         <polygon
            points="50.00,26.80 51.53,30.90 55.90,31.08 52.48,33.80 53.64,38.02 50.00,35.60 46.36,38.02 47.52,33.80 44.10,31.08 48.47,30.90"
            fill={prata}
         />
         <rect x="22.0" y="61.40" width="56" height="4.2" rx="1" fill={prata} />
         <rect x="22.0" y="68.40" width="56" height="4.2" rx="1" fill={prata} />
         <circle cx="50" cy="67" r="9.8" fill={prata} />
         <circle cx="50" cy="67" r="7.5" style={VAZADO} />
         <polygon
            points="50.00,60.80 51.53,64.90 55.90,65.08 52.48,67.80 53.64,72.02 50.00,69.60 46.36,72.02 47.52,67.80 44.10,65.08 48.47,64.90"
            fill={prata}
         />
      </>
   ),
   cp: (prata: string) => (
      <>
         <rect x="20.0" y="40.05" width="60" height="4.5" rx="1" fill={prata} />
         <rect x="20.0" y="47.75" width="60" height="4.5" rx="1" fill={prata} />
         <rect x="20.0" y="55.45" width="60" height="4.5" rx="1" fill={prata} />
         <circle cx="50" cy="50" r="11.8" fill={prata} />
         <circle cx="50" cy="50" r="9.5" style={VAZADO} />
         <polygon
            points="50.00,41.80 52.02,47.22 57.80,47.47 53.27,51.06 54.82,56.63 50.00,53.44 45.18,56.63 46.73,51.06 42.20,47.47 47.98,47.22"
            fill={prata}
         />
      </>
   ),
   "1t": (prata: string) => (
      <>
         <rect x="20.0" y="43.20" width="60" height="5" rx="1" fill={prata} />
         <rect x="20.0" y="51.80" width="60" height="5" rx="1" fill={prata} />
         <circle cx="50" cy="50" r="11.8" fill={prata} />
         <circle cx="50" cy="50" r="9.5" style={VAZADO} />
         <polygon
            points="50.00,41.80 52.02,47.22 57.80,47.47 53.27,51.06 54.82,56.63 50.00,53.44 45.18,56.63 46.73,51.06 42.20,47.47 47.98,47.22"
            fill={prata}
         />
      </>
   ),
   "2t": (prata: string) => (
      <>
         <rect x="20.0" y="47.10" width="60" height="5.8" rx="1" fill={prata} />
         <circle cx="50" cy="50" r="12.2" fill={prata} />
         <circle cx="50" cy="50" r="9.9" style={VAZADO} />
         <polygon
            points="50.00,41.40 52.12,47.08 58.18,47.34 53.43,51.11 55.06,56.96 50.00,53.61 44.94,56.96 46.57,51.11 41.82,47.34 47.88,47.08"
            fill={prata}
         />
      </>
   ),
   as: (prata: string) => (
      <>
         <circle cx="50" cy="50" r="18" fill={prata} />
         <circle cx="50" cy="50" r="15.7" style={VAZADO} />
         <polygon
            points="50.00,35.60 53.55,45.11 63.69,45.55 55.75,51.87 58.46,61.65 50.00,56.05 41.54,61.65 44.25,51.87 36.31,45.55 46.45,45.11"
            fill={prata}
         />
      </>
   ),
   so: (prata: string) => (
      <>
         <rect x="22" y="39" width="56" height="22" rx="2" fill={prata} />
         <polygon points="50,42 59.5,50 50,58 40.5,50" style={VAZADO} />
         <polygon points="50,46 54.5,50 50,54 45.5,50" fill={prata} />
      </>
   ),
   "1s": (prata: string) => (
      <>
         <polygon
            points="24,24.0 42.5,24.0 50,30.5 57.5,24.0 76,24.0 76,28.6 57.5,28.6 50,35.1 42.5,28.6 24,28.6"
            fill={prata}
         />
         <polygon
            points="24,34.0 42.5,34.0 50,40.5 57.5,34.0 76,34.0 76,38.6 57.5,38.6 50,45.1 42.5,38.6 24,38.6"
            fill={prata}
         />
         <polygon
            points="24,44.0 42.5,44.0 50,50.5 57.5,44.0 76,44.0 76,48.6 57.5,48.6 50,55.1 42.5,48.6 24,48.6"
            fill={prata}
         />
         <polygon
            points="24,54.0 42.5,54.0 50,60.5 57.5,54.0 76,54.0 76,58.6 57.5,58.6 50,65.1 42.5,58.6 24,58.6"
            fill={prata}
         />
         <polygon
            points="24,64.0 42.5,64.0 50,70.5 57.5,64.0 76,64.0 76,68.6 57.5,68.6 50,75.1 42.5,68.6 24,68.6"
            fill={prata}
         />
      </>
   ),
   "2s": (prata: string) => (
      <>
         <polygon
            points="24,29.0 42.5,29.0 50,35.5 57.5,29.0 76,29.0 76,34.2 57.5,34.2 50,40.7 42.5,34.2 24,34.2"
            fill={prata}
         />
         <polygon
            points="24,39.0 42.5,39.0 50,45.5 57.5,39.0 76,39.0 76,44.2 57.5,44.2 50,50.7 42.5,44.2 24,44.2"
            fill={prata}
         />
         <polygon
            points="24,49.0 42.5,49.0 50,55.5 57.5,49.0 76,49.0 76,54.2 57.5,54.2 50,60.7 42.5,54.2 24,54.2"
            fill={prata}
         />
         <polygon
            points="24,59.0 42.5,59.0 50,65.5 57.5,59.0 76,59.0 76,64.2 57.5,64.2 50,70.7 42.5,64.2 24,64.2"
            fill={prata}
         />
      </>
   ),
   "3s": (prata: string) => (
      <>
         <polygon
            points="24,34.0 42.5,34.0 50,40.5 57.5,34.0 76,34.0 76,39.5 57.5,39.5 50,46.0 42.5,39.5 24,39.5"
            fill={prata}
         />
         <polygon
            points="24,45.0 42.5,45.0 50,51.5 57.5,45.0 76,45.0 76,50.5 57.5,50.5 50,57.0 42.5,50.5 24,50.5"
            fill={prata}
         />
         <polygon
            points="24,56.0 42.5,56.0 50,62.5 57.5,56.0 76,56.0 76,61.5 57.5,61.5 50,68.0 42.5,61.5 24,61.5"
            fill={prata}
         />
      </>
   ),
   cb: (prata: string) => (
      <>
         <polygon
            points="24,39.0 42.5,39.0 50,45.5 57.5,39.0 76,39.0 76,45.8 57.5,45.8 50,52.3 42.5,45.8 24,45.8"
            fill={prata}
         />
         <polygon
            points="24,52.0 42.5,52.0 50,58.5 57.5,52.0 76,52.0 76,58.8 57.5,58.8 50,65.3 42.5,58.8 24,58.8"
            fill={prata}
         />
      </>
   ),
   s1: (prata: string) => (
      <>
         <polygon
            points="24,46.0 42.5,46.0 50,52.5 57.5,46.0 76,46.0 76,53.2 57.5,53.2 50,59.7 42.5,53.2 24,53.2"
            fill={prata}
         />
      </>
   ),
   s2: (prata: string) => (
      <>
         <g stroke={prata} strokeLinecap="round" strokeLinejoin="round">
            <line x1="25" y1="65" x2="75" y2="33" strokeWidth="4.2" />
            <line x1="75" y1="65" x2="25" y2="33" strokeWidth="4.2" />
            <path d="M23,67 L32,61" strokeWidth="6.5" />
            <path d="M77,67 L68,61" strokeWidth="6.5" />
            <circle
               cx="50"
               cy="49"
               r="8"
               style={VAZADO}
               stroke={prata}
               strokeWidth="2.8"
            />
            <circle cx="50" cy="49" r="2.8" fill={prata} stroke="none" />
         </g>
      </>
   ),
} satisfies Record<string, (prata: string) => ReactNode>;

export type CodigoInsignia = keyof typeof INSIGNIAS;

/** Topo e base de cada desenho no viewBox, para recortar a sobra. */
export const EXTENSAO_VERTICAL: Record<CodigoInsignia, [number, number]> = {
   tb: [16, 82],
   mb: [19, 71],
   br: [38, 60],
   cl: [23, 77],
   tc: [23, 77],
   mj: [23, 77],
   cp: [38, 62],
   "1t": [38, 62],
   "2t": [38, 62],
   as: [32, 68],
   so: [39, 61],
   "1s": [24, 75],
   "2s": [29, 71],
   "3s": [34, 68],
   cb: [39, 65],
   s1: [46, 60],
   s2: [31, 71],
};

/** Código da insígnia para o posto (qualquer caixa), ou null se não há desenho. */
export function codigoInsignia(
   posto: string | null | undefined
): CodigoInsignia | null {
   const codigo = posto?.toLowerCase() ?? "";
   return Object.hasOwn(INSIGNIAS, codigo) ? (codigo as CodigoInsignia) : null;
}
