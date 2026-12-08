export const NIVEIS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

// Cor fixa por posição do pip (0 = A1 à esquerda → 5 = C2 à direita). É uma
// escala de proficiência, não de validade — por isso não vem de
// `statusColors`, e mora só aqui.
const PIP_POSITION_COLORS = [
   "#EF9F27",
   "#F5C542",
   "#5DCAA5",
   "#1D9E75",
   "#0E7C5E",
   "#0A5640",
];

/**
 * Régua A1 → C2 acesa até o nível escolhido. Decorativa (`aria-hidden`): o
 * nível já é anunciado pelo Select.
 */
export default function NivelRegua({ nivel }: { nivel: string }) {
   const idx = NIVEIS.indexOf(nivel as (typeof NIVEIS)[number]);
   return (
      <div aria-hidden className="flex shrink-0 items-center gap-2">
         <div className="flex gap-1">
            {PIP_POSITION_COLORS.map((color, i) => (
               <span
                  key={i}
                  className="block rounded-[3px]"
                  style={{
                     width: 16,
                     height: 6,
                     backgroundColor: i <= idx ? color : "#e5e7eb",
                  }}
               />
            ))}
         </div>
         <span className="text-[11px] text-gray-500">A1 → C2</span>
      </div>
   );
}
