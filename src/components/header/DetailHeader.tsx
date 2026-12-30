import type { ReactNode } from "react";
import clsx from "clsx";
import { Skeleton } from "@/components/ui/Skeleton";
import { BackButton } from "./BackButton";

export interface DetailHeaderProps {
   /** Lista a que a tela pertence, para o botão de voltar. */
   backHref: string;
   backLabel: string;
   onBack?: () => void;
   /** Nome do botão quando `onBack` leva a outro lugar que não a origem. */
   backTitle?: string;
   /** Linha pequena acima do título: a lista de origem ou o identificador. */
   eyebrow?: string;
   /** Versão da linha pequena para o celular. */
   eyebrowShort?: string;
   /** Sem título, mostra o lugar dele: serve de skeleton enquanto carrega. */
   title?: string;
   /** Vai dentro do `h1` no lugar do texto de `title` (ex.: nome editável).
    *  Trunca por conta própria. */
   titleSlot?: ReactNode;
   /** Controle secundário: ao lado das ações; no celular, desce para a linha
    *  de baixo. */
   secondary?: ReactNode;
   /** Título numa linha também no celular, quando já há linha de apoio. */
   tituloCurto?: boolean;
   /** Linha de apoio. `null` reserva o lugar enquanto carrega. */
   subtitle?: ReactNode;
   /** Situação do registro, ao lado da linha pequena (exige `eyebrow`). */
   badge?: ReactNode;
   /** Imagem antes do título (ex.: insígnia do posto). Some no celular, onde o
    *  espaço é do título. */
   media?: ReactNode;
   /** Dentro de um card que já tem moldura: só a linha divisória embaixo. */
   embedded?: boolean;
   /** Ações, à direita. */
   children?: ReactNode;
}

/**
 * Cabeçalho das telas que abrem de dentro de outra: voltar, título e ações.
 *
 * Sem `overflow-hidden`: o Popover do Flowbite não usa portal e, aberto daqui
 * (custo da missão), seria cortado na altura do cabeçalho.
 */
export function DetailHeader({
   backHref,
   backLabel,
   onBack,
   backTitle,
   eyebrow,
   eyebrowShort,
   title,
   titleSlot,
   secondary,
   tituloCurto = false,
   subtitle,
   badge,
   media,
   embedded = false,
   children,
}: DetailHeaderProps) {
   return (
      <header
         className={clsx(
            "relative flex min-h-14 shrink-0 items-center gap-2 border-slate-200 bg-white py-2.5 pr-3.5 pl-4.5",
            secondary && "flex-wrap sm:flex-nowrap",
            embedded ? "border-b" : "rounded border shadow-sm"
         )}
      >
         <span
            aria-hidden
            className={clsx(
               "bg-primary-600 absolute top-0 left-0 h-full w-1",
               !embedded && "rounded-l-[3px]"
            )}
         />
         <BackButton
            href={backHref}
            label={backLabel}
            onBack={onBack}
            backTitle={backTitle}
         />
         {media && (
            <div className="hidden shrink-0 sm:not-empty:block">{media}</div>
         )}
         <div className="min-w-0 flex-1">
            {eyebrow && (
               <div className="flex items-center gap-2">
                  <span className="text-primary-600 truncate font-mono text-[10px] font-bold tracking-[0.2em] uppercase sm:tracking-[0.3em]">
                     {eyebrowShort && (
                        <span className="sm:hidden">{eyebrowShort}</span>
                     )}
                     <span className={clsx(eyebrowShort && "hidden sm:inline")}>
                        {eyebrow}
                     </span>
                  </span>
                  {badge && <span className="flex shrink-0">{badge}</span>}
               </div>
            )}
            {title !== undefined ? (
               <h1
                  title={title}
                  className={clsx(
                     "text-base leading-tight font-extrabold tracking-tight text-slate-900 sm:text-lg",
                     titleSlot
                        ? "flex min-w-0"
                        : [
                             "wrap-break-word sm:line-clamp-1",
                             tituloCurto ? "line-clamp-1" : "line-clamp-2",
                          ]
                  )}
               >
                  {titleSlot ?? (title || "Sem título")}
               </h1>
            ) : (
               <Skeleton className="h-5 w-32 max-w-full sm:h-5.5 sm:w-44" />
            )}
            {subtitle && (
               <p
                  title={typeof subtitle === "string" ? subtitle : undefined}
                  className="truncate text-xs text-slate-500"
               >
                  {subtitle}
               </p>
            )}
            {subtitle === null && (
               <Skeleton className="mt-1 h-3 w-40 max-w-full" />
            )}
         </div>
         {secondary && (
            <div className="order-last basis-full pl-9 sm:order-none sm:mr-1 sm:basis-auto sm:pl-0">
               {secondary}
            </div>
         )}
         {children && (
            <div className="flex shrink-0 items-center gap-2">{children}</div>
         )}
      </header>
   );
}
