"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { HiChevronLeft, HiChevronRight, HiOutlinePencil } from "react-icons/hi";
import { Button, buttonVariants } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { useFuncoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import {
   formatDateFull,
   formatTime,
   minutesToTime,
} from "@/../utils/dateHandler";
import type { MissaoComEtapas } from "services/routes/estatistica/etapas";
import { corEsfAer, ordenarTripulantes, REGIMES } from "./etapaVisual";
import { nomeMissao } from "./itemLabel";

const numero = (v: number | string | null) =>
   v == null ? "–" : v.toLocaleString("pt-BR");

const Secao = ({
   titulo,
   children,
}: {
   titulo: string;
   children: ReactNode;
}) => (
   <section>
      <h3 className="mb-1.5 text-xs font-bold text-slate-900">{titulo}</h3>
      {children}
   </section>
);

const LINHA =
   "flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 py-1.5";

export function EtapaDialog({
   missao,
   etapaId,
   podeEditar,
   onTrocar,
   onClose,
}: {
   missao: MissaoComEtapas;
   etapaId: number;
   podeEditar: boolean;
   onTrocar: (id: number) => void;
   onClose: () => void;
}) {
   const { codigos, colors, label } = useFuncoes();
   const atualRef = useRef<HTMLButtonElement>(null);
   const { etapas } = missao;
   // Quem abre garante que a etapa está na missão.
   const i = etapas.findIndex((e) => e.id === etapaId);
   const etapa = etapas[i];
   const anterior = etapas[i - 1];
   const proxima = etapas[i + 1];

   useEffect(() => {
      atualRef.current?.scrollIntoView?.({ block: "nearest" });
   }, [etapa.id]);

   const teclar = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      const alvo = e.key === "ArrowUp" ? anterior : proxima;
      if (alvo) onTrocar(alvo.id);
   };

   const nav = (
      rotulo: string,
      alvo: typeof anterior,
      Icone: typeof HiChevronLeft
   ) => (
      <Button
         variant="outline"
         size="xs"
         className="w-8 px-0 data-disabled:opacity-40"
         disabled={!alvo}
         // Desabilitado mantém o foco: as setas seguem valendo.
         focusableWhenDisabled
         onClick={() => alvo && onTrocar(alvo.id)}
         aria-label={rotulo}
      >
         <Icone aria-hidden />
      </Button>
   );

   const faltas = [!etapa.sagem && "SAGEM", !etapa.parte1 && "Parte 1"].filter(
      Boolean
   );
   const especificos =
      etapa.pqd.length + etapa.revo.length + etapa.heavy_cds.length;

   return (
      <Dialog open onOpenChange={onClose}>
         <DialogContent
            size="3xl"
            className="h-[90dvh] md:h-[min(--spacing(170),90dvh)] md:max-w-240"
            onKeyDown={teclar}
         >
            <DialogHeader
               className="items-center px-3 py-2"
               actions={
                  <div className="flex shrink-0 items-center gap-1">
                     {nav("Etapa anterior", anterior, HiChevronLeft)}
                     {nav("Próxima etapa", proxima, HiChevronRight)}
                     {podeEditar && (
                        <Link
                           href={`/estatistica/etapas/missao/${missao.id}?etapa=${etapa.id}`}
                           prefetch={false}
                           title="Editar etapa"
                           className={buttonVariants({
                              variant: "outline",
                              size: "xs",
                              className: "max-sm:w-8 max-sm:px-0",
                           })}
                        >
                           <HiOutlinePencil aria-hidden />
                           <span className="max-sm:sr-only">Editar</span>
                        </Link>
                     )}
                  </div>
               }
            >
               <div className="flex min-h-8 flex-col justify-center sm:flex-row sm:items-center sm:justify-start sm:gap-3">
                  <DialogTitle className="truncate text-sm sm:text-base">
                     {nomeMissao(missao.id, missao.titulo)}
                  </DialogTitle>
                  <p className="text-xs whitespace-nowrap text-slate-600">
                     Etapa {i + 1} de {etapas.length}
                  </p>
               </div>
            </DialogHeader>
            <DialogBody className="flex overflow-hidden p-0">
               <ul className="hidden w-52 shrink-0 overflow-y-auto border-r border-slate-200 md:block">
                  {etapas.map((e) => (
                     <li key={e.id}>
                        <button
                           ref={e.id === etapa.id ? atualRef : null}
                           type="button"
                           aria-current={e.id === etapa.id || undefined}
                           onClick={() => onTrocar(e.id)}
                           className="focus-visible:outline-primary-600 aria-current:border-l-primary-600 aria-current:bg-primary-50 block w-full border-b border-l-3 border-b-slate-100 border-l-transparent px-3 py-1.5 text-left text-xs tabular-nums hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2"
                        >
                           <span className="block font-semibold text-slate-900">
                              {e.origem} → {e.destino}
                           </span>
                           <span className="block text-slate-600">
                              {formatDateFull(e.data).slice(0, 5)} ·{" "}
                              {formatTime(e.dep)}–{formatTime(e.arr)}Z ·{" "}
                              {minutesToTime(e.tvoo)}
                           </span>
                        </button>
                     </li>
                  ))}
               </ul>

               <div
                  tabIndex={0}
                  role="region"
                  aria-label="Detalhes da etapa"
                  className="focus-visible:outline-primary-600 min-w-0 flex-1 space-y-3.5 overflow-y-auto p-3.5 text-xs text-slate-700 tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2"
               >
                  <div>
                     <p className="mb-2 flex flex-wrap items-center gap-1.5 text-slate-600">
                        {formatDateFull(etapa.data)} · FAB {etapa.anv}
                        {faltas.length > 0 && <span>· Falta:</span>}
                        {faltas.map((f) => (
                           <span
                              key={String(f)}
                              className="rounded border border-amber-500 bg-amber-50 px-1.5 font-semibold text-amber-800"
                           >
                              {f}
                           </span>
                        ))}
                     </p>
                     <div className="flex items-center gap-3.5 text-slate-900">
                        <div>
                           <strong className="block text-[22px] leading-tight tracking-wide uppercase">
                              {etapa.origem}
                           </strong>
                           <span className="font-semibold">
                              {formatTime(etapa.dep)}Z
                           </span>
                        </div>
                        <hr className="flex-1 border-t border-dashed border-slate-400" />
                        <span className="font-semibold">
                           {minutesToTime(etapa.tvoo)}
                        </span>
                        <hr className="flex-1 border-t border-dashed border-slate-400" />
                        <div className="text-right">
                           <strong className="block text-[22px] leading-tight tracking-wide uppercase">
                              {etapa.destino}
                           </strong>
                           <span className="font-semibold">
                              {formatTime(etapa.arr)}Z
                           </span>
                        </div>
                     </div>
                  </div>

                  <Secao titulo="Dados do voo">
                     <dl className="grid grid-cols-2 gap-px overflow-hidden rounded border border-slate-200 bg-slate-200 sm:grid-cols-4">
                        {[
                           ["PAX", numero(etapa.pax)],
                           ["Carga (kg)", numero(etapa.carga)],
                           ["Combustível (L)", numero(etapa.comb)],
                           ["Lubrificante (L)", numero(etapa.lub)],
                           ["Nível", etapa.nivel || "–"],
                           ["TOW (kg)", numero(etapa.tow)],
                           ["Pousos", numero(etapa.pousos)],
                           ["Tempo de voo", minutesToTime(etapa.tvoo)],
                        ].map(([rotulo, valor]) => (
                           <div key={rotulo} className="bg-white px-2.5 py-1.5">
                              <dt className="text-slate-600">{rotulo}</dt>
                              <dd className="text-[13px] font-semibold text-slate-900">
                                 {valor}
                              </dd>
                           </div>
                        ))}
                     </dl>
                  </Secao>

                  {etapa.obs && (
                     <p className="rounded border border-slate-300 px-2.5 py-2 wrap-anywhere">
                        {etapa.obs}
                     </p>
                  )}

                  <Secao titulo="Esforço aéreo">
                     {etapa.oi_etapas.length === 0 && (
                        <p className="text-slate-600">Sem esforço lançado</p>
                     )}
                     {etapa.oi_etapas.map((oi, n) => (
                        <div key={n} className={LINHA}>
                           <span
                              className={cn("font-bold", REGIMES[oi.reg].cor)}
                           >
                              {REGIMES[oi.reg].nome}
                           </span>
                           <span className="font-semibold text-slate-900">
                              {minutesToTime(oi.tvoo)}
                           </span>
                           <span className="font-semibold text-slate-900 uppercase">
                              {oi.tipo_missao_cod}
                           </span>
                           <span
                              className={cn(
                                 "font-medium",
                                 corEsfAer(oi.esf_aer)
                              )}
                           >
                              {oi.esf_aer}
                           </span>
                        </div>
                     ))}
                  </Secao>

                  {especificos > 0 && (
                     <Secao titulo="Missões específicas">
                        {etapa.pqd.map((p, n) => (
                           <div key={`pqd-${n}`} className={LINHA}>
                              <span className="font-semibold text-slate-900">
                                 PQD
                              </span>
                              <span>{p.tipo}</span>
                              <span>{p.qtd || "Branco"}</span>
                           </div>
                        ))}
                        {etapa.revo.map((r, n) => (
                           <div key={`revo-${n}`} className={LINHA}>
                              <span className="font-semibold text-slate-900">
                                 REVO
                              </span>
                              <span>{numero(r.comb_transf)} L</span>
                           </div>
                        ))}
                        {etapa.heavy_cds.map((h, n) => (
                           <div key={`hvy-${n}`} className={LINHA}>
                              <span className="font-semibold text-slate-900 uppercase">
                                 {h.tipo}
                              </span>
                              {/* Em branco não houve largada nem impacto. */}
                              <span>
                                 {h.peso
                                    ? `${numero(h.peso)} kg · ${numero(h.dist)} m · ${h.radial}°`
                                    : "Branco"}
                              </span>
                           </div>
                        ))}
                     </Secao>
                  )}

                  <Secao titulo={`Tripulação (${etapa.tripulantes.length})`}>
                     <ul className="grid gap-x-5 md:grid-cols-2">
                        {ordenarTripulantes(etapa.tripulantes, codigos).map(
                           (t) => (
                              <li
                                 key={`${t.func}-${t.trig}`}
                                 className={cn(LINHA, "flex-nowrap")}
                              >
                                 <span
                                    title={label(t.func)}
                                    className={cn(
                                       "rounded-[3px] border px-0.5 font-mono text-[11px] leading-4 font-semibold uppercase",
                                       colors(t.func).badge,
                                       "border-black/10"
                                    )}
                                 >
                                    {t.trig}
                                 </span>
                                 <span className="min-w-0 truncate font-semibold text-slate-900">
                                    <span className="uppercase">{t.p_g}</span>{" "}
                                    <span className="capitalize">
                                       {t.nome_guerra}
                                    </span>
                                 </span>
                                 <span className="ml-auto text-slate-600 uppercase">
                                    {t.func_bordo || t.func}
                                 </span>
                              </li>
                           )
                        )}
                     </ul>
                  </Secao>
               </div>
            </DialogBody>
         </DialogContent>
      </Dialog>
   );
}
