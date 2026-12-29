"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import type { IconType } from "react-icons";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface HeaderActionProps extends Omit<
   ComponentProps<typeof Button>,
   "children"
> {
   icon: IconType;
   label: string;
   /** Troca o ícone pelo spinner, sem mudar o rótulo se `busyLabel` faltar. */
   busy?: boolean;
   busyLabel?: string;
   iconClassName?: string;
   /** Contagem ao lado do rótulo, visível também no celular; zero some. */
   count?: number;
   /** Ação que é navegação: vira link. */
   href?: string;
}

/**
 * Ação de cabeçalho: ícone e rótulo; no celular, só o ícone, com o rótulo
 * ainda lido pelo leitor de tela. A principal da tela é cheia; as demais,
 * `variant="outline"`.
 */
export function HeaderAction({
   icon: Icon,
   label,
   busy = false,
   busyLabel = label,
   iconClassName,
   count = 0,
   variant,
   size = "sm",
   className,
   title,
   href,
   ...props
}: HeaderActionProps) {
   const texto = busy ? busyLabel : label;
   const classes = cn("font-semibold", className);
   const conteudo = (
      <>
         {busy ? (
            <Spinner />
         ) : (
            <Icon aria-hidden className={cn("size-4", iconClassName)} />
         )}
         <span className="sr-only sm:not-sr-only">{texto}</span>
         {count > 0 && <Badge>{count}</Badge>}
      </>
   );

   if (href) {
      return (
         <Link
            href={href}
            title={title ?? texto}
            aria-label={props["aria-label"]}
            className={buttonVariants({ variant, size, className: classes })}
         >
            {conteudo}
         </Link>
      );
   }

   return (
      <Button
         variant={variant}
         size={size}
         aria-busy={busy}
         title={title ?? texto}
         className={classes}
         {...props}
      >
         {conteudo}
      </Button>
   );
}
