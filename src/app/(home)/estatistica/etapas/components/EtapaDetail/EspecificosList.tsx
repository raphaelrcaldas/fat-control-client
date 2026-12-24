import { FaGasPump } from "react-icons/fa";
import { GiParachute } from "react-icons/gi";
import { HiOutlineCube } from "react-icons/hi";
import type {
   HeavyCdsEtapaItem,
   HeavyCdsTipo,
   PqdEtapaItem,
   RevoEtapaItem,
} from "services/routes/estatistica/etapas";

const PQD_LABEL: Record<string, string> = {
   VTC: "VTC",
   LV: "LV",
   PREC: "PREC",
   LIVRE: "LIVRE",
};

const HVY_LABEL: Record<HeavyCdsTipo, string> = {
   heavy: "HEAVY",
   cds: "CDS",
};

interface EspecificosListProps {
   pqd: PqdEtapaItem[];
   revo: RevoEtapaItem[];
   heavyCds: HeavyCdsEtapaItem[];
}

/** Pequena unidade de exibicao: label em cima, valor mono embaixo. */
function Field({ label, value }: { label: string; value: React.ReactNode }) {
   return (
      <div className="flex flex-col">
         <span className="text-[10px] font-semibold tracking-wide text-gray-400 uppercase">
            {label}
         </span>
         <span className="font-mono text-xs font-bold text-gray-900">
            {value}
         </span>
      </div>
   );
}

/**
 * Chip de lancamento em branco (quantidade zerada): a passagem foi voada
 * e o procedimento executado, mas nada foi largado.
 */
function BrancoBadge() {
   return (
      <span
         className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-slate-600 uppercase"
         title="Procedimento executado, nada largado"
      >
         Branco
      </span>
   );
}

export function EspecificosList({ pqd, revo, heavyCds }: EspecificosListProps) {
   if (pqd.length === 0 && revo.length === 0 && heavyCds.length === 0) {
      return null;
   }

   return (
      <div className="space-y-2">
         {pqd.map((p, i) => (
            <div
               key={`pqd-${i}`}
               className="flex flex-wrap items-center gap-3.5 rounded border border-green-200 bg-green-50/40 px-3 py-1.5 shadow-sm"
            >
               <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-100 text-green-600">
                  <GiParachute className="h-4 w-4" />
               </span>
               <span className="text-xs font-semibold text-green-800">PQD</span>
               <div className="h-6 w-px bg-green-200" />
               <Field label="Tipo" value={PQD_LABEL[p.tipo] ?? p.tipo} />
               <Field label="Qtd" value={p.qtd} />
               {p.qtd === 0 && <BrancoBadge />}
            </div>
         ))}

         {revo.map((r, i) => (
            <div
               key={`revo-${i}`}
               className="flex flex-wrap items-center gap-3.5 rounded border border-amber-200 bg-amber-50/40 px-3 py-1.5 shadow-sm"
            >
               <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <FaGasPump className="h-4 w-4" />
               </span>
               <span className="text-xs font-semibold text-amber-800">
                  REVO
               </span>
               <div className="h-6 w-px bg-amber-200" />
               <Field
                  label="Comb. transferido (L)"
                  value={r.comb_transf.toLocaleString("pt-BR")}
               />
            </div>
         ))}

         {heavyCds.map((h, i) => (
            <div
               key={`hvy-${i}`}
               className="flex flex-wrap items-center gap-3.5 rounded border border-red-200 bg-red-50/40 px-3 py-1.5 shadow-sm"
            >
               <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <HiOutlineCube className="h-4 w-4" />
               </span>
               <span className="text-xs font-semibold text-red-800">
                  {HVY_LABEL[h.tipo] ?? h.tipo}
               </span>
               <div className="h-6 w-px bg-red-200" />
               <Field
                  label="Peso (kg)"
                  value={h.peso.toLocaleString("pt-BR")}
               />
               {/* Em branco nao houve largada: nao existe ponto de impacto */}
               {h.peso === 0 ? (
                  <BrancoBadge />
               ) : (
                  <>
                     <Field
                        label="Distância (m)"
                        value={h.dist.toLocaleString("pt-BR")}
                     />
                     <Field label="Radial (°)" value={h.radial} />
                  </>
               )}
            </div>
         ))}
      </div>
   );
}
