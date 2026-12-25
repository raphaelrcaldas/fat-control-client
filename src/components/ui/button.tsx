import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

// O anel de foco usa o 700 do tema (`primary`), e não `ring`: o 500 fica abaixo
// de 3:1 sobre branco em amber, teal e emerald. O offset o separa do botão.
const variantes = cva(
   "inline-flex shrink-0 items-center justify-center rounded-md font-medium whitespace-nowrap focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-wait [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'],[class*='h-'])]:size-4",
   {
      variants: {
         variant: {
            default: "bg-primary text-primary-foreground hover:bg-primary-800",
            outline:
               "border border-input bg-background text-foreground hover:bg-muted",
            ghost: "text-muted-foreground hover:bg-accent hover:text-foreground",
            "destructive-solid":
               "bg-destructive text-destructive-foreground hover:bg-red-800 focus-visible:ring-destructive",
         },
         // Altura igual no celular e no desktop (`docs/ai/rules/frontend.md`).
         size: {
            xs: "h-8 gap-1.5 px-3 text-xs",
            sm: "h-9 gap-2 px-3 text-xs",
            default: "h-10 gap-2 px-5 text-sm",
            icon: "size-9",
         },
      },
      defaultVariants: {
         variant: "default",
         size: "default",
      },
   }
);

/** Classes já mescladas. Link com cara de botão é
 *  `<Link className={buttonVariants(…)}>`, nunca `<Button render={<Link />}>`:
 *  o Base UI põe `role="button"` no `<a>`. */
function buttonVariants(...args: Parameters<typeof variantes>) {
   return cn(variantes(...args));
}

/** `type="button"` por padrão: botão de envio precisa de `type="submit"`.
 *
 *  Com `disabled` e `aria-busy` (enviando) o botão ignora clique e Enter, mas
 *  mantém o foco: quem enviou pelo teclado continua na janela. */
function Button({
   className,
   variant,
   size,
   ...props
}: Omit<ButtonPrimitive.Props, "className"> &
   VariantProps<typeof variantes> & { className?: string }) {
   return (
      <ButtonPrimitive
         data-slot="button"
         className={buttonVariants({ variant, size, className })}
         focusableWhenDisabled={Boolean(props["aria-busy"])}
         {...props}
      />
   );
}

export { Button, buttonVariants };
