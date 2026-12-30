"use client";

import Link from "next/link";
import clsx from "clsx";
import { HiExternalLink } from "react-icons/hi";
import { PagamentoRecord } from "services/routes/cegep/financeiro";
import { formatNaiveDateTime } from "utils/dateHandler";
import { realCurrency, umaCasa } from "utils/financeiro";
import { buttonVariants } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { SituacaoCustoAviso } from "../SituacaoCustoAviso";
import { MisPntsTable } from "./MisPntsTable";

interface UserMissionDetailModalProps {
   show: boolean;
   onClose: () => void;
   record: PagamentoRecord | null;
}

const SITUACOES = {
   g: {
      label: "Grat. Representação",
      className: "border-amber-200 bg-amber-50 text-amber-800",
   },
   d: {
      label: "Diária",
      className: "border-emerald-200 bg-emerald-50 text-emerald-800",
   },
   c: {
      label: "Comissionado",
      className: "border-cyan-200 bg-cyan-50 text-cyan-800",
   },
};

export function UserMissionDetailModal({
   show,
   onClose,
   record,
}: UserMissionDetailModalProps) {
   if (!record) return null;

   const { user_mis, missao } = record;
   const pnts = missao.pernoites || [];
   const situacao = SITUACOES[user_mis.sit] || SITUACOES.g;
   const semCusto = missao.situacao_custo === "estrutura_invalida";

   // A API não manda o acréscimo da sede: é o que sobra do total, em
   // centavos. Só vale se os pernoites listados somam os dias do total.
   const fecha =
      !semCusto &&
      pnts.every((p) => p.custo) &&
      pnts.reduce((soma, p) => soma + p.custo.dias, 0) === missao.dias;
   const sede = fecha
      ? pnts.reduce(
           (resto, p) => resto - Math.round(p.custo.subtotal * 100),
           Math.round(missao.valor_total * 100)
        ) / 100
      : NaN;

   const valor = (v: number, formatar: (v: number) => string) =>
      !semCusto && Number.isFinite(v) ? formatar(v) : "–";
   // Grat. representação não conta diárias: o total seria "0,0" ao lado das
   // parcelas de cada localidade.
   const grat = user_mis.sit === "g";
   const totais = [
      ["Dias", valor(missao.dias, String)],
      ...(grat ? [] : [["Diárias", valor(missao.diarias, umaCasa)]]),
      ["Desloc. da sede", sede >= 0 ? realCurrency(sede) : "–"],
   ];

   return (
      <Dialog open={show} onOpenChange={(aberto) => !aberto && onClose()}>
         <DialogContent size="4xl" className="overflow-hidden">
            <DialogHeader className="items-center p-3">
               <div className="flex items-center gap-2.5">
                  <div className="bg-primary flex size-11 shrink-0 flex-col items-center justify-center rounded-md text-xs leading-tight text-white uppercase">
                     {missao.tipo_doc}
                     <span className="text-sm font-bold">{missao.n_doc}</span>
                  </div>
                  <div className="min-w-0">
                     <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <DialogTitle className="text-sm font-bold uppercase sm:text-sm">
                           <span className="md:hidden">
                              {user_mis.user.posto?.short ?? user_mis.p_g}
                           </span>
                           <span className="hidden md:inline">
                              {user_mis.p_g}
                           </span>{" "}
                           {user_mis.user.nome_guerra}
                        </DialogTitle>
                        <span
                           className={clsx(
                              "rounded border px-2 text-xs font-semibold",
                              situacao.className
                           )}
                        >
                           {situacao.label}
                        </span>
                     </div>
                     {missao.desc && (
                        <p
                           className="truncate text-xs text-slate-500 uppercase"
                           title={missao.desc}
                        >
                           {missao.desc}
                        </p>
                     )}
                  </div>
               </div>
            </DialogHeader>

            <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 px-3 py-2 text-xs md:gap-x-6">
               {[
                  ["Afastamento", missao.afast],
                  ["Regresso", missao.regres],
               ].map(([rotulo, data]) => (
                  <div key={rotulo}>
                     <span className="block text-slate-500">{rotulo}</span>
                     <span className="text-slate-900 tabular-nums">
                        {formatNaiveDateTime(data)}
                     </span>
                  </div>
               ))}
               <PermBased resource="cegep.missoes" requiredPerm="view">
                  <Link
                     href={`/cegep/missoes/${missao.id}`}
                     className={buttonVariants({
                        variant: "outline",
                        size: "xs",
                        className: "ml-auto",
                     })}
                  >
                     <HiExternalLink aria-hidden />
                     Abrir missão
                  </Link>
               </PermBased>
            </div>

            <DialogBody className="p-0">
               <SituacaoCustoAviso
                  situacao={missao.situacao_custo}
                  className="m-3"
               />
               <MisPntsTable pernoites={pnts} semCusto={semCusto} />
            </DialogBody>

            <dl
               className={clsx(
                  "grid shrink-0 border-t border-slate-300 bg-slate-50 text-xs whitespace-nowrap tabular-nums",
                  grat
                     ? "grid-cols-[auto_auto_1fr] md:grid-cols-3"
                     : "grid-cols-[auto_auto_auto_1fr] md:grid-cols-4"
               )}
            >
               {totais.map(([rotulo, total]) => (
                  <div
                     key={rotulo}
                     className="border-r border-slate-200 px-3 py-2"
                  >
                     <dt className="text-slate-600">{rotulo}</dt>
                     <dd className="text-sm font-bold text-slate-900">
                        {total}
                     </dd>
                  </div>
               ))}
               <div className="bg-primary px-3 py-2 text-right text-white">
                  <dt>Valor total</dt>
                  <dd className="text-sm font-bold">
                     {valor(missao.valor_total, realCurrency)}
                  </dd>
               </div>
            </dl>
         </DialogContent>
      </Dialog>
   );
}
