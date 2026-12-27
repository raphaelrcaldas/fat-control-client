import { HiExclamation } from "react-icons/hi";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AllBucketsStats } from "services/routes/storage";
import { formatSize } from "utils/formatSize";
import { formatPercent } from "../utils/buckets";

/** Tons escuros: 500/600 reprovam AA como texto e a barra pede 3:1. */
const FAROL = {
   critico: ["bg-red-600", "text-red-700", "bg-red-100 text-red-800"],
   atencao: ["bg-amber-700", "text-amber-700", "bg-amber-100 text-amber-800"],
   ok: ["bg-green-700", "text-green-700", "bg-green-100 text-green-800"],
   semLeitura: [
      "bg-slate-300",
      "text-slate-600",
      "bg-slate-100 text-slate-700",
   ],
};

function farolDe(percent: number) {
   if (percent >= 90)
      return {
         cores: FAROL.critico,
         rotulo: percent > 100 ? "Excedido" : "Crítico",
      };
   if (percent >= 70) return { cores: FAROL.atencao, rotulo: "Atenção" };
   return { cores: FAROL.ok, rotulo: "OK" };
}

/** Faixa única: quanto está em uso, de quanto, e o farol da cota. */
export function ResumoUso({
   stats: { total_size, total_objects, quota_mb, buckets },
}: {
   stats: AllBucketsStats;
}) {
   const ilegiveis = buckets.filter((b) => !b.readable).length;
   // Sem nenhuma leitura, todo número derivaria de zero: nada de farol verde.
   const semLeitura = buckets.length > 0 && ilegiveis === buckets.length;
   // Leitura parcial: o apurado é um piso.
   const piso = !semLeitura && ilegiveis > 0 ? "≥ " : "";
   const cota = quota_mb > 0 ? quota_mb * 1024 * 1024 : 0;
   const percent = cota ? (total_size / cota) * 100 : 0;
   const barra = Math.min(percent, 100);
   const excedido = !semLeitura && cota > 0 && total_size > cota;
   const { cores, rotulo } = semLeitura
      ? { cores: FAROL.semLeitura, rotulo: "Sem leitura" }
      : farolDe(percent);
   const [fundo, cor, etiqueta] = cores;
   const porcentagem = semLeitura ? "—" : `${piso}${formatPercent(percent)}`;

   return (
      <section
         aria-label="Uso do armazenamento"
         className="space-y-2.5 rounded border border-slate-200 bg-white px-4 py-3.5 text-xs shadow-sm"
      >
         <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-slate-500">
            <strong className="text-xl font-bold text-slate-900 tabular-nums">
               {semLeitura ? "—" : `${piso}${formatSize(total_size)}`}
            </strong>
            <span>
               {cota ? `de ${formatSize(cota)} em uso` : "em uso · sem cota"}
            </span>
            {(cota > 0 || semLeitura) && (
               <span className="ml-auto flex items-center gap-2">
                  <strong className={cn("text-sm font-bold tabular-nums", cor)}>
                     {porcentagem}
                  </strong>
                  <Badge className={etiqueta}>
                     {/* Crítico também pela forma, não só pela cor. */}
                     {cores === FAROL.critico && (
                        <HiExclamation aria-hidden className="size-3.5" />
                     )}
                     {rotulo}
                  </Badge>
               </span>
            )}
         </div>

         {(cota > 0 || semLeitura) && (
            <div
               role="progressbar"
               aria-label="Uso da cota de armazenamento"
               aria-valuenow={semLeitura ? undefined : Number(barra.toFixed(1))}
               aria-valuemin={0}
               aria-valuemax={100}
               aria-valuetext={
                  semLeitura
                     ? "indeterminado"
                     : `${formatPercent(percent)} — ${rotulo}`
               }
               className="h-2 overflow-hidden rounded-full bg-slate-200"
            >
               <div
                  className={cn("h-full", fundo)}
                  style={{ width: semLeitura ? 0 : `${barra}%` }}
               />
            </div>
         )}

         {!semLeitura && (
            <p className="text-slate-600 tabular-nums">
               {excedido ? (
                  <span className="font-medium text-red-700">
                     {formatSize(total_size - cota)} acima da cota ·{" "}
                  </span>
               ) : (
                  cota > 0 && `${formatSize(cota - total_size)} livres · `
               )}
               {total_objects.toLocaleString("pt-BR")}{" "}
               {total_objects === 1 ? "arquivo" : "arquivos"}
            </p>
         )}

         {ilegiveis > 0 && (
            <p role="status" className="flex items-start gap-2 text-amber-800">
               <HiExclamation aria-hidden className="size-4 shrink-0" />
               {semLeitura
                  ? "Nenhum bucket pôde ser lido: o uso não pôde ser apurado."
                  : ilegiveis === 1
                    ? "1 bucket não pôde ser lido e conta como 0 aqui — o uso real é maior."
                    : `${ilegiveis} buckets não puderam ser lidos e contam como 0 aqui — o uso real é maior.`}
            </p>
         )}
      </section>
   );
}
