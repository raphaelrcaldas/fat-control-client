import type { CrewMember } from "services/routes/trips";

/** "Sobreaviso · PRETO": o tipo se repete entre grupos, então os dois juntos. */
export function NomeQuadrinho({
   grupo,
   tipo,
}: {
   grupo: string;
   tipo: string;
}) {
   return (
      <span>
         <span className="capitalize">{grupo}</span> ·{" "}
         <span className="uppercase">{tipo}</span>
      </span>
   );
}

/** "1S Ivy". */
export function NomeTripulante({ trip }: { trip: CrewMember }) {
   return (
      <span>
         <span className="uppercase">{trip.user.posto.short}</span>{" "}
         <span className="capitalize">{trip.user.nome_guerra}</span>
      </span>
   );
}
