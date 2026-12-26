import { HiPhotograph } from "react-icons/hi";
import type { StatusPassaporte } from "services/routes/inteligencia/passaportes";
import { Vazio } from "@/components/lista/Validade";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { getStatusPassaporte } from "../utils/statusPassaporte";

/** Número do documento. O ícone só aparece com imagem visível para quem lê: a
 *  falta dele não quer dizer "sem imagem". */
export function Numero({
   numero,
   url,
}: {
   numero?: string | null;
   url?: string | null;
}) {
   if (!numero) return <Vazio />;
   return (
      <span className="inline-flex max-w-24 items-center gap-1.5 font-medium text-slate-800 uppercase tabular-nums xl:max-w-40">
         <span className="truncate" title={numero}>
            {numero}
         </span>
         {url && (
            <HiPhotograph
               role="img"
               aria-label="Imagem anexada"
               className="size-3.5 shrink-0 text-slate-400"
            />
         )}
      </span>
   );
}

/** Onde está o passaporte. Militar sem registro não tem caderno: traço.
 *  Largura fixa: as etiquetas alinham de uma linha para a outra. */
export function Situacao({ status }: { status?: StatusPassaporte }) {
   if (!status) return <Vazio />;
   const { cor, icon: Icon, label } = getStatusPassaporte(status);
   return (
      <Badge
         className={cn(
            "w-28 shrink-0 justify-center border font-medium whitespace-nowrap",
            cor
         )}
      >
         <Icon aria-hidden className="size-3 shrink-0" />
         {label}
      </Badge>
   );
}
