"use client";

import { Fragment, useRef, useState } from "react";
import { HiOutlineSearch, HiPencil, HiPlus } from "react-icons/hi";
import { HiOutlineUserGroup } from "react-icons/hi2";

import { HeaderAction } from "@/components/header/HeaderAction";
import { EsqueletoLista } from "@/components/lista/EsqueletoLista";
import { ListFilters } from "@/components/lista/ListFilters";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { NativeSelect } from "@/components/ui/native-select";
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
import type { usePessoal } from "@/hooks/queries/useOperacoes";
import type {
   OperacaoDetail,
   OperacaoPessoalOut,
} from "services/routes/ops/operacoes";
import { nomeContem } from "@/utils/buscaNome";
import { isoDateToShort } from "utils/dateHandler";
import { contar, plural, type Termo } from "utils/plural";
import { SIT_VALUES } from "../schemas/operacaoSchema";
import { BarraPresenca } from "./BarraPresenca";
import { FUNC_BADGE, RODAPE, SIT_BADGE, SIT_LABEL } from "./operacaoUi";
import {
   agruparPessoal,
   compararLinhas,
   contarPorCirculo,
   diasFora,
   numerarPorMilitar,
   type LinhaPeriodo,
   type SortKey,
} from "./pessoalAgrupado";
import { nomeDoMilitar } from "@/components/busca/CampoMilitar";
import { PessoalFormModal } from "./PessoalFormModal";

const CIRCULOS: Record<string, Termo> = {
   of_gen: ["Oficial general", "Oficiais generais"],
   of_sup: ["Oficial superior", "Oficiais superiores"],
   of_int: ["Intermediário", "Intermediários"],
   of_sub: ["Subalterno", "Subalternos"],
   grad: ["Graduado", "Graduados"],
   praca: ["Praça", "Praças"],
};

const ORDENAVEIS: { key: SortKey; label: string }[] = [
   { key: "militar", label: "Militar" },
   { key: "periodo", label: "Período" },
   { key: "func", label: "Função" },
   { key: "sit", label: "Situação" },
];

const COLUNAS = [...ORDENAVEIS.map((c) => c.label), "Presença", "Dias"];

const periodo = (p: OperacaoPessoalOut) =>
   `${isoDateToShort(p.data_ingresso)} – ${isoDateToShort(p.data_regresso)}`;

const Etiquetas = ({ p }: { p: OperacaoPessoalOut }) => (
   <>
      <Badge className={FUNC_BADGE[p.func]}>{p.func}</Badge>
      <Badge className={SIT_BADGE[p.sit]}>{SIT_LABEL[p.sit]}</Badge>
   </>
);

/** "2 períodos · 3 dias fora", na primeira linha de quem tem mais de um. */
function Vinculos({
   linha: { militar, total },
   comTotal = false,
}: {
   linha: LinhaPeriodo;
   /** No celular não há a coluna Dias para levar o total do militar. */
   comTotal?: boolean;
}) {
   const fora = diasFora(militar.periodos).reduce((a, b) => a + b, 0);
   return (
      <span className="block font-medium text-amber-700">
         {total} períodos
         {comTotal && ` · ${contar(militar.diasTotal, ["dia", "dias"])}`}
         {fora > 0 && ` · ${contar(fora, ["dia", "dias"])} fora`}
      </span>
   );
}

export interface FiltrosEfetivo {
   busca: string;
   func: string;
   sit: string;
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
   // `{}` é a janela de associar.
   const [janela, setJanela] = useState<{
      editing?: OperacaoPessoalOut;
   } | null>(null);

   const removeu = useRef(false);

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

   const { busca, sit } = filtros;
   const funcoes = Array.from(new Set<string>(pessoal.map((p) => p.func)));
   // A opção pode sumir depois de gravar: sem ela, o filtro não vale.
   const func = funcoes.includes(filtros.func) ? filtros.func : "";
   const militares = agruparPessoal(pessoal);
   // O recorte é de períodos: filtrando a situação, quem a teve só num dos
   // vínculos aparece com a linha dele.
   const linhas = numerarPorMilitar(
      militares.flatMap((militar) =>
         militar.periodos
            .filter(
               (p) =>
                  (!func || p.func === func) &&
                  (!sit || p.sit === sit) &&
                  nomeContem(busca, `${p.user.p_g} ${p.user.nome_guerra}`)
            )
            .map((p) => ({ periodo: p, militar }))
      )
   ).sort((a, b) => compararLinhas(a, b, ordem.key, ordem.direction));

   const visiveis = new Set(linhas.map((l) => l.militar.userId)).size;
   const quantos =
      contar(visiveis, ["militar", "militares"]) +
      (linhas.length === visiveis
         ? ""
         : ` em ${contar(linhas.length, ["período", "períodos"])}`);
   const limpar = () => onFiltros({ busca: "", func: "", sit: "" });
   const direcao = (key: SortKey) =>
      ordem.key === key ? ordem.direction : null;

   const abrir = (editing?: OperacaoPessoalOut) => {
      removeu.current = false;
      setJanela({ editing });
   };
   const lapis = (p: OperacaoPessoalOut) =>
      (podeEditar || podeRemover) && (
         <Button
            variant="outline"
            size="xs"
            className="w-8 px-0"
            title={podeEditar ? "Editar período" : "Abrir período"}
            aria-label={`${podeEditar ? "Editar" : "Abrir"} ${nomeDoMilitar(p.user)}, ${periodo(p)}`}
            onClick={() => abrir(p)}
         >
            <HiPencil aria-hidden />
         </Button>
      );
   const selects = [
      {
         chave: "func",
         rotulo: "Função",
         todas: "Todas as funções",
         valor: func,
         opcoes: funcoes.map((f) => ({
            valor: f,
            nome: f,
            total: pessoal.filter((p) => p.func === f).length,
         })),
      },
      {
         chave: "sit",
         rotulo: "Situação",
         todas: "Todas as situações",
         valor: sit,
         opcoes: SIT_VALUES.map((s) => ({
            valor: s,
            nome: SIT_LABEL[s],
            total: pessoal.filter((p) => p.sit === s).length,
         })),
      },
   ];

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
         <ListFilters
            busca={{
               label: "Buscar militar",
               placeholder: "Buscar militar",
               value: busca,
               onChange: (valor) => onFiltros({ ...filtros, busca: valor }),
            }}
            chips={selects
               .filter((s) => s.valor)
               .map((s) => ({
                  key: s.chave,
                  label: s.opcoes.find((o) => o.valor === s.valor)?.nome,
                  onRemove: () => onFiltros({ ...filtros, [s.chave]: "" }),
               }))}
            onClear={limpar}
            resultado={`Ver ${contar(visiveis, ["militar", "militares"])}`}
            acao={
               podeAssociar && (
                  <HeaderAction
                     icon={HiPlus}
                     label="Associar militar"
                     onClick={() => abrir()}
                  />
               )
            }
         >
            {selects.map((s) => (
               <div key={s.chave} className="md:w-44">
                  <NativeSelect
                     aria-label={s.rotulo}
                     value={s.valor}
                     onChange={(e) =>
                        onFiltros({ ...filtros, [s.chave]: e.target.value })
                     }
                  >
                     <option value="">{s.todas}</option>
                     {s.opcoes.map((o) => (
                        <option key={o.valor} value={o.valor}>
                           {o.nome} ({o.total})
                        </option>
                     ))}
                  </NativeSelect>
               </div>
            ))}
         </ListFilters>

         {militares.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineUserGroup}
               title="Nenhum militar registrado"
               description="Associe quem participou para acompanhar o efetivo e os períodos de cada um."
            />
         ) : (
            <p className="border-b border-slate-200 px-3.5 py-2 text-xs text-slate-600">
               {contarPorCirculo(militares).map((c, i) => (
                  <Fragment key={c.circulo}>
                     {i > 0 && " · "}
                     <span className="whitespace-nowrap">
                        <b className="text-slate-900">{c.total}</b>{" "}
                        {plural(c.total, CIRCULOS[c.circulo])}
                     </span>
                  </Fragment>
               ))}
            </p>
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
                        limpar();
                     }}
                  >
                     Limpar filtros
                  </Button>
               }
            />
         ) : (
            <>
               <ul className="divide-y divide-slate-100 lg:hidden">
                  {linhas.map((l) => {
                     const { periodo: p, militar } = l;
                     const primeira = l.ordem === 1;
                     return (
                        <li
                           key={p.id}
                           className={`flex items-center gap-2 px-3.5 py-2 text-xs ${primeira ? "" : "border-l-2 border-l-slate-200"}`}
                        >
                           <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-center gap-1.5">
                                 <span
                                    title={nomeDoMilitar(p.user)}
                                    className={
                                       primeira
                                          ? "min-w-0 flex-1 truncate font-bold text-slate-900 uppercase"
                                          : "sr-only"
                                    }
                                 >
                                    {p.user.p_g} {p.user.nome_guerra}
                                 </span>
                                 {!primeira && <span className="flex-1" />}
                                 <Etiquetas p={p} />
                              </div>
                              {primeira && l.total > 1 && (
                                 <Vinculos linha={l} comTotal />
                              )}
                              <div className="flex items-center gap-2 text-slate-500 tabular-nums">
                                 <span>{periodo(p)}</span>
                                 <span className="min-w-0 flex-1">
                                    {primeira && (
                                       <BarraPresenca
                                          periodos={militar.periodos}
                                          opInicio={op.data_inicio}
                                          opFim={op.data_fim}
                                       />
                                    )}
                                 </span>
                                 <b className="text-slate-900">
                                    {contar(p.dias, ["dia", "dias"])}
                                 </b>
                              </div>
                           </div>
                           {lapis(p)}
                        </li>
                     );
                  })}
               </ul>
               <Table
                  containerClassName="max-lg:hidden"
                  className="text-slate-700 [--cell-px:--spacing(2)] xl:[--cell-px:--spacing(3.5)]"
               >
                  <TableHeader>
                     <TableRow>
                        {ORDENAVEIS.map(({ key, label }) => (
                           <SortableHead
                              key={key}
                              label={label}
                              direction={direcao(key)}
                              onSort={() => onOrdenar(key)}
                           />
                        ))}
                        <TableHead>Presença na operação</TableHead>
                        <SortableHead
                           label="Dias"
                           direction={direcao("dias")}
                           onSort={() => onOrdenar("dias")}
                           className="text-right"
                        />
                        <TableHead>
                           <span className="sr-only">Ações</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {linhas.map((l) => {
                        const { periodo: p, militar } = l;
                        const primeira = l.ordem === 1;
                        return (
                           <TableRow
                              key={p.id}
                              // Os períodos de um militar formam um bloco.
                              className={
                                 l.ordem < l.total ? "border-b-0!" : undefined
                              }
                           >
                              <TableCell className="w-1/4 max-w-0">
                                 <span
                                    title={nomeDoMilitar(p.user)}
                                    className={
                                       primeira
                                          ? "block truncate font-bold text-slate-900 uppercase"
                                          : "sr-only"
                                    }
                                 >
                                    {p.user.p_g} {p.user.nome_guerra}
                                    {!primeira &&
                                       `, período ${l.ordem} de ${l.total}`}
                                 </span>
                                 {primeira && l.total > 1 && (
                                    <Vinculos linha={l} />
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
                              <TableCell className="w-1/3 min-w-32">
                                 {primeira && (
                                    <BarraPresenca
                                       periodos={militar.periodos}
                                       opInicio={op.data_inicio}
                                       opFim={op.data_fim}
                                    />
                                 )}
                              </TableCell>
                              <TableCell className="text-right font-bold whitespace-nowrap text-slate-900 tabular-nums">
                                 {p.dias}
                                 {primeira && l.total > 1 && (
                                    <span className="block font-normal text-slate-500">
                                       {militar.diasTotal} no total
                                    </span>
                                 )}
                              </TableCell>
                              <TableCell>{lapis(p)}</TableCell>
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

         {janela && (
            <PessoalFormModal
               op={op}
               editing={janela.editing}
               podeGravar={janela.editing ? podeEditar : podeAssociar}
               podeRemover={podeRemover}
               onRemovido={() => (removeu.current = true)}
               onClose={() => {
                  setJanela(null);
                  // A linha do lápis ainda vai sumir: depois disso, o foco vai
                  // para a aba. `finalFocus` não serve: no navegador ele se
                  // perde quando a janela fecha pela confirmação de dentro.
                  if (removeu.current) setTimeout(() => focarAba());
               }}
            />
         )}
      </>
   );
}
