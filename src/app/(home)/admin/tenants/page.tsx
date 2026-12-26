"use client";

import { FaSitemap } from "react-icons/fa6";
import { useToast } from "@/app/context/toast";
import {
   ListaCadastro,
   type ColunaCadastro,
} from "@/components/lista/ListaCadastro";
import { Switch } from "@/components/ui/switch";
import { useTenants, useUpdateTenant } from "@/hooks/queries";
import { THEME_META, normalizeOrgTheme } from "@/lib/orgTheme";
import { cn } from "@/lib/utils";
import type { Tenant } from "services/routes/tenants";
import { extractDate, formatDateFull } from "utils/dateHandler";
import { Brasao } from "../components/Brasao";
import { TenantModal } from "./TenantModal";
import { TenantNovoModal } from "./TenantNovoModal";

function Tema({ tenant }: { tenant: Tenant }) {
   const { swatch, label } = THEME_META[normalizeOrgTheme(tenant.tema)];
   return (
      <span className="inline-flex shrink-0 items-center gap-1.5">
         <span aria-hidden className={cn("size-2.5 rounded-full", swatch)} />
         {label}
      </span>
   );
}

export default function TenantsPage() {
   const { push } = useToast();
   const consulta = useTenants();
   const edicao = useUpdateTenant();

   async function alternar({ organizacao_id, active }: Tenant) {
      try {
         await edicao.mutateAsync({
            organizacaoId: organizacao_id,
            data: { active: !active },
         });
         push({
            type: "success",
            message: `Tenant ${active ? "desativado" : "ativado"}`,
         });
      } catch (err) {
         push({
            type: "error",
            message:
               err instanceof Error ? err.message : "Erro ao atualizar tenant",
         });
      }
   }

   const colunas: ColunaCadastro<Tenant>[] = [
      {
         label: "Brasão",
         oculto: true,
         className: "w-14",
         esqueleto: "size-8",
         celula: (t) => <Brasao sigla={t.organizacao.sigla} />,
      },
      {
         label: "Sigla",
         esqueleto: "w-14",
         celula: (t) => (
            <span className="font-medium text-slate-800 uppercase">
               {t.organizacao.sigla}
            </span>
         ),
      },
      {
         label: "Nome",
         esqueleto: "w-20",
         celula: (t) => t.organizacao.sigla_3,
      },
      {
         label: "Tema",
         esqueleto: "w-20",
         celula: (t) => <Tema tenant={t} />,
      },
      {
         label: "Status",
         className: "w-36",
         esqueleto: "h-6 w-20",
         noCelular: true,
         celula: (t) => (
            <span className="flex items-center gap-2">
               <Switch
                  checked={t.active}
                  onCheckedChange={() => {
                     // Guarda no lugar de `disabled`: o foco não cai no `body`.
                     if (!edicao.isPending) alternar(t);
                  }}
                  aria-label={`Tenant ${t.organizacao.sigla.toUpperCase()} ativo`}
               />
               {t.active ? "Ativo" : "Inativo"}
            </span>
         ),
      },
      {
         label: "Registrado em",
         esqueleto: "w-20",
         celula: (t) => (
            <span className="tabular-nums">
               {formatDateFull(extractDate(t.created_at))}
            </span>
         ),
      },
   ];

   return (
      <ListaCadastro
         icon={FaSitemap}
         title="Tenants"
         nome="os tenants"
         termo={["tenant", "tenants"]}
         consulta={consulta}
         chave={(t) => t.organizacao_id}
         rotulo={(t) => t.organizacao.sigla.toUpperCase()}
         colunas={colunas}
         linha={(t) => (
            <>
               <Brasao sigla={t.organizacao.sigla} />
               <span className="min-w-0 flex-1 text-xs text-slate-600">
                  <span className="block text-sm font-semibold text-slate-800 uppercase">
                     {t.organizacao.sigla}
                  </span>
                  <span className="flex gap-2">
                     <span
                        className="truncate"
                        title={t.organizacao.sigla_3 ?? undefined}
                     >
                        {t.organizacao.sigla_3}
                     </span>
                     <Tema tenant={t} />
                  </span>
               </span>
            </>
         )}
         linhasNoCelular={2}
         novo="Registrar tenant"
         vazio={{
            title: "Nenhum tenant registrado",
            description:
               "Registre uma organização do diretório como cliente da plataforma.",
         }}
         janela={(tenant, onClose) =>
            tenant ? (
               <TenantModal tenant={tenant} onClose={onClose} />
            ) : (
               <TenantNovoModal
                  registrados={(consulta.data ?? []).map(
                     (t) => t.organizacao_id
                  )}
                  onClose={onClose}
               />
            )
         }
      />
   );
}
