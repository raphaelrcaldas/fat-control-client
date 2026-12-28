import {
   TbArrowsExchange,
   TbClockHour4,
   TbDroplet,
   TbGasStation,
   TbPackage,
   TbPackageExport,
   TbParachute,
   TbRoute,
   TbUsers,
} from "react-icons/tb";
import { minutesToTime } from "@/../utils/dateHandler";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import type { Metricas } from "services/routes/estatistica/indicadores";
import { num } from "../utils";

/** O primeiro é o destaque do quadro. */
const INDICADORES = [
   {
      icon: TbClockHour4,
      label: "Horas voadas",
      valor: (t: Metricas) => minutesToTime(t.tvoo),
   },
   { icon: TbRoute, label: "Etapas", valor: (t: Metricas) => num(t.etapas) },
   {
      icon: TbPackage,
      label: "Carga transportada",
      unidade: "t",
      valor: (t: Metricas) => num(t.carga / 1000, 1),
   },
   { icon: TbUsers, label: "Passageiros", valor: (t: Metricas) => num(t.pax) },
   {
      icon: TbParachute,
      label: "PQD lançados",
      valor: (t: Metricas) => num(t.pqd),
   },
   {
      icon: TbGasStation,
      label: "Combustível",
      unidade: "L",
      valor: (t: Metricas) => num(t.comb),
   },
   {
      icon: TbDroplet,
      label: "Lubrificante",
      unidade: "L",
      valor: (t: Metricas) => num(t.lub, 1),
   },
   {
      icon: TbArrowsExchange,
      label: "Comb. transferido",
      unidade: "L",
      valor: (t: Metricas) => num(t.comb_transf),
   },
   {
      icon: TbPackageExport,
      label: "Cargas lançadas",
      valor: (t: Metricas) => num(t.heavy_qtd + t.cds_qtd),
   },
];

/** Totais do ano. Sem `totais`, os números esperam a carga. */
export function Resumo({ totais }: { totais?: Metricas }) {
   return (
      <ul className="grid grid-cols-2 gap-x-4 gap-y-3 rounded border border-slate-200 bg-white p-3.5 shadow-sm md:grid-cols-4 md:gap-x-5 md:p-4 xl:grid-cols-[1.15fr_repeat(4,1fr)]">
         {INDICADORES.map(({ icon: Icon, label, unidade, valor }, i) => (
            <li
               key={label}
               className={cn(
                  "flex min-w-0 items-center gap-2 md:gap-2.5",
                  i === 0 &&
                     "col-span-full border-b border-slate-200 pb-3 xl:col-span-1 xl:row-span-2 xl:border-r xl:border-b-0 xl:pb-0"
               )}
            >
               <span
                  aria-hidden
                  className={cn(
                     "bg-primary-50 text-primary-600 ring-primary-100 grid shrink-0 place-items-center rounded-md ring-1 ring-inset max-[359px]:hidden",
                     i === 0 ? "size-11.5" : "size-8.5"
                  )}
               >
                  <Icon className={i === 0 ? "size-6" : "size-4.5"} />
               </span>
               <span className="min-w-0 text-xs text-slate-600">
                  <span className="block">{label}</span>
                  <span
                     className={cn(
                        "block font-bold tracking-tight whitespace-nowrap text-slate-900 tabular-nums",
                        i === 0 ? "text-[34px]/[40px]" : "text-lg/6"
                     )}
                  >
                     {totais ? (
                        <>
                           {valor(totais)}{" "}
                           {unidade && (
                              <span className="text-xs font-medium tracking-normal text-slate-600">
                                 {unidade}
                              </span>
                           )}
                        </>
                     ) : (
                        <Skeleton
                           className={i === 0 ? "h-10 w-32" : "h-6 w-20"}
                        />
                     )}
                  </span>
               </span>
            </li>
         ))}
      </ul>
   );
}
