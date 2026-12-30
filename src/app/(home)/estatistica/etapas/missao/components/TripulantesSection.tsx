import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
   DndContext,
   DragOverlay,
   pointerWithin,
   rectIntersection,
} from "@dnd-kit/core";
import type {
   Announcements,
   CollisionDetection,
   DragStartEvent,
   DragEndEvent,
   Modifier,
   SensorDescriptor,
} from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import clsx from "clsx";
import { useFuncoes } from "@/hooks/queries";
import type { FuncType } from "@/constants/tripulantes/funcoes";
import type { DraftPoolTrip } from "../context/types";
import type { EtapaTripsGroup } from "../hooks/useEtapaEditor";
import { FuncGroupDropZone } from "./funcGroup/FuncGroupDropZone";

// Pelo teclado não há ponteiro, e só `pointerWithin` nunca acharia o destino
const colisao: CollisionDetection = (args) =>
   args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args);

// O overlay nasce no canto do nó arrastado, e o de um cartão é a linha inteira:
// pego pelo fim do nome, o chip ficaria longe do cursor
const centrarNoCursor: Modifier = ({
   activatorEvent,
   draggingNodeRect,
   transform,
}) => {
   // Não use `activeNodeRect`: ele é remedido no meio do arrasto
   if (!draggingNodeRect || !(activatorEvent instanceof MouseEvent))
      return transform;
   const { clientX, clientY } = activatorEvent;
   return {
      ...transform,
      x:
         transform.x +
         clientX -
         draggingNodeRect.left -
         draggingNodeRect.width / 2,
      y:
         transform.y +
         clientY -
         draggingNodeRect.top -
         draggingNodeRect.height / 2,
   };
};

function DraggablePoolChip({
   trip,
   onEmbarcar,
}: {
   trip: DraftPoolTrip;
   onEmbarcar: (botao: HTMLButtonElement, peloTeclado: boolean) => void;
}) {
   const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
      id: `pool-${trip.tripId}`,
      data: { trip },
   });
   const { codigos, colors: funcColors, label } = useFuncoes();
   const colors = trip.lastFunc ? funcColors(trip.lastFunc) : null;
   const nome = `${trip.pGraduacao} ${trip.nomeGuerra}`.trim().toUpperCase();
   const podeEmbarcar = !!trip.lastFunc && codigos.includes(trip.lastFunc);

   return (
      <button
         type="button"
         ref={setNodeRef}
         data-pool-chip
         className={clsx(
            // touch-none: sem isso o navegador reivindica o gesto para rolagem e
            // cancela o arrasto no dedo (pointercancel) antes de ele comecar
            "focus-visible:ring-primary grid min-h-[24px] touch-none items-center rounded border px-2 py-1 text-center font-mono text-xs font-semibold uppercase focus-visible:ring-2 focus-visible:outline-hidden",
            podeEmbarcar ? "cursor-pointer" : "cursor-grab",
            isDragging ? "opacity-30" : "",
            colors
               ? colors.badge
               : "border-gray-500/20 bg-gray-100 text-gray-600"
         )}
         {...listeners}
         {...attributes}
         onClick={(e) => {
            // `detail` 0: clique sintetizado pelo Enter
            if (podeEmbarcar) onEmbarcar(e.currentTarget, e.detail === 0);
         }}
         title={
            podeEmbarcar
               ? `${nome} — toque para embarcar como ${label(trip.lastFunc!)}`
               : `${nome} — ${trip.lastFunc ? "função que a unidade não opera" : "sem função anterior"}: arraste para uma função`
         }
      >
         {trip.trig}
      </button>
   );
}

interface TripulantesSectionProps {
   trips: EtapaTripsGroup;
   sensors: SensorDescriptor<object>[];
   activeTrip: DraftPoolTrip | null;
   handleDragStart: (event: DragStartEvent) => void;
   handleDragEnd: (event: DragEndEvent) => void;
}

export function TripulantesSection({
   trips,
   sensors,
   activeTrip,
   handleDragStart,
   handleDragEnd,
}: TripulantesSectionProps) {
   const { codigos, colors: funcColors, label } = useFuncoes();
   const {
      poolTrips,
      assignedTrips,
      assignedIds,
      updateFuncBordo,
      removeAllFromFunc,
      removeFromGroup,
      addTripToGroup,
      addFromPool,
   } = trips;
   const secaoRef = useRef<HTMLElement>(null);
   const [aviso, setAviso] = useState("");

   // O chip vai sumir: o foco passa ao vizinho (que continua montado)
   function focarVizinho(chip: Element) {
      const chips = [
         ...secaoRef.current!.querySelectorAll<HTMLElement>("[data-pool-chip]"),
      ];
      const i = chips.indexOf(chip as HTMLElement);
      (chips[i + 1] ?? chips[i - 1] ?? secaoRef.current!).focus();
   }

   function embarcar(
      trip: DraftPoolTrip,
      botao: HTMLButtonElement,
      peloTeclado: boolean
   ) {
      if (peloTeclado) focarVizinho(botao);
      addFromPool(trip, trip.lastFunc!);
      setAviso(
         `${trip.pGraduacao.toUpperCase()} ${trip.nomeGuerra} embarcado como ${label(trip.lastFunc!)}.`
      );
   }
   // Portal o DragOverlay para document.body — o PageTransition wrapper
   // usa `transform` (CSS), o que faz `position: fixed` (usado pelo
   // overlay do dnd-kit) virar relativo a ele em vez da viewport, e
   // o chip aparece deslocado em relacao ao cursor.
   const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
   useEffect(() => {
      setPortalTarget(document.body);
   }, []);

   const poolByFunc = useMemo(() => {
      const sorted = [...poolTrips].sort((a, b) => {
         const antDiff = (a.ant ?? 999) - (b.ant ?? 999);
         if (antDiff !== 0) return antDiff;
         const promoA = a.ult_promo ?? "";
         const promoB = b.ult_promo ?? "";
         if (promoA !== promoB) return promoA.localeCompare(promoB);
         return (a.ant_rel ?? 0) - (b.ant_rel ?? 0);
      });

      const groups = new Map<string, DraftPoolTrip[]>();
      for (const trip of sorted) {
         const key = trip.lastFunc ?? "__sem_funcao__";
         if (!groups.has(key)) groups.set(key, []);
         groups.get(key)!.push(trip);
      }

      // Ordem do catálogo da unidade; depois, funções que ela não opera
      // mais (missão antiga) e, por último, sem função. Sem esse resto o
      // tripulante sumia do pool em vez de aparecer fora de ordem.
      const ordered: { funcKey: string; trips: DraftPoolTrip[] }[] = [];
      for (const func of codigos) {
         if (groups.has(func)) {
            ordered.push({ funcKey: func, trips: groups.get(func)! });
            groups.delete(func);
         }
      }
      const semFuncao = groups.get("__sem_funcao__");
      groups.delete("__sem_funcao__");
      for (const [funcKey, trips] of groups) {
         ordered.push({ funcKey, trips });
      }
      if (semFuncao) {
         ordered.push({ funcKey: "__sem_funcao__", trips: semFuncao });
      }
      return ordered;
   }, [poolTrips, codigos]);

   // Função que a unidade não opera mais, mas está na etapa (missão antiga):
   // ganha um card próprio. Sem ele o tripulante some da tela e continua
   // indo no payload, sem como ver ou remover.
   const funcsForaDoCatalogo = useMemo(() => {
      const operadas = new Set(codigos);
      return [
         ...new Set(
            assignedTrips.map((t) => t.func).filter((f) => !operadas.has(f))
         ),
      ];
   }, [assignedTrips, codigos]);

   // Anúncios do leitor de tela em português (o padrão do dnd-kit é inglês
   // e cita o id interno, "pool-12")
   const announcements = useMemo<Announcements>(() => {
      const nome = (data: unknown) => {
         const trip = (data as { trip?: DraftPoolTrip } | undefined)?.trip;
         return trip ? `${trip.pGraduacao} ${trip.nomeGuerra}`.trim() : "";
      };
      const destino = (data: unknown) => {
         const func = (data as { targetFunc?: FuncType } | undefined)
            ?.targetFunc;
         return func ? label(func) : "";
      };
      return {
         onDragStart: ({ active }) => `${nome(active.data.current)} pego.`,
         onDragOver: ({ active, over }) =>
            over
               ? `${nome(active.data.current)} sobre ${destino(over.data.current)}.`
               : `${nome(active.data.current)} fora das funções.`,
         onDragEnd: ({ active, over }) =>
            over
               ? `${nome(active.data.current)} atribuído a ${destino(over.data.current)}.`
               : `${nome(active.data.current)} solto fora das funções.`,
         onDragCancel: ({ active }) =>
            `Arrasto de ${nome(active.data.current)} cancelado.`,
      };
   }, [label]);

   return (
      <section
         ref={secaoRef}
         tabIndex={-1}
         aria-label="Tripulantes da etapa"
         className="focus-visible:ring-primary space-y-3 focus-visible:ring-2 focus-visible:outline-hidden"
      >
         {/* Primeiro filho: por último, o `space-y` daria margem ao anterior */}
         <p role="status" className="sr-only">
            {aviso}
         </p>
         <DndContext
            sensors={sensors}
            collisionDetection={colisao}
            onDragStart={handleDragStart}
            onDragEnd={(e) => {
               // Só o chip do Pool some; o de um cartão o dnd-kit refoca
               if (
                  e.over &&
                  !e.active.data.current?.naEtapa &&
                  e.activatorEvent instanceof KeyboardEvent
               )
                  focarVizinho(e.activatorEvent.target as Element);
               handleDragEnd(e);
            }}
            accessibility={{
               announcements,
               screenReaderInstructions: {
                  draggable:
                     "No Pool, Enter embarca na última função. Para arrastar, pressione espaço, use as setas para mover até a função e espaço ou Enter para soltar. Esc cancela.",
               },
            }}
         >
            {poolByFunc.length > 0 && (
               <div className="rounded border border-dashed border-slate-400 bg-slate-50 px-2 pt-2 pb-1 shadow-sm">
                  <p className="mb-1 text-xs font-semibold tracking-wide text-gray-500 uppercase">
                     Pool da Missão — toque para embarcar ou arraste para outra
                     função
                  </p>
                  <div className="flex flex-col divide-y divide-slate-300">
                     {poolByFunc.map(({ funcKey, trips }) => {
                        return (
                           <div
                              key={funcKey}
                              className="flex items-center gap-1.5 py-1"
                           >
                              <span className="w-7 shrink-0 text-center text-xs font-semibold text-gray-500 uppercase">
                                 {funcKey === "__sem_funcao__" ? "—" : funcKey}
                              </span>
                              <div className="flex flex-wrap gap-1">
                                 {trips.map((trip) => (
                                    <DraggablePoolChip
                                       key={trip.tripId}
                                       trip={trip}
                                       onEmbarcar={(botao, peloTeclado) =>
                                          embarcar(trip, botao, peloTeclado)
                                       }
                                    />
                                 ))}
                              </div>
                           </div>
                        );
                     })}
                  </div>
               </div>
            )}

            {/* 1 coluna abaixo de 640px: em 2 colunas o card fica com 145px e
                trunca o nome do tripulante em 3-4 letras */}
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 xl:grid-cols-4">
               {codigos.map((func) => (
                  <FuncGroupDropZone
                     key={func}
                     func={func}
                     trips={assignedTrips.filter((t) => t.func === func)}
                     onFuncBordoChange={updateFuncBordo}
                     onRemoveAll={() => removeAllFromFunc(func)}
                     onRemove={removeFromGroup}
                     onAddTrip={addTripToGroup}
                     assignedIds={assignedIds}
                  />
               ))}
               {funcsForaDoCatalogo.map((func) => (
                  <FuncGroupDropZone
                     key={func}
                     func={func}
                     foraDoCatalogo
                     trips={assignedTrips.filter((t) => t.func === func)}
                     onFuncBordoChange={updateFuncBordo}
                     onRemoveAll={() => removeAllFromFunc(func)}
                     onRemove={removeFromGroup}
                     onAddTrip={addTripToGroup}
                     assignedIds={assignedIds}
                  />
               ))}
            </div>

            {portalTarget &&
               createPortal(
                  <DragOverlay modifiers={[centrarNoCursor]}>
                     {activeTrip ? (
                        <div
                           className={clsx(
                              "w-fit cursor-grabbing items-center rounded px-2.5 py-1 text-center font-mono text-xs font-semibold uppercase shadow-lg",
                              activeTrip.lastFunc
                                 ? funcColors(activeTrip.lastFunc).badge
                                 : "bg-gray-100 text-gray-600"
                           )}
                        >
                           {activeTrip.trig}
                        </div>
                     ) : null}
                  </DragOverlay>,
                  portalTarget
               )}
         </DndContext>
      </section>
   );
}
