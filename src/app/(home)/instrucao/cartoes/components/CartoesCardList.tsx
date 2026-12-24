"use client";

import { memo } from "react";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import { DOC_FIELDS, STATUS_LABELS } from "../cartoes.config";
import { nivelDoDoc, piorStatus, verboDoCartao } from "../utils/listagem";
import { getStatusColors } from "../utils/statusColors";
import { usePermBased } from "../../../hooks/usePermBased";
import DocValidade from "./DocValidade";

// ========================================
// CartaoCard
// ========================================

const CartaoCard = memo(function CartaoCard({
   item,
   onClick,
   podeCriar,
   podeEditar,
}: {
   item: TripCartoesOut;
   onClick: (item: TripCartoesOut) => void;
   podeCriar: boolean;
   podeEditar: boolean;
}) {
   const status = piorStatus(item);
   const verbo = verboDoCartao(item.cartao !== null, podeCriar, podeEditar);

   // O nome acessível sai do conteúdo (verbo em `sr-only` + nome + os seis
   // documentos com status), e não de um `aria-label` que esconderia as datas
   // de quem usa leitor de tela no celular.
   return (
      <div
         role="button"
         tabIndex={0}
         aria-haspopup="dialog"
         onClick={() => onClick(item)}
         onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            // Espaço rola a página se o default não for barrado.
            e.preventDefault();
            onClick(item);
         }}
         className="flex cursor-pointer overflow-hidden rounded border border-slate-200 bg-white shadow-sm transition-colors hover:bg-gray-50"
      >
         <span
            className="w-1 shrink-0"
            style={{ backgroundColor: getStatusColors(status).dot }}
         >
            <span className="sr-only">{`Situação: ${STATUS_LABELS[status]}`}</span>
         </span>
         <div className="min-w-0 flex-1 space-y-1.5 px-2.5 py-1.5">
            <span
               className="block truncate text-xs font-semibold text-gray-900 uppercase"
               title={`${item.p_g} ${item.nome_guerra}`.toUpperCase()}
            >
               <span className="sr-only">{verbo} cartão de</span> {item.p_g}{" "}
               {item.nome_guerra}
            </span>
            {/* Grade 3×2 na ordem canônica (provas na 1ª linha, CVI e os
                idiomas na 2ª). Sigla em cima e data embaixo: numa linha só,
                "TAI S1 ● 12/03/27" não cabe no terço de 360px. */}
            <dl className="grid grid-cols-3 gap-x-2 gap-y-1.5">
               {DOC_FIELDS.map((doc) => (
                  <div key={doc.key} className="min-w-0">
                     {/* slate-500, não 400: o 400 reprova contraste AA. */}
                     <dt className="font-mono text-[10px] leading-none font-bold tracking-wide text-slate-500">
                        {doc.label}
                     </dt>
                     <dd className="mt-0.5 flex h-[18px] items-center">
                        <DocValidade
                           validade={doc.validade(item.cartao)}
                           nivel={nivelDoDoc(doc.key, item.cartao)}
                        />
                     </dd>
                  </div>
               ))}
            </dl>
         </div>
      </div>
   );
});

// ========================================
// CartoesCardList
// ========================================

interface CartoesCardListProps {
   data: TripCartoesOut[];
   onCardClick: (item: TripCartoesOut) => void;
   /** Estado vazio — o mesmo nó serve à tabela e aos cards. */
   empty: React.ReactNode;
}

export default function CartoesCardList({
   data,
   onCardClick,
   empty,
}: CartoesCardListProps) {
   // Booleanos e não o `hasPerm`: a função é nova a cada render e derrubaria
   // o `memo` dos cards.
   const { hasPerm } = usePermBased();
   const podeCriar = hasPerm("instrucao.cartoes", "create");
   const podeEditar = hasPerm("instrucao.cartoes", "update");

   if (data.length === 0) return <>{empty}</>;

   return (
      <div className="space-y-2 p-2">
         {data.map((item) => (
            <CartaoCard
               key={item.trip_id}
               item={item}
               onClick={onCardClick}
               podeCriar={podeCriar}
               podeEditar={podeEditar}
            />
         ))}
      </div>
   );
}
