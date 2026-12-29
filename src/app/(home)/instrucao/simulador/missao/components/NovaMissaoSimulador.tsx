"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useVoltar } from "@/hooks/useVoltar";

import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { useToast } from "@/app/context/toast";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Textarea } from "@/components/ui/textarea";
import { EtapaSectionCard } from "@/app/(home)/estatistica/etapas/missao/components/EtapaSectionCard";
import { MissaoEditorLayout } from "@/app/(home)/estatistica/etapas/missao/components/MissaoEditorLayout";
import { MissaoHeader } from "@/app/(home)/estatistica/etapas/missao/components/MissaoHeader";
import { MissaoSidebar } from "@/app/(home)/estatistica/etapas/missao/components/MissaoSidebar";
import { MissaoSidebarPainel } from "@/app/(home)/estatistica/etapas/missao/components/MissaoSidebarPainel";
import { useSaveShortcut } from "@/app/(home)/estatistica/etapas/missao/hooks/useSaveShortcut";
import { useSessaoForm } from "../../hooks/useSessaoForm";
import { SIM_ANV } from "../../types";
import { sortPilotos } from "../../helpers/sessoes";
import { motivoBloqueio } from "../../helpers/bloqueio";
import { SESSAO_LABEL } from "../../helpers/itemLabel";
import { SimuladorSessaoForm } from "./SimuladorSessaoForm";

interface NovaMissaoSimuladorProps {
   anoRef: number;
}

export function NovaMissaoSimulador({ anoRef }: NovaMissaoSimuladorProps) {
   const router = useRouter();
   const { voltar } = useVoltar("/instrucao/simulador");
   const contentRef = useRef<HTMLDivElement>(null);
   // A navegacao pos-sucesso nao pode disparar o guard de saida.
   const savedRef = useRef(false);
   const [obs, setObs] = useState("");
   const [sidebarOpen, setSidebarOpen] = useState(false);
   const [confirmarSaida, setConfirmarSaida] = useState(false);
   const [tentouSalvar, setTentouSalvar] = useState(false);
   const { push } = useToast();

   const handlePersisted = useCallback(
      (novaMissaoId: number) => {
         savedRef.current = true;
         // `replace`: voltar para um formulario ja submetido recriaria a dupla.
         router.replace(`/instrucao/simulador/missao/${novaMissaoId}`);
      },
      [router]
   );

   // Missao e 1ª sessao nascem juntas, numa unica chamada transacional.
   const form = useSessaoForm({
      anoRef,
      obs: obs.trim() || null,
      onPersistDraft: handlePersisted,
   });

   const isDirty = form.isDirty || obs.trim().length > 0;

   // Fechar a aba / recarregar com dados preenchidos perde tudo: nada foi
   // gravado ainda. Cobre tambem clique em link interno, como no editor de
   // etapas. `savedRef` evita o aviso ao navegar apos o submit ter sucesso.
   useUnsavedChangesGuard({ enabled: isDirty && !savedRef.current });

   const pilotos = useMemo(
      () => sortPilotos(form.sessionPilots),
      [form.sessionPilots]
   );
   const eyebrow = (nomes: string[]) =>
      nomes.join(" · ").toUpperCase() || `Ano ${anoRef}`;

   const handleSave = () => {
      // `savedRef`: entre a resposta e a troca de página, um segundo envio
      // voltaria com erro de colisão
      if (savedRef.current || form.isPending || form.isLoadingData) return;
      const recusa = form.isDataError
         ? form.dataErrorMessage
         : form.bloqueios[0] && motivoBloqueio(1, form.bloqueios[0]);
      if (recusa) {
         setTentouSalvar(true);
         contentRef.current?.scrollTo({ top: 0 });
         push({ type: "warning", title: "Atenção", message: recusa });
         return;
      }
      void form.salvar();
   };
   useSaveShortcut({
      onSave: handleSave,
      disabled: form.isPending || form.isLoadingData || confirmarSaida,
   });

   const sidebarNode = (
      <MissaoSidebar
         ariaLabel="Painel da nova missão"
         tituloMissao="Nova dupla"
         obsValue={obs}
         onObsChange={setObs}
         disabled={form.isPending}
         parte1Label="Ficha"
         onSelectEtapa={() => {
            setSidebarOpen(false);
            contentRef.current?.scrollTo({ top: 0 });
         }}
         etapas={[
            {
               localId: "nova-sessao",
               numero: "01",
               data: form.preview.data,
               origem: form.preview.origem || "----",
               destino: form.preview.destino || "----",
               anv: SIM_ANV,
               depHora: form.preview.dep || "--:--",
               arrHora: form.preview.arr || "--:--",
               tvooMin: form.preview.tvoo,
               status:
                  form.dateOutOfYear ||
                  (form.preview.dep && form.preview.arr && !form.tvooValid)
                     ? "verificar"
                     : form.canSubmit
                       ? "ok"
                       : "rascunho",
               sagem: form.preview.sagem,
               parte1: form.preview.parte1,
               selected: true,
               isNew: true,
            },
         ]}
      />
   );

   return (
      <>
         <MissaoEditorLayout
            contentRef={contentRef}
            sidebarClassName="w-88"
            sidebar={sidebarNode}
            header={
               <MissaoHeader
                  itemLabel={SESSAO_LABEL}
                  voltarPara={{
                     href: "/instrucao/simulador",
                     label: "Simulador",
                  }}
                  title="Nova dupla"
                  eyebrow={eyebrow(
                     pilotos.map((p) => `${p.p_g} ${p.nome_guerra}`)
                  )}
                  eyebrowCurto={eyebrow(pilotos.map((p) => p.trig))}
                  saveLabel="Criar dupla"
                  dirty={isDirty}
                  isSaving={form.isPending}
                  saveBloqueado={form.isLoadingData}
                  onSave={handleSave}
                  onBack={() =>
                     isDirty && !savedRef.current
                        ? setConfirmarSaida(true)
                        : voltar()
                  }
                  onOpenSidebar={() => setSidebarOpen(true)}
               />
            }
            content={
               <SimuladorSessaoForm
                  form={form}
                  erros={tentouSalvar ? form.bloqueios : []}
                  disabled={form.isPending}
                  depoisDoPiloto={
                     // abaixo de lg a lateral, com as observações, é um painel
                     <section
                        aria-label="Observações da missão"
                        className="lg:hidden"
                     >
                        <EtapaSectionCard title="Observações da missão">
                           <Textarea
                              aria-label="Observações da missão"
                              value={obs}
                              onChange={(e) => setObs(e.target.value)}
                              placeholder="Observações da missão (opcional)"
                              rows={3}
                              className="resize-y"
                           />
                        </EtapaSectionCard>
                     </section>
                  }
               />
            }
         />
         <MissaoSidebarPainel
            open={sidebarOpen}
            onOpenChange={setSidebarOpen}
            titulo="Sessões da missão"
         >
            {sidebarNode}
         </MissaoSidebarPainel>
         <ConfirmModal
            show={confirmarSaida}
            title="Sair sem salvar?"
            description={
               <>
                  <p>Há mudanças não salvas nesta dupla.</p>
                  <p className="mt-1 text-xs font-medium text-red-600">
                     Se sair agora, tudo o que foi preenchido será perdido.
                  </p>
               </>
            }
            confirmButtonText="Sair sem salvar"
            onClose={() => setConfirmarSaida(false)}
            onConfirm={() => {
               setConfirmarSaida(false);
               voltar();
            }}
         />
      </>
   );
}
