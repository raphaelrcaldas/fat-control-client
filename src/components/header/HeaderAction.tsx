"use client";

import Link from "next/link";
import { Badge, Button, Spinner, type ButtonProps } from "flowbite-react";
import type { IconType } from "react-icons";
import clsx from "clsx";

interface HeaderActionProps extends Omit<ButtonProps, "children" | "href"> {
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
 * ainda lido pelo leitor de tela.
 */
export function HeaderAction({
   icon: Icon,
   label,
   busy = false,
   busyLabel = label,
   iconClassName,
   count = 0,
   color = "primary",
   size = "sm",
   className,
   title,
   href,
   ...props
}: HeaderActionProps) {
   const texto = busy ? busyLabel : label;

   return (
      <Button
         color={color}
         size={size}
         aria-busy={busy}
         title={title ?? texto}
         className={clsx("text-xs font-semibold whitespace-nowrap", className)}
         {...props}
         {...(href ? { as: Link, href } : {})}
      >
         {busy ? (
            <Spinner
               aria-hidden
               size="sm"
               color={color === "primary" ? "white" : "primary"}
               className="sm:mr-2"
            />
         ) : (
            <Icon
               aria-hidden
               className={clsx("size-4 sm:mr-2", iconClassName)}
            />
         )}
         <span className="sr-only sm:not-sr-only">{texto}</span>
         {count > 0 && (
            <Badge color="primary" size="sm" className="ml-2">
               {count}
            </Badge>
         )}
      </Button>
   );
}
