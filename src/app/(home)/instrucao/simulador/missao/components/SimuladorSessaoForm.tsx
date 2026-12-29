"use client";

import { useState, type ReactNode } from "react";
import { EtapaSectionCard } from "@/app/(home)/estatistica/etapas/missao/components/EtapaSectionCard";
import { PreFilledBanner } from "@/app/(home)/estatistica/etapas/missao/components/PreFilledBanner";
import { PilotoSessao } from "../../components/PilotoSessao";
import SessaoDadosFields, {
   type SessaoDadosForm,
} from "../../components/SessaoDadosFields";
import SessaoOrdemInstrucaoFields, {
   type SessaoOrdemForm,
} from "../../components/SessaoOrdemInstrucaoFields";
import type { Bloqueio } from "../../helpers/bloqueio";
import type { SessaoForm } from "../../hooks/useSessaoForm";

/** As seções da sessão, comuns à edição e à nova dupla. */
export function SimuladorSessaoForm({
   form,
   erros,
   disabled,
   preFilled = false,
   depoisDoPiloto,
}: {
   form: SessaoDadosForm &
      SessaoOrdemForm &
      Pick<SessaoForm, "sessionPilots" | "addPilot" | "removePilot">;
   /** O que um salvar recusado apontou nesta sessão. */
   erros: Bloqueio[];
   disabled: boolean;
   preFilled?: boolean;
   depoisDoPiloto?: ReactNode;
}) {
   const [bannerDismissed, setBannerDismissed] = useState(false);
   return (
      // Sem `<form>`: salvar é do cabeçalho e do Ctrl+S
      <fieldset disabled={disabled} className="min-w-0 space-y-4">
         {/* Sem ele, campos já populados parecem dados salvos */}
         <PreFilledBanner
            message="Pré-preenchido com a sessão anterior — confira a data e informe os horários."
            visible={preFilled && !bannerDismissed}
            onDismiss={() => setBannerDismissed(true)}
         />
         <EtapaSectionCard title="Piloto da sessão">
            <PilotoSessao
               pilots={form.sessionPilots}
               onAdd={form.addPilot}
               onRemove={form.removePilot}
               erro={erros.includes("pilotos")}
            />
         </EtapaSectionCard>
         {depoisDoPiloto}
         <EtapaSectionCard title="Dados do voo">
            <SessaoDadosFields form={form} erros={erros} />
         </EtapaSectionCard>
         <EtapaSectionCard title="Ordem de instrução">
            <SessaoOrdemInstrucaoFields form={form} erros={erros} />
         </EtapaSectionCard>
      </fieldset>
   );
}
