import { MilitarCard } from "@/components/lista/MilitarCard";
import { FuncBadge } from "@/components/lista/FuncBadge";
import type { Trip } from "../types/trip.types";

/** Linha da lista no celular. */
export function TripCard({ trip }: { trip: Trip }) {
   return (
      <MilitarCard
         militar={trip.user}
         href={trip.id != null ? `/ops/trip/${trip.id}` : null}
      >
         <span className="flex shrink-0">
            <FuncBadge func={trip.func} oper={trip.oper} />
         </span>
      </MilitarCard>
   );
}
