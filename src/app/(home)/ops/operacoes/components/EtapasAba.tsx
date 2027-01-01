"use client";

import { useRef, useState } from "react";
import { HiOutlineSearch, HiPlus, HiTrash } from "react-icons/hi";
import { TbRoute } from "react-icons/tb";

import { useToast } from "@/app/context/toast";
import { HeaderAction } from "@/components/header/HeaderAction";
import { EsqueletoLista } from "@/components/lista/EsqueletoLista";
import { ListFilters } from "@/components/lista/ListFilters";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { focarAba } from "@/components/ui/tabs";
import {
   useDesassociarEtapa,
   type useOperacaoEtapas,
} from "@/hooks/queries/useOperacoes";
import type { OperacaoEtapaRow } from "services/routes/ops/operacoes";
import { formatTime, isoDateToShort, minutesToTime } from "utils/dateHandler";
import { contar } from "utils/plural";
import { Consumo, ConsumoLinha } from "./Consumo";
import { RODAPE } from "./operacaoUi";

const COLUNAS = [
   "Data",
   "Origem",
   "Destino",
   "Dep",
   "Pso",
   "T. voo",
   "Anv",
   "Pax",
   "Carga (kg)",
   "Comb (L)",
   "Lub (L)",
   "Esforço",
];
const NUMERICAS = ["T. voo", "Pax", "Carga (kg)", "Comb (L)", "Lub (L)"];

const Rota = ({ e }: { e: OperacaoEtapaRow }) => (
   <>
      {e.origem} <span className="text-slate-400">→</span> {e.destino}
   </>
);

export interface FiltrosEtapas {
   busca: string;
   anv: string;
}

export function EtapasAba({
   opId,
   consulta,
   filtros,
   onFiltros,
   podeDesassociar,
   onAssociar,
}: {
   opId: number;
   consulta: ReturnType<typeof useOperacaoEtapas>;
   filtros: FiltrosEtapas;
   onFiltros: (filtros: FiltrosEtapas) => void;
   podeDesassociar: boolean;
   /** Ausente para quem não pode associar. */
   onAssociar?: () => void;
}) {
   const { data: etapas, isError, isFetching, error, refetch } = consulta;
   const desassociar = useDesassociarEtapa(opId);
   const { push } = useToast();
   const [alvo, setAlvo] = useState<OperacaoEtapaRow | null>(null);
   // A linha que tinha o foco vai sumir: ele volta para a aba.
   const removeu = useRef(false);

   const tentarDeNovo = () => {
      focarAba();
      refetch();
   };

   if (!etapas)
      return isError ? (
         <ErrorState
            embedded
            title="Não foi possível carregar as etapas"
            error={error}
            onRetry={tentarDeNovo}
            retrying={isFetching}
         />
      ) : (
         <div className="p-3 *:border-0 *:shadow-none">
            <EsqueletoLista
               nome="as etapas"
               colunas={COLUNAS}
               className="[--cell-px:--spacing(2)]"
            />
         </div>
      );

   const { busca } = filtros;
   const anvs = Array.from(new Set(etapas.map((e) => e.anv))).sort();
   // A opção pode sumir depois de gravar: sem ela, o filtro não vale.
   const anv = anvs.includes(filtros.anv) ? filtros.anv : "";
   const termo = busca.trim().toLowerCase();
   // A API manda da mais antiga para a mais nova; procura-se pela recente.
   const rows = etapas
      .filter(
         (e) =>
            (!anv || e.anv === anv) &&
            (!termo ||
               [e.origem, e.destino, e.anv].some((t) =>
                  t.toLowerCase().includes(termo)
               ))
      )
      .reverse();
   const total = contar(rows.length, ["etapa", "etapas"]);
   const limpar = () => onFiltros({ busca: "", anv: "" });

   async function confirmar() {
      try {
         await desassociar.mutateAsync(alvo.id);
         removeu.current = true;
         push({ message: "Etapa desassociada", type: "success" });
      } catch (err: unknown) {
         push({
            message: err instanceof Error ? err.message : "Erro ao desassociar",
            type: "error",
         });
      }
      setAlvo(null);
   }

   const excluir = (e: OperacaoEtapaRow) =>
      podeDesassociar && (
         <Button
            variant="outline"
            size="xs"
            className="w-8 px-0 text-red-700"
            title="Desassociar etapa"
            aria-label={`Desassociar etapa ${isoDateToShort(e.data)} ${e.origem} ${e.destino} ${formatTime(e.dep)}`}
            onClick={() => {
               removeu.current = false;
               setAlvo(e);
            }}
         >
            <HiTrash aria-hidden />
         </Button>
      );

   return (
      <>
         {isError && (
            <StaleNotice
               message="Não foi possível atualizar as etapas"
               onRetry={tentarDeNovo}
               retrying={isFetching}
               className="m-2"
            />
         )}
         <ListFilters
            busca={{
               label: "Buscar rota ou aeronave",
               placeholder: "Rota ou aeronave",
               value: busca,
               onChange: (valor) => onFiltros({ ...filtros, busca: valor }),
            }}
            chips={
               anv
                  ? [
                       {
                          key: "anv",
                          label: anv,
                          onRemove: () => onFiltros({ ...filtros, anv: "" }),
                       },
                    ]
                  : []
            }
            onClear={limpar}
            resultado={`Ver ${total}`}
            acao={
               onAssociar && (
                  <HeaderAction
                     icon={HiPlus}
                     label="Associar etapas"
                     onClick={onAssociar}
                  />
               )
            }
         >
            <div className="md:w-48">
               <NativeSelect
                  aria-label="Aeronave"
                  value={anv}
                  onChange={(e) =>
                     onFiltros({ ...filtros, anv: e.target.value })
                  }
               >
                  <option value="">Todas as aeronaves</option>
                  {anvs.map((a) => (
                     <option key={a} value={a}>
                        {a} ({etapas.filter((e) => e.anv === a).length})
                     </option>
                  ))}
               </NativeSelect>
            </div>
         </ListFilters>

         {etapas.length === 0 ? (
            <EmptyState
               embedded
               icon={TbRoute}
               title="Nenhuma etapa associada"
               description="Horas, esforço aéreo e pau de sebo vêm das etapas associadas."
            />
         ) : rows.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineSearch}
               title="Nenhuma etapa neste recorte"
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
                  {rows.map((e) => (
                     <li
                        key={e.id}
                        className="flex items-center gap-2 px-3.5 py-2 text-xs"
                     >
                        <div className="min-w-0 flex-1 space-y-0.5">
                           <p className="flex justify-between gap-2 font-bold text-slate-900">
                              <span className="truncate">
                                 <Rota e={e} />
                              </span>
                              <span className="tabular-nums">
                                 {minutesToTime(e.tvoo)}
                              </span>
                           </p>
                           <p className="flex justify-between gap-2 text-slate-500 tabular-nums">
                              <span
                                 className="truncate"
                                 title={e.esforco ?? undefined}
                              >
                                 {isoDateToShort(e.data)} · {formatTime(e.dep)}{" "}
                                 – {formatTime(e.arr)}
                                 {e.esforco && ` · ${e.esforco}`}
                              </span>
                              <span>{e.anv}</span>
                           </p>
                           <ConsumoLinha etapa={e} />
                        </div>
                        {excluir(e)}
                     </li>
                  ))}
               </ul>
               <Table
                  containerClassName="max-lg:hidden"
                  className="text-slate-700 [--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(2.5)]"
               >
                  <TableHeader>
                     <TableRow>
                        {COLUNAS.map((coluna) => (
                           <TableHead
                              key={coluna}
                              className={
                                 NUMERICAS.includes(coluna)
                                    ? "text-right"
                                    : undefined
                              }
                           >
                              {coluna}
                           </TableHead>
                        ))}
                        <TableHead>
                           <span className="sr-only">Ações</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {rows.map((e) => (
                        <TableRow key={e.id} className="tabular-nums">
                           <TableCell>{isoDateToShort(e.data)}</TableCell>
                           <TableCell className="font-bold text-slate-900">
                              {e.origem}
                           </TableCell>
                           <TableCell className="font-bold text-slate-900">
                              {e.destino}
                           </TableCell>
                           <TableCell>{formatTime(e.dep)}</TableCell>
                           <TableCell>{formatTime(e.arr)}</TableCell>
                           <TableCell className="text-right font-bold text-slate-900">
                              {minutesToTime(e.tvoo)}
                           </TableCell>
                           <TableCell>{e.anv}</TableCell>
                           {[e.pax, e.carga, e.comb, e.lub].map((valor, i) => (
                              <TableCell key={i} className="text-right">
                                 <Consumo valor={valor} />
                              </TableCell>
                           ))}
                           <TableCell className="w-full max-w-0">
                              {e.esforco ? (
                                 <span
                                    className="block truncate"
                                    title={e.esforco}
                                 >
                                    {e.esforco}
                                 </span>
                              ) : (
                                 <Consumo valor={null} />
                              )}
                           </TableCell>
                           <TableCell>{excluir(e)}</TableCell>
                        </TableRow>
                     ))}
                  </TableBody>
               </Table>
            </>
         )}
         {etapas.length > 0 && (
            <div className={RODAPE}>
               <span>{total}</span>
               <span>
                  Total{" "}
                  <b className="text-slate-900">
                     {minutesToTime(rows.reduce((soma, e) => soma + e.tvoo, 0))}
                  </b>
               </span>
            </div>
         )}

         <ConfirmModal
            show={alvo !== null}
            tone="default"
            title="Desassociar etapa"
            description={
               alvo && (
                  <>
                     {isoDateToShort(alvo.data)} · <Rota e={alvo} /> deixará de
                     fazer parte desta operação.
                  </>
               )
            }
            confirmButtonText="Desassociar"
            isLoading={desassociar.isPending}
            finalFocus={() =>
               removeu.current
                  ? document.querySelector<HTMLElement>(
                       '[role="tab"][aria-selected="true"]'
                    )
                  : true
            }
            onClose={() => setAlvo(null)}
            onConfirm={confirmar}
         />
      </>
   );
}
