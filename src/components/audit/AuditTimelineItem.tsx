"use client";

import type { ComponentProps, FC, ReactNode } from "react";
import clsx from "clsx";
import { formatDateTime } from "utils/dateHandler";

/**
 * Cor da bolinha por tipo de evento — verde nasce, amarelo muda, vermelho
 * morre. É o único elemento que se repete em toda a coluna, então percorrer a
 * trilha de cima a baixo já conta a história sem ler texto.
 */
const PONTO_POR_ACAO = {
   create: "bg-emerald-500",
   update: "bg-amber-500",
   delete: "bg-red-600",
} as const;

export type AuditTone = keyof typeof PONTO_POR_ACAO;

/**
 * A lista das trilhas de auditoria, com a linha que liga os eventos. A margem
 * guarda a metade da bolinha que fica à esquerda da linha: sem ela, o
 * contêiner com rolagem a corta. Medidas repetidas em `AuditTimelineSkeleton`.
 */
export function AuditTimeline({ children }: { children: ReactNode }) {
   return (
      <ol className="relative ml-1.5 border-l border-slate-300">{children}</ol>
   );
}

export interface AuditTimelineItemProps {
   /** Tom do evento: define a cor da bolinha (nasce, muda, morre). */
   tone: AuditTone;
   /**
    * O que aconteceu, já no gênero e no vocabulário do domínio — "Criada"
    * (a OM), "Criado" (o registro), "Cartão cadastrado". Por isso o rótulo
    * vem de fora: só a COR é compartilhada entre as trilhas.
    */
   label: string;
   /** ISO do evento; item sem data válida não é renderizado. */
   timestamp: string | null | undefined;
   user?: { p_g: string; nome_guerra: string } | null;
   /**
    * Ícone opcional ao lado do rótulo. Fica no título, e não na bolinha, que
    * teria de crescer e engordaria a lista.
    */
   icon?: FC<ComponentProps<"svg">>;
   /**
    * Mesmo autor e mesmo minuto do evento anterior: o cabeçalho sai da tela
    * mas fica no DOM — cada evento precisa se explicar sozinho para quem lê
    * por leitor de tela.
    */
   repeatsHeader?: boolean;
   /** O diff do domínio: cada trilha monta o seu. */
   children?: ReactNode;
}

/**
 * Um evento de uma trilha de auditoria. É a casca comum das quatro trilhas do
 * sistema (indisponibilidade, OM, comissionamento, missão e cartão de saúde):
 * bolinha colorida pelo tom, carimbo, "ação · autor" e o corpo do diff.
 *
 * Existe porque as cinco superfícies tinham a mesma casca copiada, e as cópias
 * já haviam divergido: comissionamento pintava toda ação de cinza, missão
 * pintava toda ação de vermelho — nenhuma distinguia criação de alteração, e o
 * vermelho fixo ainda brigava com a regra de reservar `red-*` a perigo.
 */
export function AuditTimelineItem({
   tone,
   label,
   timestamp,
   user,
   icon: Icon,
   repeatsHeader = false,
   children,
}: AuditTimelineItemProps) {
   const formatado = formatDateTime(timestamp);
   if (!formatado) return null;

   const autor = user ? `${user.p_g} ${user.nome_guerra}` : "Sistema";
   const titulo = `${label} · ${autor}`;

   return (
      <li className="mb-4 ml-4">
         <div
            aria-hidden
            className={clsx(
               "absolute -left-1.5 mt-1.5 size-3 rounded-full border border-white",
               PONTO_POR_ACAO[tone]
            )}
         />
         <div className={clsx(repeatsHeader && "sr-only")}>
            <time
               dateTime={timestamp ?? undefined}
               className="text-xs leading-none text-slate-500"
            >
               {formatado}
            </time>
            {/* Truncado com `title`: nome de guerra longo quebrava o
                cabeçalho em duas linhas e desalinhava a coluna de pontos. */}
            <h3
               className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-800 uppercase"
               title={titulo}
            >
               {Icon && <Icon aria-hidden className="h-4 w-4 shrink-0" />}
               <span className="truncate">{titulo}</span>
            </h3>
         </div>
         {children && (
            /* `max-w-4xl`: sem limite, o diff atravessa a largura inteira
               do container e a linha fica longa demais para o olho voltar
               ao começo. */
            <div className="max-w-4xl space-y-2 text-xs text-slate-600">
               {children}
            </div>
         )}
      </li>
   );
}
