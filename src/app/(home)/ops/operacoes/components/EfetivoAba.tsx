"use client";

import { useRef, useState } from "react";
import { HiOutlineSearch, HiPencil, HiPlus } from "react-icons/hi";
import { HiOutlineUserGroup } from "react-icons/hi2";

import { nomeDoMilitar } from "@/components/busca/CampoMilitar";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ChipFiltro } from "@/components/lista/ChipFiltro";
import { EsqueletoLista } from "@/components/lista/EsqueletoLista";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import type { SortConfig } from "@/components/ui/SortableTable";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   SortableHead,
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { focarAba } from "@/components/ui/tabs";
import { useFaltantes, type usePessoal } from "@/hooks/queries/useOperacoes";
import { cn } from "@/lib/utils";
import type {
   OperacaoDetail,
   OperacaoPessoalOut,
} from "services/routes/ops/operacoes";
import { isoDateToShort } from "utils/dateHandler";
import { contar, plural, type Termo } from "utils/plural";
import { FUNC_VALUES, SIT_VALUES } from "../schemas/operacaoSchema";
import { AssociarMilitaresModal } from "./AssociarMilitaresModal";
import { BarraPresenca } from "./BarraPresenca";
import {
   FUNC_BADGE,
   FUNC_CHIP,
   RODAPE,
   SIT_BADGE,
   SIT_CHIP,
   SIT_LABEL,
} from "./operacaoUi";
import {
   agruparPessoal,
   compararLinhas,
   contarPorCirculo,
   diasFora,
   numerarPorMilitar,
   type LinhaPeriodo,
   type SortKey,
} from "./pessoalAgrupado";
import { PessoalFormModal } from "./PessoalFormModal";

/** Por extenso e, no celular, abreviado. */
const CIRCULOS: Record<string, { termo: Termo; curto: Termo }> = {
   of_gen: {
      termo: ["Oficial general", "Oficiais generais"],
      curto: ["Of. gen.", "Of. gen."],
   },
   of_sup: {
      termo: ["Of. superior", "Of. superiores"],
      curto: ["Of. sup.", "Of. sup."],
   },
   of_int: {
      termo: ["Intermediário", "Intermediários"],
      curto: ["Interm.", "Interm."],
   },
   of_sub: {
      termo: ["Subalterno", "Subalternos"],
      curto: ["Subalt.", "Subalt."],
   },
   grad: { termo: ["Graduado", "Graduados"], curto: ["Grad.", "Grad."] },
   praca: { termo: ["Praça", "Praças"], curto: ["Praça", "Praças"] },
};

const COLUNAS = [
   "Militar",
   "Período",
   "Função",
   "Situação",
   "Presença",
   "Dias",
];
/** Período, função, situação e dias, todas da mesma largura. */
const COLUNA = "w-24 xl:w-28";

const periodo = (p: OperacaoPessoalOut) =>
   `${isoDateToShort(p.data_ingresso)} – ${isoDateToShort(p.data_regresso)}`;

const Nome = ({ user }: { user: OperacaoPessoalOut["user"] }) => (
   <>
      <span className="uppercase">{user.p_g}</span>{" "}
      <span className="capitalize">{user.nome_guerra}</span>
   </>
);

/** "2 períodos · 3 dias fora", na primeira linha de quem tem mais de um. */
function vinculos(
   { militar, total }: LinhaPeriodo,
   /** No celular não há a coluna Dias para levar o total do militar. */
   comTotal = false
) {
   const fora = diasFora(militar.periodos).reduce((a, b) => a + b, 0);
   return [
      `${total} períodos`,
      comTotal && contar(militar.diasTotal, ["dia", "dias"]),
      fora > 0 && `${contar(fora, ["dia", "dias"])} fora`,
   ]
      .filter(Boolean)
      .join(" · ");
}

export interface FiltrosEfetivo {
   /** Funções desligadas. */
   funcsFora: string[];
   /** Situações desligadas. */
   sitsFora: string[];
}

export function EfetivoAba({
   op,
   consulta,
   filtros,
   onFiltros,
   ordem,
   onOrdenar,
   podeAssociar,
   podeEditar,
   podeRemover,
}: {
   op: OperacaoDetail;
   consulta: ReturnType<typeof usePessoal>;
   filtros: FiltrosEfetivo;
   onFiltros: (filtros: FiltrosEfetivo) => void;
   ordem: SortConfig<SortKey>;
   onOrdenar: (key: SortKey) => void;
   podeAssociar: boolean;
   podeEditar: boolean;
   podeRemover: boolean;
}) {
   const { data: pessoal, isError, isFetching, error, refetch } = consulta;
   const faltantes = useFaltantes(op.id, podeAssociar);
   const faltam = faltantes.data?.length ?? 0;
   // `{}` é a janela de associar.
   const [janela, setJanela] = useState<{
      editing?: OperacaoPessoalOut;
   } | null>(null);

   /** O que abriu a janela vai sair da tela. */
   const focoNaAba = useRef(false);

   const tentarDeNovo = () => {
      focarAba();
      refetch();
   };

   if (!pessoal)
      return isError ? (
         <ErrorState
            embedded
            title="Não foi possível carregar o efetivo"
            error={error}
            onRetry={tentarDeNovo}
            retrying={isFetching}
         />
      ) : (
         <div className="p-3 *:border-0 *:shadow-none">
            <EsqueletoLista nome="o efetivo" colunas={COLUNAS} />
         </div>
      );

   const { funcsFora, sitsFora } = filtros;
   const militares = agruparPessoal(pessoal);
   // O recorte é de períodos: filtrando a situação, quem a teve só num dos
   // vínculos aparece com a linha dele.
   const linhas = numerarPorMilitar(
      militares.flatMap((militar) =>
         militar.periodos
            .filter(
               (p) => !funcsFora.includes(p.func) && !sitsFora.includes(p.sit)
            )
            .map((p) => ({ periodo: p, militar }))
      )
   ).sort((a, b) => compararLinhas(a, b, ordem.key, ordem.direction));

   const visiveis = new Set(linhas.map((l) => l.militar.userId));
   const circulos = contarPorCirculo(
      militares.filter((m) => visiveis.has(m.userId))
   );
   const quantos =
      contar(visiveis.size, ["militar", "militares"]) +
      (linhas.length === visiveis.size
         ? ""
         : ` em ${contar(linhas.length, ["período", "períodos"])}`);
   const direcao = (key: SortKey) =>
      ordem.key === key ? ordem.direction : null;

   const abrir = (editing?: OperacaoPessoalOut) => {
      focoNaAba.current = false;
      setJanela({ editing });
   };
   const podeAbrir = podeEditar || podeRemover;
   const verbo = podeEditar ? "Editar" : "Abrir";
   // No celular, a linha inteira é o botão.
   const Cartao = podeAbrir ? "button" : "div";

   const grupos = [
      {
         rotulo: "Função",
         chave: "funcsFora" as const,
         opcoes: FUNC_VALUES.map((valor) => ({
            valor,
            nome: valor,
            cor: FUNC_CHIP[valor],
            total: pessoal.filter((p) => p.func === valor).length,
         })),
      },
      {
         rotulo: "Situação",
         chave: "sitsFora" as const,
         opcoes: SIT_VALUES.map((valor) => ({
            valor,
            nome: SIT_LABEL[valor],
            cor: SIT_CHIP[valor],
            total: pessoal.filter((p) => p.sit === valor).length,
         })),
      },
   ];

   const fechar = () => {
      setJanela(null);
      // A linha do lápis ainda vai sumir: depois disso, o foco vai para a aba.
      // `finalFocus` não serve: no navegador ele se perde quando a janela fecha
      // pela confirmação de dentro.
      if (focoNaAba.current) setTimeout(() => focarAba());
   };

   return (
      <>
         {isError && (
            <StaleNotice
               message="Não foi possível atualizar o efetivo"
               onRetry={tentarDeNovo}
               retrying={isFetching}
               className="m-2"
            />
         )}
         {faltantes.isError && (
            <StaleNotice
               message="Não foi possível conferir quem voou"
               onRetry={() => {
                  focarAba();
                  faltantes.refetch();
               }}
               retrying={faltantes.isFetching}
               className="m-2"
            />
         )}
         {militares.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineUserGroup}
               title="Nenhum militar registrado"
               description={
                  faltam > 0
                     ? `${contar(faltam, ["militar voou", "militares voaram"])} nesta operação.`
                     : undefined
               }
               action={
                  podeAssociar && (
                     <Button size="sm" onClick={() => abrir()}>
                        <HiPlus aria-hidden />
                        Associar militares
                     </Button>
                  )
               }
            />
         ) : (
            <>
               <div className="flex items-start gap-2 border-b border-slate-200 px-3 py-2.5">
                  <div className="flex min-w-0 flex-1 flex-wrap gap-x-4 gap-y-2">
                     {grupos.map(({ rotulo, chave, opcoes }) => (
                        <div
                           key={chave}
                           role="group"
                           aria-label={rotulo}
                           className="flex flex-wrap gap-1"
                        >
                           {opcoes
                              .filter((o) => o.total > 0)
                              .map((o) => (
                                 <ChipFiltro
                                    key={o.valor}
                                    ativo={!filtros[chave].includes(o.valor)}
                                    cor={o.cor}
                                    onClick={() => {
                                       const fora = filtros[chave];
                                       onFiltros({
                                          ...filtros,
                                          [chave]: fora.includes(o.valor)
                                             ? fora.filter((v) => v !== o.valor)
                                             : [...fora, o.valor],
                                       });
                                    }}
                                 >
                                    {o.nome}{" "}
                                    <span className="font-normal tabular-nums">
                                       {o.total}
                                    </span>
                                 </ChipFiltro>
                              ))}
                        </div>
                     ))}
                  </div>
                  {podeAssociar && (
                     <HeaderAction
                        icon={HiPlus}
                        label="Associar"
                        title="Associar militares"
                        onClick={() => abrir()}
                     />
                  )}
               </div>
               {podeAssociar && faltam > 0 && (
                  <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                     <p className="min-w-0 flex-1">
                        <b>{faltam}</b>{" "}
                        {plural(faltam, [
                           "militar voou e não está",
                           "militares voaram e não estão",
                        ])}{" "}
                        no efetivo.
                     </p>
                     <Button
                        variant="outline"
                        size="xs"
                        onClick={() => abrir()}
                     >
                        Ver quem
                     </Button>
                  </div>
               )}
               {circulos.length > 0 && (
                  <p className="truncate border-b border-slate-200 px-3.5 py-2 text-xs text-slate-600">
                     {circulos.map((c, i) => (
                        <span key={c.circulo}>
                           {i > 0 && " · "}
                           <b className="text-slate-900">{c.total}</b>{" "}
                           <span className="max-sm:sr-only">
                              {plural(c.total, CIRCULOS[c.circulo].termo)}
                           </span>
                           <span aria-hidden className="sm:hidden">
                              {plural(c.total, CIRCULOS[c.circulo].curto)}
                           </span>
                        </span>
                     ))}
                  </p>
               )}
            </>
         )}

         {militares.length === 0 ? null : linhas.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineSearch}
               title="Nenhum militar neste recorte"
               action={
                  <Button
                     variant="outline"
                     size="xs"
                     onClick={() => {
                        focarAba();
                        onFiltros({ funcsFora: [], sitsFora: [] });
                     }}
                  >
                     Limpar filtros
                  </Button>
               }
            />
         ) : (
            <>
               <ul className="divide-y divide-slate-200 lg:hidden">
                  {linhas.map((l) => {
                     const { periodo: p, militar } = l;
                     const primeira = l.ordem === 1;
                     return (
                        <li
                           key={p.id}
                           // Os períodos de um militar formam um bloco.
                           className={
                              l.ordem < l.total ? "border-b-0!" : undefined
                           }
                        >
                           <Cartao
                              {...(podeAbrir && {
                                 type: "button" as const,
                                 onClick: () => abrir(p),
                              })}
                              className={cn(
                                 "block w-full space-y-1 px-3.5 py-2 text-left text-xs",
                                 podeAbrir &&
                                    "focus-visible:outline-primary-600 focus-visible:outline-2 focus-visible:-outline-offset-2 active:bg-slate-100"
                              )}
                           >
                              {podeAbrir && (
                                 <span className="sr-only">{verbo} </span>
                              )}
                              <span className="flex items-center gap-1.5">
                                 <span
                                    title={nomeDoMilitar(p.user)}
                                    className="min-w-0 flex-1 truncate font-bold text-slate-900"
                                 >
                                    {primeira ? (
                                       <Nome user={p.user} />
                                    ) : (
                                       <>
                                          <span className="sr-only">
                                             {nomeDoMilitar(p.user)},{" "}
                                          </span>
                                          <span className="font-normal text-slate-500">
                                             {l.ordem}º período
                                          </span>
                                       </>
                                    )}
                                 </span>
                                 <Badge className={FUNC_BADGE[p.func]}>
                                    {p.func}
                                 </Badge>
                                 <Badge
                                    className={cn(
                                       "w-17 justify-center whitespace-nowrap",
                                       SIT_BADGE[p.sit]
                                    )}
                                 >
                                    {SIT_LABEL[p.sit]}
                                 </Badge>
                              </span>
                              <span className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center gap-2 text-slate-600 tabular-nums">
                                 <span className="whitespace-nowrap">
                                    {periodo(p)}
                                 </span>
                                 <span className="min-w-0">
                                    {primeira && (
                                       <BarraPresenca
                                          periodos={militar.periodos}
                                          opInicio={op.data_inicio}
                                          opFim={op.data_fim}
                                       />
                                    )}
                                 </span>
                                 <b className="text-right whitespace-nowrap text-slate-900">
                                    {contar(p.dias, ["dia", "dias"])}
                                 </b>
                              </span>
                              {primeira && l.total > 1 && (
                                 <span className="block truncate font-medium text-amber-700">
                                    {vinculos(l, true)}
                                 </span>
                              )}
                           </Cartao>
                        </li>
                     );
                  })}
               </ul>
               <Table
                  containerClassName="max-lg:hidden"
                  className="table-fixed text-center text-slate-700 [--cell-px:--spacing(1)] xl:[--cell-px:--spacing(2)]"
               >
                  <TableHeader>
                     <TableRow>
                        <SortableHead
                           label="Militar"
                           direction={direcao("militar")}
                           onSort={() => onOrdenar("militar")}
                           className="w-[22%] pl-3.5! text-left"
                        />
                        <SortableHead
                           label="Período"
                           direction={direcao("periodo")}
                           onSort={() => onOrdenar("periodo")}
                           className={COLUNA}
                        />
                        <SortableHead
                           label="Função"
                           direction={direcao("func")}
                           onSort={() => onOrdenar("func")}
                           className={COLUNA}
                        />
                        <SortableHead
                           label="Situação"
                           direction={direcao("sit")}
                           onSort={() => onOrdenar("sit")}
                           className={COLUNA}
                        />
                        <TableHead className="px-2!">
                           <span className="flex justify-between gap-1 tabular-nums">
                              <span className="font-normal text-slate-600">
                                 {isoDateToShort(op.data_inicio)}
                              </span>
                              <span className="truncate" title="Presença">
                                 Presença
                              </span>
                              <span className="font-normal text-slate-600">
                                 {isoDateToShort(op.data_fim)}
                              </span>
                           </span>
                        </TableHead>
                        <SortableHead
                           label="Dias"
                           direction={direcao("dias")}
                           onSort={() => onOrdenar("dias")}
                           className={COLUNA}
                        />
                        {podeAbrir && (
                           <TableHead className="w-12">
                              <span className="sr-only">Ações</span>
                           </TableHead>
                        )}
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {linhas.map((l) => {
                        const { periodo: p, militar } = l;
                        const primeira = l.ordem === 1;
                        const varios = primeira && l.total > 1;
                        return (
                           <TableRow
                              key={p.id}
                              className={cn(
                                 "h-9 hover:bg-gray-50 [&>td]:py-0",
                                 l.ordem < l.total && "border-b-0!"
                              )}
                           >
                              <TableCell
                                 className="truncate pl-3.5! text-left"
                                 title={
                                    nomeDoMilitar(p.user) +
                                    (varios ? ` · ${vinculos(l)}` : "")
                                 }
                              >
                                 {primeira ? (
                                    <b className="text-slate-900">
                                       <Nome user={p.user} />
                                    </b>
                                 ) : (
                                    <span className="sr-only">
                                       {nomeDoMilitar(p.user)}, período{" "}
                                       {l.ordem} de {l.total}
                                    </span>
                                 )}
                                 {varios && (
                                    <span className="ml-1.5 font-medium text-amber-700">
                                       {vinculos(l)}
                                    </span>
                                 )}
                              </TableCell>
                              <TableCell className="whitespace-nowrap tabular-nums">
                                 {periodo(p)}
                              </TableCell>
                              <TableCell>
                                 <Badge className={FUNC_BADGE[p.func]}>
                                    {p.func}
                                 </Badge>
                              </TableCell>
                              <TableCell>
                                 <Badge
                                    className={`whitespace-nowrap ${SIT_BADGE[p.sit]}`}
                                 >
                                    {SIT_LABEL[p.sit]}
                                 </Badge>
                              </TableCell>
                              <TableCell className="px-2!">
                                 {primeira && (
                                    <BarraPresenca
                                       periodos={militar.periodos}
                                       opInicio={op.data_inicio}
                                       opFim={op.data_fim}
                                    />
                                 )}
                              </TableCell>
                              <TableCell className="whitespace-nowrap tabular-nums">
                                 <b className="text-slate-900">{p.dias}</b>
                                 {varios && (
                                    <span className="text-slate-500">
                                       {" "}
                                       de {militar.diasTotal}
                                    </span>
                                 )}
                              </TableCell>
                              {podeAbrir && (
                                 <TableCell>
                                    <Button
                                       variant="outline"
                                       size="xs"
                                       className="w-8 px-0"
                                       title={`${verbo} período`}
                                       aria-label={`${verbo} ${nomeDoMilitar(p.user)}, ${periodo(p)}`}
                                       onClick={() => abrir(p)}
                                    >
                                       <HiPencil aria-hidden />
                                    </Button>
                                 </TableCell>
                              )}
                           </TableRow>
                        );
                     })}
                  </TableBody>
               </Table>
            </>
         )}
         {militares.length > 0 && (
            <div className={RODAPE}>
               <span>{quantos}</span>
               <span>
                  {/* Os dias são os do recorte, não o total de cada militar. */}
                  <b className="text-slate-900">
                     {linhas.reduce((soma, l) => soma + l.periodo.dias, 0)}
                  </b>{" "}
                  dias-militar
               </span>
            </div>
         )}

         {janela &&
            (janela.editing ? (
               <PessoalFormModal
                  op={op}
                  editing={janela.editing}
                  podeEditar={podeEditar}
                  podeRemover={podeRemover}
                  onRemovido={() => (focoNaAba.current = true)}
                  onClose={fechar}
               />
            ) : (
               <AssociarMilitaresModal
                  op={op}
                  onAssociado={() => (focoNaAba.current = true)}
                  onClose={fechar}
               />
            ))}
      </>
   );
}
