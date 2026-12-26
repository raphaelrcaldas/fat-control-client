import { MilitarCard } from "@/components/lista/MilitarCard";
import { TripFuncBadge } from "./TripFuncBadge";
import type { Trip } from "../types/trip.types";

/** Linha da lista no celular. */
export function TripCard({ trip }: { trip: Trip }) {
   return (
      <MilitarCard
         militar={trip.user}
         href={trip.id != null ? `/ops/trip/${trip.id}` : null}
      >
         <span className="flex shrink-0">
            <TripFuncBadge func={trip.func} oper={trip.oper} />
         </span>
      </MilitarCard>
   );
}
