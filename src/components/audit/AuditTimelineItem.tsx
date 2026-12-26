import type { ComponentProps, FC, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatDateTime } from "utils/dateHandler";

/** Cor do ponto por tipo de evento: verde nasce, amarelo muda, vermelho morre. */
const PONTO_POR_ACAO = {
   create: "bg-emerald-500",
   update: "bg-amber-500",
   delete: "bg-red-600",
} as const;

export type AuditTone = keyof typeof PONTO_POR_ACAO;

/** Tom de uma ação da API; o que não cria nem exclui é alteração. */
export const auditTone = (action: string): AuditTone =>
   action === "create" || action === "delete" ? action : "update";

/** "25/12/2026 10:10" → "Hoje", "Ontem" ou a data. */
function rotuloDoDia(dia: string): string {
   const hoje = new Date();
   const ontem = new Date(hoje);
   ontem.setDate(hoje.getDate() - 1);
   const ehDia = (d: Date) => formatDateTime(d.toISOString())?.startsWith(dia);
   return ehDia(hoje) ? "Hoje" : ehDia(ontem) ? "Ontem" : dia;
}

/**
 * Trilha de auditoria agrupada por dia. Os eventos aparecem na ordem recebida,
 * que na API é do mais recente para o mais antigo; sem data válida, ficam de
 * fora. Medidas repetidas em `AuditTimelineSkeleton`.
 */
export function AuditTimeline<T extends { id: number; timestamp: string }>({
   events,
   children,
}: {
   events: T[];
   /** Desenha um evento; `anterior` é o que está logo acima dele. */
   children: (event: T, anterior?: T) => ReactNode;
}) {
   const dias: { dia: string; itens: ReactNode[] }[] = [];
   events.forEach((event, index) => {
      const dia = formatDateTime(event.timestamp)?.split(" ")[0];
      if (!dia) return;
      if (dias.at(-1)?.dia !== dia) dias.push({ dia, itens: [] });
      dias.at(-1)?.itens.push(children(event, events[index - 1]));
   });

   return (
      <div className="space-y-3 text-xs">
         {dias.map(({ dia, itens }) => (
            <div key={dia}>
               <p className="mb-1.5 font-semibold text-slate-500">
                  {rotuloDoDia(dia)}
               </p>
               {/* A margem guarda a metade do ponto que fica à esquerda da
                   linha: sem ela, o contêiner com rolagem a corta. */}
               <ol
                  aria-label={rotuloDoDia(dia)}
                  className="ml-1.5 space-y-3 border-l border-slate-300"
               >
                  {itens}
               </ol>
            </div>
         ))}
      </div>
   );
}

export interface AuditTimelineItemProps {
   tone: AuditTone;
   /** O que aconteceu, no gênero e no vocabulário do domínio ("Criada", a OM). */
   label: string;
   timestamp: string;
   user?: { p_g: string; nome_guerra: string } | null;
   icon?: FC<ComponentProps<"svg">>;
   /** Mesmo autor e minuto do evento de cima: o cabeçalho some da tela, mas
    *  continua para o leitor de tela. */
   repeatsHeader?: boolean;
   /** O que mudou, em `AuditChanges`. */
   children?: ReactNode;
}

/** Um evento da trilha: "Alterado por 2S FULANO", a hora e o que mudou. */
export function AuditTimelineItem({
   tone,
   label,
   timestamp,
   user,
   icon: Icon,
   repeatsHeader = false,
   children,
}: AuditTimelineItemProps) {
   const quando = formatDateTime(timestamp) ?? "";
   const autor = user
      ? `${user.p_g} ${user.nome_guerra}`.toUpperCase()
      : "Sistema";
   const titulo = `${label} por ${autor}`;

   return (
      <li className="relative pl-4">
         <span
            aria-hidden
            className={cn(
               "absolute top-0.5 -left-1.5 size-3 rounded-full border-2 border-white",
               PONTO_POR_ACAO[tone]
            )}
         />
         <div
            className={cn(
               "flex items-center gap-1.5",
               repeatsHeader && "sr-only"
            )}
         >
            {Icon && (
               <Icon aria-hidden className="size-4 shrink-0 text-slate-500" />
            )}
            <p className="min-w-0 truncate text-slate-600" title={titulo}>
               <span className="font-semibold text-slate-900">{label}</span> por{" "}
               {autor}
            </p>
            <time
               dateTime={timestamp}
               title={quando}
               className="ml-auto shrink-0 text-slate-500 tabular-nums"
            >
               {quando.split(" ")[1]}
            </time>
         </div>
         {children}
      </li>
   );
}
