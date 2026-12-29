"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { HiOutlineExternalLink } from "react-icons/hi";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { DERIVED_BARS } from "@/constants/ops/indisponibilidades";
import type { CrewIndisp } from "services/routes/indisps";
import type { RestricaoDerivada } from "services/routes/ops/restricoes";
import { descreverRestricao, origemDaRestricao } from "./derivadaDetalhe";

interface Props {
   trip: CrewIndisp;
   restricao: RestricaoDerivada;
   onClose: () => void;
}

/**
 * Ficha de uma faixa derivada.
 *
 * A faixa derivada não tem registro por trás — é calculada a cada leitura a
 * partir de outra fonte (a operação, o cartão de saúde, a data do último voo).
 * Por isso não abre o formulário: não há o que editar, e o que a pessoa precisa
 * é saber de onde aquilo veio e onde se resolve.
 *
 * São duas frases e um botão, de propósito. A versão anterior repetia o nome do
 * militar e a situação em campos que já estavam no título e na frase, e gastava
 * metade da grade com "não informado" e "em aberto" — três das quatro derivadas
 * têm alguma ponta indefinida.
 */
export function IndispDerivada({ trip, restricao, onClose }: Props) {
   const meta = DERIVED_BARS[restricao.codigo];
   const origem = origemDaRestricao(restricao);
   const nome = `${trip.user.p_g} ${trip.user.nome_guerra}`.toUpperCase();

   return (
      <Dialog open onOpenChange={onClose}>
         <DialogContent>
            <DialogHeader className="px-5 py-3.5">
               <DialogTitle className="sm:text-base">
                  {restricao.rotulo ?? meta.label}
               </DialogTitle>
               <DialogDescription>
                  <span className="uppercase">{trip.user.p_g}</span>{" "}
                  <span className="capitalize">{trip.user.nome_guerra}</span>
               </DialogDescription>
            </DialogHeader>

            <DialogBody className="space-y-2 px-5 py-4">
               <p className="text-xs leading-relaxed text-slate-700">
                  {descreverRestricao(restricao, nome)}
               </p>
               <p className="text-xs leading-relaxed text-slate-500">
                  {origem.comoResolver}
               </p>
            </DialogBody>

            <DialogFooter className="gap-2">
               <Button variant="outline" size="sm" onClick={onClose}>
                  Fechar
               </Button>
               {origem.href && (
                  <PermBased
                     resource={origem.resource}
                     requiredPerm={origem.perm}
                  >
                     <Link
                        href={origem.href}
                        className={buttonVariants({ size: "sm" })}
                     >
                        {origem.acao}
                        <HiOutlineExternalLink aria-hidden className="size-4" />
                     </Link>
                  </PermBased>
               )}
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
