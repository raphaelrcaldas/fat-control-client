"use client";

import {
   useIndispDerivadaTarget,
   useIndispFormTarget,
   useIndispModalActions,
   useIndispTripTarget,
} from "../context/indispModalContext";
import { IndispDerivada } from "./derivada/IndispDerivada";
import { IndispForm } from "./form/IndispForm";
import { TripIndisp } from "./trip/TripIndisp";

/** Instância única de cada janela, controlada pelo context. */
export function IndispJanelas() {
   const form = useIndispFormTarget();
   const trip = useIndispTripTarget();
   const derivada = useIndispDerivadaTarget();
   const { closeForm, closeTrip, closeDerivada } = useIndispModalActions();

   const formulario = form && <IndispForm {...form} onClose={closeForm} />;

   return (
      <>
         {/* Aberto sobre a lista do tripulante, o formulário é filho dela:
             como irmãs, um Esc fecharia as duas. */}
         {trip ? (
            <TripIndisp tripData={trip} onClose={closeTrip}>
               {formulario}
            </TripIndisp>
         ) : (
            formulario
         )}
         {derivada && <IndispDerivada {...derivada} onClose={closeDerivada} />}
      </>
   );
}
