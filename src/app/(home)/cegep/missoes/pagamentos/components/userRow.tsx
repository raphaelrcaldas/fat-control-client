"use client";
import { memo, useId, useRef, type MouseEvent, type RefObject } from "react";
import clsx from "clsx";
import { HiChevronRight } from "react-icons/hi";
import { PagamentoRecord } from "services/routes/cegep/financeiro";
import { formatNaiveDate, formatNaiveDateTime } from "utils/dateHandler";
import { realCurrency, umaCasa } from "utils/financeiro";
import { contar, plural } from "utils/plural";
import { TableCell, TableRow } from "@/components/ui/table";
import { SituacaoCustoAviso } from "../../../components/SituacaoCustoAviso";
import {
   getSituacaoConfig,
   nomeMilitar,
} from "../../registros/components/useSituacaoConfig";
import { CaixaNativa } from "./CaixaNativa";

interface UserRowProps {
   record: PagamentoRecord;
   checked: boolean;
   bloqueado: boolean;
   onSelect: (id: number, checked: boolean) => void;
   onShowDetail: (record: PagamentoRecord) => void;
}

/** Só a letra, na cor da situação; o nome dela vai no `title` e no leitor. */
const COR_SITUACAO: Record<string, string> = {
   c: "text-blue-700",
   d: "text-green-700",
   g: "text-orange-700",
};

const SEM_DESCRICAO = (
   <span className="text-slate-600 normal-case italic">Sem descrição</span>
);

/** Opaco nas colunas presas, que passam por cima das demais. */
const FUNDO_PRESO = "bg-white group-hover:bg-slate-50";

const BOTAO =
   "focus-visible:outline-primary-600 cursor-pointer rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2";

function identificar({ user_mis, missao }: PagamentoRecord) {
   const documento = `${missao.tipo_doc} ${missao.n_doc}`.toUpperCase();
   const posto = user_mis.p_g;
   const guerra = nomeMilitar(user_mis.user.nome_guerra);

   return {
      documento,
      /** "OM 12 de CP FULANO", para os nomes da caixa e do botão. */
      de: `${documento} de ${posto.toUpperCase()} ${guerra}`,
      militar: (
         <>
            <span className="uppercase">{posto}</span> {guerra}
         </>
      ),
      militarTitulo: `${posto} ${guerra}`.toUpperCase(),
      situacao: (
         <span
            className={clsx("font-bold", COR_SITUACAO[user_mis.sit])}
            title={getSituacaoConfig(user_mis.sit).label}
         >
            <span aria-hidden>{user_mis.sit.toUpperCase()}</span>
            <span className="sr-only">
               {getSituacaoConfig(user_mis.sit).label}
            </span>
         </span>
      ),
   };
}

/** O que o conteúdo fixo precisa: nada disto muda ao marcar. */
type PropsFixas = Pick<UserRowProps, "record" | "onShowDetail"> & {
   botaoRef: RefObject<HTMLButtonElement | null>;
};

const propsDoBotao = (
   { record, onShowDetail, botaoRef }: PropsFixas,
   de: string
) => ({
   ref: botaoRef,
   type: "button" as const,
   "aria-label": `Ver custo da ${de}`,
   title: "Ver custo",
   onClick: () => {
      botaoRef.current?.focus({ preventScroll: true });
      onShowDetail(record);
   },
});

/**
 * A linha inteira abre a janela de custo, pelo botão dela: o clique fora dele é
 * repassado, menos o da caixa de seleção e o de quem só selecionou um texto. O
 * botão recebe o foco, que volta a ele quando a janela fecha.
 */
function useAbrirCusto({ record, checked, bloqueado, onSelect }: UserRowProps) {
   const botaoRef = useRef<HTMLButtonElement>(null);
   const listaAbertaRef = useRef(false);
   const id = record.user_mis.id;

   return {
      botaoRef,
      caixa: (
         <CaixaNativa
            checked={checked}
            travada={bloqueado}
            onMarcar={(marcado) => onSelect(id, marcado)}
            aria-label={`Selecionar ${identificar(record).de}`}
         />
      ),
      // O clique que só fecha a lista de um filtro (ela sai no `mousedown`,
      // antes do clique) não abre o custo. A caixa segue marcando.
      guarda: {
         onPointerDownCapture: () => {
            listaAbertaRef.current =
               !!document.querySelector('[role="listbox"]');
         },
         onClickCapture: (e: MouseEvent) => {
            if (
               listaAbertaRef.current &&
               !(e.target as Element).closest("label")
            )
               e.stopPropagation();
            listaAbertaRef.current = false;
         },
      },
      abrir: (e: MouseEvent) => {
         const alvo = e.target as Element;
         if (alvo.closest("button,label,input")) return;
         if (window.getSelection()?.toString()) return;
         botaoRef.current?.click();
      },
   };
}

/**
 * As células que não mudam ao marcar, memorizadas: com mil linhas, o "todos"
 * redesenha só as caixas.
 */
const CelulasFixas = memo(function CelulasFixas(props: PropsFixas) {
   const { missao, user_mis } = props.record;
   const { documento, de, militar, militarTitulo, situacao } = identificar(
      props.record
   );

   return (
      <>
         <TableCell
            className={clsx(
               "sticky left-11 z-10 font-mono whitespace-nowrap shadow-[1px_0_0_var(--border)]",
               FUNDO_PRESO
            )}
         >
            <button
               {...propsDoBotao(props, de)}
               className={clsx(
                  BOTAO,
                  "min-h-6 scroll-mt-14 font-medium text-slate-900"
               )}
            >
               {documento}
            </button>
         </TableCell>
         <TableCell
            className="font-semibold whitespace-nowrap"
            title={militarTitulo}
         >
            <span className="text-slate-900">{militar}</span>
         </TableCell>
         <TableCell className="text-center">{situacao}</TableCell>
         <TableCell
            className="w-full max-w-0 min-w-24 truncate text-slate-700 uppercase"
            title={missao.desc || undefined}
         >
            {missao.desc || SEM_DESCRICAO}
         </TableCell>
         <TableCell className="text-center whitespace-nowrap">
            {formatNaiveDateTime(missao.afast)}
         </TableCell>
         <TableCell className="text-center whitespace-nowrap">
            {formatNaiveDateTime(missao.regres)}
         </TableCell>
         <TableCell className="text-right text-slate-900">
            {missao.dias}
         </TableCell>
         <TableCell className="text-right text-slate-900">
            <span className={clsx(user_mis.sit === "g" && "text-slate-500")}>
               {umaCasa(missao.diarias ?? 0)}
            </span>
         </TableCell>
         <TableCell className="text-right font-semibold whitespace-nowrap text-emerald-700">
            <SituacaoCustoAviso
               situacao={missao.situacao_custo}
               variant="icone"
               className="mr-1 align-text-bottom"
            />
            {realCurrency(missao.valor_total)}
         </TableCell>
         <TableCell className="pr-2 pl-0">
            <HiChevronRight aria-hidden className="size-4 text-slate-400" />
         </TableCell>
      </>
   );
});

export const UserRow = memo(function UserRow(props: UserRowProps) {
   const linha = useAbrirCusto(props);

   return (
      <TableRow
         {...linha.guarda}
         onClick={linha.abrir}
         className="group cursor-pointer hover:bg-slate-50"
      >
         <TableCell
            className={clsx(
               "sticky left-0 z-10 w-11 min-w-11 p-0",
               FUNDO_PRESO
            )}
         >
            {/* A célula inteira marca. */}
            <label className="flex h-10 w-full cursor-pointer scroll-mt-14 items-center justify-center">
               {linha.caixa}
            </label>
         </TableCell>
         <CelulasFixas
            record={props.record}
            onShowDetail={props.onShowDetail}
            botaoRef={linha.botaoRef}
         />
      </TableRow>
   );
});

/** O que o cartão mostra além da caixa, memorizado como em `CelulasFixas`. */
const CartaoFixo = memo(function CartaoFixo(props: PropsFixas) {
   const { missao, user_mis } = props.record;
   const { documento, de, militar, militarTitulo, situacao } = identificar(
      props.record
   );
   const diarias = missao.diarias ?? 0;
   const descricaoId = useId();

   return (
      <>
         <div className="min-w-0 flex-1 py-2.5">
            <div className="flex items-center justify-between gap-2">
               <span className="flex min-w-0 items-center gap-2">
                  <span
                     className="truncate font-semibold text-slate-900"
                     title={militarTitulo}
                  >
                     {militar}
                  </span>
                  {situacao}
               </span>
               <span className="font-bold whitespace-nowrap text-emerald-700">
                  <SituacaoCustoAviso
                     situacao={missao.situacao_custo}
                     variant="icone"
                     className="mr-1 align-text-bottom"
                  />
                  {realCurrency(missao.valor_total)}
               </span>
            </div>
            <button
               {...propsDoBotao(props, de)}
               // O nome do botão não traz a descrição, que se vê no cartão.
               aria-describedby={descricaoId}
               className={clsx(
                  BOTAO,
                  "mt-0.5 block min-h-6 w-full scroll-mt-24 truncate uppercase"
               )}
            >
               <span className="mr-2 font-semibold text-slate-900">
                  {documento}
               </span>
               <span id={descricaoId} className="text-slate-600">
                  {missao.desc || SEM_DESCRICAO}
               </span>
            </button>
            {/* Com letra grande as duas metades quebram em linhas, sem cortar. */}
            <div className="mt-0.5 flex flex-wrap justify-between gap-x-2 text-slate-600">
               <span className="whitespace-nowrap">
                  {formatNaiveDate(missao.afast)} a{" "}
                  {formatNaiveDate(missao.regres)}
               </span>
               <span className="whitespace-nowrap">
                  {contar(missao.dias, ["dia", "dias"])} ·{" "}
                  <span
                     className={clsx(user_mis.sit === "g" && "text-slate-500")}
                  >
                     {umaCasa(diarias)} {plural(diarias, ["diária", "diárias"])}
                  </span>
               </span>
            </div>
         </div>
         <HiChevronRight
            aria-hidden
            className="size-4 shrink-0 text-slate-400"
         />
      </>
   );
});

/** Abaixo de `md`: a linha da tabela em três linhas de texto. */
export const UserCard = memo(function UserCard(props: UserRowProps) {
   const linha = useAbrirCusto(props);

   return (
      <li
         {...linha.guarda}
         onClick={linha.abrir}
         className="flex cursor-pointer items-center gap-1 pr-3"
      >
         {/* A `<label>` ocupa a altura do item: a sobra em volta da caixa
             marca em vez de abrir a janela. */}
         <label className="flex cursor-pointer scroll-mt-24 items-center self-stretch pr-2 pl-3">
            {linha.caixa}
         </label>
         <CartaoFixo
            record={props.record}
            onShowDetail={props.onShowDetail}
            botaoRef={linha.botaoRef}
         />
      </li>
   );
});
