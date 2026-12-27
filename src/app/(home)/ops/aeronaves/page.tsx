"use client";

import { useState } from "react";
import { MdFlightTakeoff } from "react-icons/md";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ListaCadastro } from "@/components/lista/ListaCadastro";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAllAeronaves } from "@/hooks/queries/useAeronaves";
import { juntarConsultas } from "@/hooks/juntarConsultas";
import { cn } from "@/lib/utils";
import type { AeronavePublic } from "services/routes/aeronaves";
import { AeronaveModal } from "./components/AeronaveModal";
import { FAIXA_ID, FaixaSituacao } from "./components/FaixaSituacao";
import { SITUACOES, type SituacaoValue } from "./schemas/aeronaveSchema";

const Matricula = ({ a }: { a: AeronavePublic }) => (
   <span
      className={cn(
         "text-sm font-bold tabular-nums",
         a.active ? "text-slate-900" : "text-slate-500"
      )}
   >
      {a.matricula}
   </span>
);

const Projeto = ({ a }: { a: AeronavePublic }) => (
   <span className="text-slate-700">
      {a.proj.modelo} <span className="text-slate-500">· {a.projeto}</span>
   </span>
);

const Simulador = () => (
   <Badge className="bg-violet-50 text-violet-700">Simulador</Badge>
);

function Situacao({ sit }: { sit: string }) {
   const s = SITUACOES.find(({ value }) => value === sit);
   return (
      <Badge
         className={cn("shrink-0", s?.badge ?? "bg-slate-100 text-slate-700")}
      >
         {s?.label ?? sit}
      </Badge>
   );
}

export default function AeronavesPage() {
   const consulta = useAllAeronaves();
   const { hasPerm } = usePermBased();
   const [sit, setSit] = useState<SituacaoValue | "">("");

   const frota = consulta.data;
   // A faixa conta só as ativas: o filtro mostra as mesmas.
   const lista = sit ? frota?.filter((a) => a.active && a.sit === sit) : frota;
   const podeCriar = hasPerm("ops.aeronaves", "create");
   const podeEditar = hasPerm("ops.aeronaves", "update");

   return (
      <ListaCadastro
         tone="brand"
         section="Gestão Operacional"
         icon={MdFlightTakeoff}
         title="Aeronaves"
         // A faixa já dá o total.
         nota=""
         nome="as aeronaves"
         termo={["aeronave", "aeronaves"]}
         consulta={juntarConsultas([consulta], () => lista)}
         filtros={
            frota?.length !== 0 &&
            (frota || !consulta.isError) && (
               <FaixaSituacao frota={frota} value={sit} onChange={setSit} />
            )
         }
         grupos={{
            de: (a) => (a.active ? 0 : 1),
            titulo: (inativas) => (
               <>
                  {inativas ? "Inativas" : "Ativas"}{" "}
                  <span className="font-normal text-slate-600">
                     {lista?.filter((a) => a.active !== !!inativas).length}
                  </span>
               </>
            ),
         }}
         chave={(a) => a.matricula}
         rotulo={(a) => `aeronave ${a.matricula}`}
         fixo={() => !podeEditar}
         colunas={[
            {
               label: "Matrícula",
               esqueleto: "w-10",
               celula: (a) => <Matricula a={a} />,
            },
            {
               label: "Projeto",
               className: "whitespace-nowrap",
               esqueleto: "w-20",
               celula: (a) => (
                  <span className="flex items-center gap-2">
                     <Projeto a={a} />
                     {a.is_sim && <Simulador />}
                  </span>
               ),
            },
            {
               label: "Situação",
               className: "whitespace-nowrap",
               esqueleto: "h-5 w-20",
               celula: (a) => <Situacao sit={a.sit} />,
            },
            {
               label: "Observação",
               className: "w-full max-w-0",
               esqueleto: "w-40",
               celula: ({ obs }) =>
                  obs ? (
                     <span
                        className="block truncate text-slate-600"
                        title={obs}
                     >
                        {obs}
                     </span>
                  ) : (
                     <>
                        <span aria-hidden className="text-slate-500">
                           —
                        </span>
                        <span className="sr-only">sem observação</span>
                     </>
                  ),
            },
         ]}
         linha={(a) => (
            <span className="min-w-0 flex-1 space-y-0.5 text-xs">
               <span className="flex items-center gap-2">
                  <Matricula a={a} />
                  {a.is_sim && <Simulador />}
                  <span className="ml-auto flex">
                     <Situacao sit={a.sit} />
                  </span>
               </span>
               <span className="block">
                  <Projeto a={a} />
               </span>
               {a.obs && (
                  <span className="block wrap-anywhere whitespace-pre-line text-slate-700">
                     {a.obs}
                  </span>
               )}
            </span>
         )}
         linhasNoCelular={2}
         novoEmDestaque
         novo={podeCriar ? "Nova aeronave" : undefined}
         vazio={
            sit && frota?.length
               ? {
                    title: "Nenhuma aeronave nesta situação",
                    description: "Só as aeronaves ativas entram no filtro.",
                    action: (
                       <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                             // O botão sai da tela: o foco vai para a faixa.
                             document
                                .querySelector<HTMLElement>(
                                   `#${FAIXA_ID} input`
                                )
                                ?.focus();
                             setSit("");
                          }}
                       >
                          Limpar filtro
                       </Button>
                    ),
                 }
               : {
                    title: "Nenhuma aeronave cadastrada",
                    description: podeCriar
                       ? "Cadastre a primeira aeronave da frota."
                       : "A frota da organização aparece aqui.",
                 }
         }
         janela={(aeronave, onClose) => (
            <AeronaveModal aeronave={aeronave} onClose={onClose} />
         )}
      />
   );
}
