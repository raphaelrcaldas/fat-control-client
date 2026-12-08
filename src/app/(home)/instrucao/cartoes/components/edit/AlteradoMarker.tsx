/**
 * Ponto discreto ao lado do rótulo de um campo alterado em relação ao que
 * veio do servidor. O espaço antes do `sr-only` é nó de texto próprio: dentro
 * do rótulo ele separa "PTAI" de "alterado" no nome acessível.
 */
export default function AlteradoMarker({ srText = "alterado" }) {
   return (
      <>
         {" "}
         <span
            aria-hidden
            className="bg-primary-600 inline-block h-[6px] w-[6px] shrink-0 rounded-full"
         />
         <span className="sr-only">{srText}</span>
      </>
   );
}
