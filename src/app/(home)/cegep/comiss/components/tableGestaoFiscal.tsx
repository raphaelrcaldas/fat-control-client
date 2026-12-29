import Link from "next/link";
import clsx from "clsx";
import { isoDateToString, isoStrToDate } from "@/../utils/dateHandler";
import { realCurrency } from "utils/financeiro";
import type { ComissList } from "services/routes/cegep/comiss";
import { Progress } from "@/components/ui/progress";
import type { SortConfig } from "@/components/ui/SortableTable";
import {
   SortableHead,
   Table,
   TableBody,
   TableCell,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { COR_BARRA, progressColor } from "../comissDerivacoes";
import { StatusComiss } from "./comissChips";
import { GestaoFiscalRowCard } from "./GestaoFiscalRowCard";
import { RECUO_CELULAS, TituloCurto } from "./tableComiss";

export type SortKeyFiscal =
   | "militar"
   | "data_ab"
   | "data_fc"
   | "valor_ab"
   | "valor_fc"
   | "impacto"
   | "status"
   | "completude";

// Impacto: parcela do valor que efetivamente recai sobre o ano fiscal exibido
// (abertura conta se abriu no ano; fechamento conta se fechou no ano).
export function computeImpacto(c: ComissList, ano: number): number {
   const anoAb = isoStrToDate(c.data_ab).getFullYear();
   const anoFc = c.data_fc ? isoStrToDate(c.data_fc).getFullYear() : null;
   return (
      (anoAb === ano ? c.valor_aj_ab : 0) + (anoFc === ano ? c.valor_aj_fc : 0)
   );
}

const COLUNAS: { key: SortKeyFiscal; nome: string; curto?: string }[] = [
   { key: "militar", nome: "Militar" },
   { key: "data_ab", nome: "Abertura", curto: "Abert." },
   { key: "data_fc", nome: "Fechamento", curto: "Fech." },
   { key: "valor_ab", nome: "Valor Ab." },
   { key: "valor_fc", nome: "Valor Fc." },
   { key: "impacto", nome: "Impacto" },
   { key: "status", nome: "Status" },
   { key: "completude", nome: "Completude", curto: "Compl." },
];

/** Cabeçalho da tabela e do skeleton. */
export function CabecalhoFiscal({
   sortConfig,
   onSort,
}: {
   sortConfig?: SortConfig<SortKeyFiscal>;
   onSort?: (key: SortKeyFiscal) => void;
}) {
   return (
      <TableHeader className="sticky -top-2 z-20 shadow-[0_1px_0_var(--border)]">
         <TableRow>
            {COLUNAS.map(({ key, nome, curto }) => (
               <SortableHead
                  key={key}
                  coluna={nome}
                  label={
                     curto ? <TituloCurto curto={curto} inteiro={nome} /> : nome
                  }
                  direction={
                     sortConfig?.key === key ? sortConfig.direction : null
                  }
                  onSort={() => onSort?.(key)}
                  // Sem a seta das colunas não ordenadas, para caber em 768.
                  className={clsx(
                     "bg-slate-50 [&_svg.text-gray-400]:hidden",
                     key !== "militar" && "text-center"
                  )}
               />
            ))}
         </TableRow>
      </TableHeader>
   );
}

const VAZIO = "Nenhum dado orçamentário registrado neste ano de exercício.";

export function TableGestaoFiscal({
   cmtos,
   ano,
   sortConfig,
   onSort,
}: {
   cmtos: ComissList[];
   ano: number;
   sortConfig: SortConfig<SortKeyFiscal>;
   onSort: (key: SortKeyFiscal) => void;
}) {
   return (
      <>
         {/* Mobile: as oito colunas pediam 949px num aparelho de 360px, e o
             impacto ficava atras do arrasto. */}
         <ul className="divide-y divide-slate-100 md:hidden">
            {cmtos.map((c) => (
               <li key={c.id}>
                  <GestaoFiscalRowCard
                     comiss={c}
                     ano={ano}
                     impacto={computeImpacto(c, ano)}
                  />
               </li>
            ))}
            {cmtos.length === 0 && (
               <li className="px-3 py-8 text-center text-xs text-slate-500">
                  {VAZIO}
               </li>
            )}
         </ul>

         <div className="hidden md:block">
            <Table
               className={RECUO_CELULAS}
               containerClassName="overflow-x-visible"
            >
               <CabecalhoFiscal sortConfig={sortConfig} onSort={onSort} />
               <TableBody className="divide-gray-200">
                  {cmtos.map((c) => (
                     <LinhaFiscal key={c.id} comiss={c} ano={ano} />
                  ))}
                  {cmtos.length === 0 && (
                     <TableRow>
                        <TableCell
                           colSpan={COLUNAS.length}
                           className="py-8 text-center text-slate-500"
                        >
                           {VAZIO}
                        </TableCell>
                     </TableRow>
                  )}
               </TableBody>
            </Table>
         </div>
      </>
   );
}

function LinhaFiscal({ comiss: c, ano }: { comiss: ComissList; ano: number }) {
   const anoAb = isoStrToDate(c.data_ab).getFullYear();
   const anoFc = c.data_fc ? isoStrToDate(c.data_fc).getFullYear() : null;
   const nome = `${c.user?.p_g ?? ""} ${c.user?.nome_guerra ?? ""}`.trim();
   // A ponta que NAO recai sobre o exercicio exibido recua por cor, nunca por
   // `opacity`, que derruba o contraste abaixo de AA.
   const corAb = anoAb === ano ? "text-slate-700" : "text-slate-500";
   const corFc = anoFc === ano ? "text-slate-700" : "text-slate-500";

   return (
      <TableRow className="relative even:bg-gray-50 hover:bg-gray-100">
         {/* Espinha: o comissionamento segue aberto no exercicio. */}
         <TableCell
            className={clsx(
               "border-l-4 font-medium text-gray-900",
               c.status === "aberto"
                  ? "border-l-emerald-500"
                  : "border-l-slate-300"
            )}
         >
            {/* O link cobre a linha inteira. */}
            <Link
               href={`/cegep/comiss/${c.id}`}
               className="focus-visible:after:outline-primary-600 scroll-mt-12 outline-none after:absolute after:inset-0 focus-visible:after:outline-[2px] focus-visible:after:-outline-offset-2 focus-visible:after:[outline-style:solid]"
            >
               <span
                  className="relative z-10 block max-w-33 truncate uppercase lg:max-w-40 xl:max-w-64"
                  title={nome.toUpperCase()}
               >
                  {nome}
               </span>
            </Link>
         </TableCell>
         <TableCell className="w-px text-center whitespace-nowrap">
            <span className={clsx("font-mono text-xs", corAb)}>
               {isoDateToString(c.data_ab)}
            </span>
         </TableCell>
         <TableCell className="w-px text-center whitespace-nowrap">
            <span className={clsx("font-mono text-xs", corFc)}>
               {c.data_fc ? isoDateToString(c.data_fc) : "—"}
            </span>
         </TableCell>
         <TableCell
            className={clsx(
               "w-px text-center whitespace-nowrap tabular-nums",
               corAb
            )}
         >
            {realCurrency(c.valor_aj_ab)}
         </TableCell>
         <TableCell
            className={clsx(
               "w-px text-center whitespace-nowrap tabular-nums",
               corFc
            )}
         >
            {c.valor_aj_fc > 0 ? realCurrency(c.valor_aj_fc) : "—"}
         </TableCell>
         <TableCell className="w-px text-center font-bold whitespace-nowrap text-slate-900 tabular-nums">
            {realCurrency(computeImpacto(c, ano))}
         </TableCell>
         <TableCell className="w-px text-center whitespace-nowrap">
            <StatusComiss status={c.status} />
         </TableCell>
         <TableCell className="w-px">
            {/* Abaixo de `xl`, so o percentual. */}
            <div className="flex items-center justify-center gap-2">
               <Progress
                  value={c.completude}
                  label={`Completude ${c.completude}%`}
                  barClassName={COR_BARRA[progressColor(c)]}
                  className="hidden w-20 xl:block"
               />
               <span className="w-9 shrink-0 text-right text-xs font-medium text-gray-600 tabular-nums">
                  {c.completude}%
               </span>
            </div>
         </TableCell>
      </TableRow>
   );
}
