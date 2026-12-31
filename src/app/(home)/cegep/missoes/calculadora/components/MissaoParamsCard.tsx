"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface MissaoParamsCardProps {
   acrecDesloc: boolean;
   setAcrecDesloc: (value: boolean) => void;
}

/**
 * Opções da missão na calculadora. Não há período (afast/regres): só as
 * datas de cada pernoite entram no cálculo. Resta o acréscimo de
 * deslocamento global, somado 1× por combinação (p_g, sit).
 */
export function MissaoParamsCard({
   acrecDesloc,
   setAcrecDesloc,
}: MissaoParamsCardProps) {
   return (
      <div className="rounded border border-slate-200 bg-white p-3 shadow-sm">
         <p className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Missão
         </p>

         <Label
            htmlFor="calc-acrec-desloc"
            className="flex min-h-[24px] cursor-pointer items-center gap-2 text-xs text-slate-700"
         >
            <Checkbox
               id="calc-acrec-desloc"
               checked={acrecDesloc}
               onCheckedChange={setAcrecDesloc}
            />
            Acréscimo de deslocamento da missão
         </Label>
      </div>
   );
}
