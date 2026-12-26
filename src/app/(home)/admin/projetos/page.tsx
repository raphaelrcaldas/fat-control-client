"use client";

import { useState } from "react";
import { FaPlane, FaSitemap } from "react-icons/fa6";
import PermDenied from "@/app/components/permDenied";
import { useIsSystemAdmin } from "@/app/(home)/hooks/useSystemAdmin";
import {
   ListaCadastro,
   type ColunaCadastro,
} from "@/components/lista/ListaCadastro";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProjetos, useTenants } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { ProjetoAdminOut } from "services/routes/projetos";
import { ProjetoModal } from "./ProjetoModal";
import { ProjetoOrgsModal } from "./ProjetoOrgsModal";
import { TenantChip, tenantSigla } from "./TenantChip";

const Simulador = ({ curto }: { curto?: boolean }) => (
   <Badge className="shrink-0 bg-slate-100 text-slate-600" title="Simulador">
      {curto ? "Sim" : "Simulador"}
   </Badge>
);

/**
 * Catálogo global de projetos de aeronave e as organizações que operam cada um
 * (`tenant_projetos`): a org só enxerga e cadastra a frota dos projetos dela.
 */
function Projetos() {
   const consulta = useProjetos();
   // Sem os tenants, os chips caem no id em caixa alta, e a falha é dita na
   // janela de organizações.
   const { data: tenants } = useTenants();
   // Só o id: a janela acompanha as associações novas da lista.
   const [orgsDe, setOrgsDe] = useState<string | null>(null);

   const tenantDe = (id: string) =>
      tenants?.find((t) => t.organizacao_id === id);
   const siglas = (ids: string[]) =>
      ids.map((id) => tenantSigla(id, tenantDe(id))).join(", ");
   const projetoDasOrgs = consulta.data?.find((p) => p.id_projeto === orgsDe);

   const colunas: ColunaCadastro<ProjetoAdminOut>[] = [
      {
         label: "Projeto",
         className: "w-28",
         esqueleto: "w-6",
         celula: (p) => (
            <span className="font-mono font-bold text-slate-800">
               {p.id_projeto}
            </span>
         ),
      },
      {
         label: "Modelo",
         esqueleto: "w-20",
         celula: (p) => (
            <span className="flex items-center gap-2 font-medium text-slate-800">
               {p.modelo}
               {p.is_sim && <Simulador />}
            </span>
         ),
      },
      {
         label: "Organizações",
         esqueleto: "h-5 w-24",
         noCelular: true,
         celula: ({ tenants: ids }) =>
            ids.length === 0 ? (
               <span className="text-slate-500">Nenhuma</span>
            ) : (
               // Uma linha só: o excedente vira "+N", com a lista no `title`.
               <span className="flex items-center gap-1" title={siglas(ids)}>
                  <span className="sr-only">{siglas(ids)}</span>
                  {ids.slice(0, 3).map((id, i) => (
                     <span
                        key={id}
                        aria-hidden
                        className={cn(i > 0 && "max-md:hidden")}
                     >
                        <TenantChip id={id} tenant={tenantDe(id)} />
                     </span>
                  ))}
                  {ids.length > 1 && (
                     <span aria-hidden className="md:hidden">
                        +{ids.length - 1}
                     </span>
                  )}
                  {ids.length > 3 && (
                     <span aria-hidden className="max-md:hidden">
                        +{ids.length - 3}
                     </span>
                  )}
               </span>
            ),
      },
      {
         label: "Ações",
         oculto: true,
         className: "w-12 pr-0",
         esqueleto: "size-8",
         noCelular: true,
         celula: (p) => (
            <Button
               variant="ghost"
               size="icon"
               className="size-8"
               aria-label={`Organizações que operam o ${p.modelo}`}
               title="Organizações que operam"
               onClick={() => setOrgsDe(p.id_projeto)}
            >
               <FaSitemap />
            </Button>
         ),
      },
   ];

   return (
      <ListaCadastro
         icon={FaPlane}
         title="Projetos"
         nome="os projetos"
         termo={["projeto", "projetos"]}
         consulta={consulta}
         chave={(p) => p.id_projeto}
         rotulo={(p) => p.modelo}
         colunas={colunas}
         linha={(p) => (
            <>
               <span className="font-mono text-xs font-bold text-slate-800">
                  {p.id_projeto}
               </span>
               <span
                  className="truncate text-sm font-semibold text-slate-800"
                  title={p.modelo}
               >
                  {p.modelo}
               </span>
               {p.is_sim && <Simulador curto />}
            </>
         )}
         novo="Novo projeto"
         vazio={{
            title: "Nenhum projeto cadastrado",
            description:
               "Cadastre os projetos de aeronave e associe-os às organizações que os operam.",
         }}
         janela={(projeto, onClose) => (
            <ProjetoModal projeto={projeto} onClose={onClose} />
         )}
      >
         {projetoDasOrgs && (
            <ProjetoOrgsModal
               projeto={projetoDasOrgs}
               onClose={() => setOrgsDe(null)}
            />
         )}
      </ListaCadastro>
   );
}

/** O catálogo de projetos recusa a leitura fora do contexto Sistema, e a recusa
 *  leva a página ao 403: por isso a conferência vem antes da consulta. */
export default function AdminProjetosPage() {
   return useIsSystemAdmin() ? <Projetos /> : <PermDenied />;
}
