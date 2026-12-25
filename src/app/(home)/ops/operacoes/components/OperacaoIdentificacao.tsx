"use client";

import clsx from "clsx";
import { TbPencil, TbTrash } from "react-icons/tb";
import { isoDateToShort, formatNaiveDate } from "@/../utils/dateHandler";
import { PermBased } from "../../../hooks/usePermBased";
import type { OperacaoDetail } from "services/routes/ops/operacoes";
import {
   STATUS_DOT,
   STATUS_LABEL,
   STATUS_TEXT,
   TIPO_LABEL,
} from "./operacaoUi";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";

interface Props {
   op: OperacaoDetail;
   onEdit: () => void;
   onDelete: () => void;
}

/**
 * Identificação da operação — o primeiro bloco do dossiê.
 *
 * Os quatro fatos ficam numa faixa de colunas fixas em vez de blocos com
 * ícone: a faixa lê como cabeçalho de documento, que é o que a tela é, e
 * economiza a altura que o ícone consumia antes do primeiro número.
 */
export function OperacaoIdentificacao({ op, onEdit, onDelete }: Props) {
   const numero = `Nº ${String(op.numero).padStart(3, "0")}`;

   return (
      <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
         <DetailHeader
            embedded
            backHref="/ops/operacoes"
            backLabel="Operações"
            eyebrow={`${TIPO_LABEL[op.tipo]} ${numero}`}
            eyebrowShort={numero}
            title={op.nome.toUpperCase()}
            badge={
               <span
                  className={clsx(
                     "inline-flex items-center gap-1 rounded-full bg-slate-50 px-1.5 text-[10px] font-semibold whitespace-nowrap ring-1 ring-slate-200 ring-inset",
                     STATUS_TEXT[op.status]
                  )}
               >
                  <span
                     aria-hidden
                     className={clsx(
                        "size-1.5 rounded-full",
                        STATUS_DOT[op.status]
                     )}
                  />
                  {STATUS_LABEL[op.status]}
               </span>
            }
         >
            <PermBased resource="ops.operacoes" requiredPerm="create">
               <HeaderAction
                  size="xs"
                  variant="outline"
                  icon={TbPencil}
                  label="Editar"
                  onClick={onEdit}
               />
            </PermBased>
            <PermBased resource="ops.operacoes" requiredPerm="delete">
               <HeaderAction
                  size="xs"
                  variant="outline"
                  icon={TbTrash}
                  iconClassName="text-red-700"
                  label="Excluir"
                  title="Excluir operação"
                  onClick={onDelete}
               />
            </PermBased>
         </DetailHeader>

         <dl className="grid grid-cols-2 border-t border-slate-200 bg-slate-50/70 md:grid-cols-4">
            <Fato rotulo="Período">
               {isoDateToShort(op.data_inicio)} → {isoDateToShort(op.data_fim)}{" "}
               <span className="font-normal whitespace-nowrap text-slate-500">
                  · {op.dias} {op.dias === 1 ? "dia" : "dias"}
               </span>
            </Fato>
            <Fato rotulo="Local">
               {op.cidade ? (
                  `${op.cidade.nome} — ${op.cidade.uf}`
               ) : (
                  <span className="font-normal text-slate-500 italic">
                     Não informado
                  </span>
               )}
            </Fato>
            <Fato rotulo="Documento">
               {op.documento_referencia ? (
                  <span className="font-mono">{op.documento_referencia}</span>
               ) : (
                  <span className="font-normal text-slate-500 italic">
                     Não informado
                  </span>
               )}
            </Fato>
            <Fato rotulo="Aberta em">
               <span className="font-normal text-slate-600">
                  {formatNaiveDate(op.created_at)}
               </span>
            </Fato>
         </dl>

         {op.obs && (
            <p className="max-w-[82ch] border-t border-slate-200 px-3.5 py-2.5 text-xs leading-relaxed break-words text-slate-600 sm:px-5">
               {op.obs}
            </p>
         )}
      </div>
   );
}

function Fato({
   rotulo,
   children,
}: {
   rotulo: string;
   children: React.ReactNode;
}) {
   return (
      <div className="min-w-0 border-slate-200 px-3.5 py-2 not-first:border-l max-md:nth-[n+3]:border-t max-md:nth-[odd]:border-l-0 sm:px-5">
         <dt className="font-mono text-[9px] font-bold tracking-[0.2em] text-slate-500 uppercase">
            {rotulo}
         </dt>
         <dd className="text-xs font-semibold break-words text-slate-800">
            {children}
         </dd>
      </div>
   );
}
