import { THEME_META, normalizeOrgTheme } from "@/lib/orgTheme";
import { cn } from "@/lib/utils";
import type { Tenant } from "services/routes/tenants";

/** Sigla exibida de uma organização: a do diretório, ou o próprio id quando a
 *  lista de tenants ainda não chegou (ou falhou). Sempre em caixa alta — vale
 *  também para `title`, que ignora o `uppercase` do CSS. */
export function tenantSigla(id: string, tenant: Tenant | undefined): string {
   return (tenant?.organizacao.sigla ?? id).toUpperCase();
}

/**
 * Identidade de tenant em contexto cross-tenant: ponto com o tema da org e sigla
 * em slate, nunca fundo colorido (branco sobre `*-500` reprova AA). Sem o tenant
 * carregado, o ponto sai neutro.
 */
export function TenantChip({
   id,
   tenant,
}: {
   id: string;
   tenant: Tenant | undefined;
}) {
   return (
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
         <span
            aria-hidden
            className={cn(
               "size-2 shrink-0 rounded-full",
               tenant
                  ? THEME_META[normalizeOrgTheme(tenant.tema)].swatch
                  : "bg-slate-300"
            )}
         />
         {tenantSigla(id, tenant)}
      </span>
   );
}
