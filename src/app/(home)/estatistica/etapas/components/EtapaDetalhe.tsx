import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import {
   FaClock,
   FaGasPump,
   FaOilCan,
   FaPlaneArrival,
   FaPlaneDeparture,
   FaUsers,
   FaWeightHanging,
} from "react-icons/fa";
import { GiParachute } from "react-icons/gi";
import { HiAnnotation, HiCalendar, HiOutlineCube } from "react-icons/hi";
import {
   MdAirplanemodeActive,
   MdFlightLand,
   MdHeight,
   MdInventory2,
   MdOutlineScale,
} from "react-icons/md";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
   formatDateFull,
   formatTime,
   minutesToTime,
} from "@/../utils/dateHandler";
import type { EtapaItem } from "services/routes/estatistica/etapas";
import { corEsfAer, pendencias, REGIMES } from "./etapaVisual";
import { TripulacaoPorFuncao } from "./TripulacaoPorFuncao";

const TONS = {
   emerald: "border-emerald-200 bg-emerald-50 text-emerald-700",
   amber: "border-amber-200 bg-amber-50 text-amber-700",
   red: "border-red-200 bg-red-50 text-red-700",
   purple: "border-purple-200 bg-purple-50 text-purple-700",
   cyan: "border-cyan-200 bg-cyan-50 text-cyan-700",
   slate: "border-slate-200 bg-slate-50 text-slate-700",
   blue: "border-blue-200 bg-blue-50 text-blue-700",
   indigo: "border-indigo-200 bg-indigo-50 text-indigo-700",
};
type Tom = keyof typeof TONS;

const numero = (v: number | null, unidade = "") =>
   v == null ? "–" : `${v.toLocaleString("pt-BR")} ${unidade}`.trim();

const Secao = ({
   titulo,
   Icone,
   children,
}: {
   titulo: string;
   Icone: IconType;
   children: ReactNode;
}) => (
   <section>
      <h3 className="mb-2 flex items-center gap-2 text-[13px] font-bold text-slate-900">
         <span aria-hidden className="bg-primary-600 h-4 w-1 rounded" />
         <Icone aria-hidden className="text-primary-600 size-4" />
         {titulo}
      </h3>
      {children}
   </section>
);

/** Missão específica: a cor e o ícone dizem o tipo. */
const Especifica = ({
   tom,
   Icone,
   nome,
   children,
}: {
   tom: Tom;
   Icone: IconType;
   nome: string;
   children: ReactNode;
}) => (
   <li
      className={cn(
         "flex items-center gap-2.5 rounded border px-2.5 py-1.5",
         TONS[tom]
      )}
   >
      <Icone aria-hidden className="size-4 shrink-0" />
      <span className="font-bold uppercase">{nome}</span>
      <span className="flex flex-wrap gap-x-2.5 font-semibold text-slate-900">
         {children}
      </span>
   </li>
);

const Ponta = ({
   local,
   hora,
   Icone,
   className,
}: {
   local: string;
   hora: string;
   Icone: IconType;
   className?: string;
}) => (
   <div className={className}>
      <strong className="block text-2xl leading-tight font-black tracking-wider uppercase">
         {local}
      </strong>
      <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
         <Icone aria-hidden className="text-primary-600 size-3.5" />
         {formatTime(hora)}Z
      </span>
   </div>
);

export function EtapaDetalhe({ etapa }: { etapa: EtapaItem }) {
   const traco = (
      <hr
         aria-hidden
         className="border-primary-300 flex-1 border-t border-dashed"
      />
   );
   const dados: [string, string, IconType, Tom][] = [
      ["PAX", numero(etapa.pax), FaUsers, "emerald"],
      ["Carga", numero(etapa.carga, "kg"), MdInventory2, "amber"],
      ["Combustível", numero(etapa.comb, "L"), FaGasPump, "red"],
      ["Lubrificante", numero(etapa.lub, "L"), FaOilCan, "purple"],
      ["Nível", etapa.nivel || "–", MdHeight, "cyan"],
      ["TOW", numero(etapa.tow, "kg"), MdOutlineScale, "slate"],
      ["Pousos", numero(etapa.pousos), MdFlightLand, "blue"],
      ["Tempo de voo", minutesToTime(etapa.tvoo), FaClock, "indigo"],
   ];

   return (
      <>
         <div>
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
               <Badge>
                  <HiCalendar aria-hidden className="size-4" />
                  {formatDateFull(etapa.data)}
               </Badge>
               <Badge>
                  <MdAirplanemodeActive aria-hidden className="size-4" />
                  FAB {etapa.anv}
               </Badge>
               {pendencias(etapa).map((falta) => (
                  <span
                     key={falta}
                     className="rounded border border-amber-500 bg-amber-50 px-1.5 py-px font-semibold text-amber-800"
                  >
                     <span className="sr-only">Falta </span>
                     {falta}
                  </span>
               ))}
            </div>
            <div className="text-primary-900 flex items-center gap-3">
               <Ponta
                  local={etapa.origem}
                  hora={etapa.dep}
                  Icone={FaPlaneDeparture}
               />
               {traco}
               <span className="border-primary-200 inline-flex items-center gap-1.5 rounded border bg-white px-2.5 py-1 text-[13px] font-bold shadow-sm">
                  <FaClock aria-hidden className="text-primary-600 size-3.5" />
                  {minutesToTime(etapa.tvoo)}
               </span>
               {traco}
               <Ponta
                  local={etapa.destino}
                  hora={etapa.arr}
                  Icone={FaPlaneArrival}
                  className="text-right"
               />
            </div>
         </div>

         {etapa.obs && (
            <p className="flex gap-2 rounded border border-slate-300 bg-slate-50 px-2.5 py-2">
               <HiAnnotation
                  aria-hidden
                  className="size-4 shrink-0 text-slate-500"
               />
               <span className="min-w-0 wrap-anywhere">{etapa.obs}</span>
            </p>
         )}

         {/* No computador, a tripulação fica ao lado, na vertical. */}
         <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-4 lg:space-y-0">
            <div className="space-y-4">
               <Secao titulo="Dados do voo" Icone={FaWeightHanging}>
                  <dl className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                     {dados.map(([rotulo, valor, Icone, tom]) => (
                        <div
                           key={rotulo}
                           className={cn("rounded border px-2 py-1", TONS[tom])}
                        >
                           <dt className="flex items-center gap-1.5 font-medium">
                              <Icone
                                 aria-hidden
                                 className="size-3.5 shrink-0"
                              />
                              {rotulo}
                           </dt>
                           <dd className="text-sm font-bold text-slate-900">
                              {valor}
                           </dd>
                        </div>
                     ))}
                  </dl>
               </Secao>

               <Secao titulo="Esforço aéreo" Icone={MdAirplanemodeActive}>
                  {etapa.oi_etapas.length === 0 && (
                     <p className="text-slate-600">Sem esforço lançado</p>
                  )}
                  <ul className="space-y-1.5">
                     {etapa.oi_etapas.map((oi, n) => {
                        const { nome, cor, Icone } = REGIMES[oi.reg];
                        return (
                           <li
                              key={n}
                              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded border border-slate-200 px-2.5 py-1.5"
                           >
                              <span
                                 className={cn(
                                    "inline-flex items-center gap-1.5 font-bold",
                                    cor
                                 )}
                              >
                                 <Icone aria-hidden className="size-4" />
                                 {nome}
                              </span>
                              <span className="font-bold text-slate-900">
                                 {minutesToTime(oi.tvoo)}
                              </span>
                              <span className="font-bold text-slate-900 uppercase">
                                 {oi.tipo_missao_cod}
                              </span>
                              <span
                                 className={cn(
                                    "font-semibold",
                                    corEsfAer(oi.esf_aer)
                                 )}
                              >
                                 {oi.esf_aer}
                              </span>
                           </li>
                        );
                     })}
                  </ul>
               </Secao>

               {etapa.pqd.length + etapa.revo.length + etapa.heavy_cds.length >
                  0 && (
                  <Secao titulo="Missões específicas" Icone={HiOutlineCube}>
                     <ul className="space-y-1.5">
                        {etapa.pqd.map((p, n) => (
                           <Especifica
                              key={`pqd-${n}`}
                              tom="emerald"
                              Icone={GiParachute}
                              nome="PQD"
                           >
                              <span>{p.tipo}</span>
                              <span>{p.qtd || "Branco"}</span>
                           </Especifica>
                        ))}
                        {etapa.revo.map((r, n) => (
                           <Especifica
                              key={`revo-${n}`}
                              tom="amber"
                              Icone={FaGasPump}
                              nome="REVO"
                           >
                              <span>{numero(r.comb_transf)} L</span>
                           </Especifica>
                        ))}
                        {etapa.heavy_cds.map((h, n) => (
                           <Especifica
                              key={`hvy-${n}`}
                              tom="red"
                              Icone={HiOutlineCube}
                              nome={h.tipo}
                           >
                              {/* Em branco não houve largada nem impacto. */}
                              <span>
                                 {h.peso
                                    ? `${numero(h.peso)} kg · ${numero(h.dist)} m · ${h.radial}°`
                                    : "Branco"}
                              </span>
                           </Especifica>
                        ))}
                     </ul>
                  </Secao>
               )}
            </div>
            <Secao
               titulo={`Tripulação (${etapa.tripulantes.length})`}
               Icone={FaUsers}
            >
               <TripulacaoPorFuncao tripulantes={etapa.tripulantes} />
            </Secao>
         </div>
      </>
   );
}
