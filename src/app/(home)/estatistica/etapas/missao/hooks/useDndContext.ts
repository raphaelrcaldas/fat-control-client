"use client";

import { useCallback, useState } from "react";

import {
   KeyboardSensor,
   PointerSensor,
   TouchSensor,
   useSensor,
   useSensors,
   type DragEndEvent,
   type DragStartEvent,
   type SensorDescriptor,
   type SensorOptions,
} from "@dnd-kit/core";

import type { FuncType } from "@/constants/tripulantes/funcoes";

import type { DraftPoolTrip } from "../context/types";

export interface UseDndContextResult {
   sensors: SensorDescriptor<SensorOptions>[];
   activeTrip: DraftPoolTrip | null;
   handleDragStart: (event: DragStartEvent) => void;
   handleDragEnd: (event: DragEndEvent) => void;
}

/** `data` do arrastável: o chip do Pool ou quem já está numa função. */
export interface DragTripData {
   trip: DraftPoolTrip;
   naEtapa?: boolean;
}

export function useDndContext(
   addFromPool: (trip: DraftPoolTrip, func: FuncType) => void,
   moveToFunc: (tripId: number, func: FuncType) => void
): UseDndContextResult {
   const [activeTrip, setActiveTrip] = useState<DraftPoolTrip | null>(null);

   // TouchSensor com delay (long press) e nao distancia: no dedo, um limiar de
   // distancia perde a disputa com a rolagem — o navegador reivindica o gesto e
   // dispara `pointercancel`, abortando o arrasto antes do overlay aparecer.
   // O arrastavel tambem precisa de `touch-none` p/ o browser nao rolar.
   const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
      useSensor(TouchSensor, {
         activationConstraint: { delay: 200, tolerance: 8 },
      }),
      // Enter fica com o clique do chip (embarca); só o espaço pega
      useSensor(KeyboardSensor, {
         keyboardCodes: {
            start: ["Space"],
            cancel: ["Escape"],
            end: ["Space", "Enter"],
         },
      })
   );

   const handleDragStart = useCallback((event: DragStartEvent) => {
      const data = event.active.data.current as
         Partial<DragTripData> | undefined;
      if (data?.trip) setActiveTrip(data.trip);
   }, []);

   const handleDragEnd = useCallback(
      (event: DragEndEvent) => {
         setActiveTrip(null);

         const { over, active } = event;
         if (!over) return;

         const activeData = active.data.current as
            Partial<DragTripData> | undefined;
         const overData = over.data.current as
            { targetFunc?: FuncType } | undefined;

         const trip = activeData?.trip;
         const targetFunc = overData?.targetFunc;
         if (!trip || !targetFunc) return;
         if (activeData.naEtapa) moveToFunc(trip.tripId, targetFunc);
         else addFromPool(trip, targetFunc);
      },
      [addFromPool, moveToFunc]
   );

   return {
      sensors,
      activeTrip,
      handleDragStart,
      handleDragEnd,
   };
}
