import type { OperacaoEtapaRow } from "services/routes/ops/operacoes";

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** `null` é "não informado", e não zero: aparece como travessão. */
export function Consumo({ valor }: { valor: number | null }) {
   if (valor == null) {
      return (
         <span title="Não informado">
            <span aria-hidden>—</span>
            <span className="sr-only">não informado</span>
         </span>
      );
   }
   return <>{nf.format(valor)}</>;
}

/** Consumo da etapa numa linha, no celular; some se nada foi informado. */
export function ConsumoLinha({
   etapa: { pax, carga, comb, lub },
}: {
   etapa: Pick<OperacaoEtapaRow, "pax" | "carga" | "comb" | "lub">;
}) {
   if (pax == null && carga == null && comb == null && lub == null) return null;

   return (
      <p className="text-slate-500 tabular-nums">
         Pax <Consumo valor={pax} /> · Carga <Consumo valor={carga} /> kg · Comb{" "}
         <Consumo valor={comb} /> L · Lub <Consumo valor={lub} /> L
      </p>
   );
}
