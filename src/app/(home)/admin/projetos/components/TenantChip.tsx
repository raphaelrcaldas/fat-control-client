"use client";

import clsx from "clsx";
import type { Tenant } from "services/routes/tenants";
import { THEME_META, normalizeOrgTheme } from "@/lib/orgTheme";

/** Sigla exibida de uma organização: a do diretório, ou o próprio id quando a
 *  lista de tenants ainda não chegou (ou falhou). Sempre em caixa alta — vale
 *  também para `title`, que ignora o `uppercase` do CSS. */
export function tenantSigla(id: string, tenant: Tenant | undefined): string {
   return (tenant?.organizacao.sigla ?? id).toUpperCase();
}

interface TenantChipProps {
   id: string;
   tenant: Tenant | undefined;
   /** Some abaixo de `sm` (excedente da célula da tabela no celular). */
   soDesktop?: boolean;
   /** Esconde do leitor de tela: a sigla já é dita por outro texto (`sr-only`). */
   decorativo?: boolean;
}

/**
 * Identidade de tenant em contexto cross-tenant: dot com o tema da org + sigla
 * em slate, nunca fundo colorido (branco sobre `*-500` reprova AA). Sem o
 * tenant carregado, o dot sai neutro.
 */
export function TenantChip({
   id,
   tenant,
   soDesktop = false,
   decorativo = false,
}: TenantChipProps) {
   const swatch = tenant
      ? THEME_META[normalizeOrgTheme(tenant.tema)].swatch
      : "bg-slate-300";
   return (
      <span
         aria-hidden={decorativo || undefined}
         className={clsx(
            "shrink-0 items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-700",
            soDesktop ? "hidden sm:inline-flex" : "inline-flex"
         )}
      >
         <span
            aria-hidden
            className={clsx("size-2 shrink-0 rounded-full", swatch)}
         />
         {tenantSigla(id, tenant)}
      </span>
   );
}
