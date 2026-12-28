import { useRef, type ComponentProps } from "react";
import { Textarea } from "@/components/ui/textarea";

/** Textarea com a numeração das linhas, que rola junto. */
export function LineNumberedTextarea({
   value,
   ...props
}: ComponentProps<"textarea"> & { value: string }) {
   const gutterRef = useRef<HTMLDivElement>(null);

   return (
      <div className="border-input focus-within:border-primary focus-within:ring-primary flex h-44 max-h-[40dvh] overflow-hidden rounded border focus-within:ring-1">
         <div
            ref={gutterRef}
            aria-hidden
            // O recuo de baixo cobre a barra de rolagem lateral do campo.
            className="overflow-hidden bg-slate-100 pt-2 pb-7 text-right font-mono text-xs/5 text-slate-500 select-none"
         >
            {value.split("\n").map((_, i) => (
               <div key={i} className="px-2">
                  {i + 1}
               </div>
            ))}
         </div>
         <Textarea
            wrap="off"
            value={value}
            onScroll={(e) => {
               gutterRef.current.scrollTop = e.currentTarget.scrollTop;
            }}
            className="h-full flex-1 resize-none rounded-none border-0 font-mono text-xs/5 focus:ring-0"
            {...props}
         />
      </div>
   );
}
