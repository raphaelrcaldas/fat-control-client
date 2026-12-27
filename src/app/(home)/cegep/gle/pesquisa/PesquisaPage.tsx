"use client";

import clsx from "clsx";
import { HiChevronDown, HiSearch } from "react-icons/hi";
import { HiOutlineInformationCircle } from "react-icons/hi2";
import { TbMapPin } from "react-icons/tb";

import { DateFilterInput } from "@/components/DateFilterInput";
import { ListFilters } from "@/components/lista/ListFilters";
import { Button } from "@/components/ui/button";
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
import type { useLocalidades } from "@/hooks/queries/useGle";
import { GRUPO_A, GRUPO_B, grupoLetra } from "services/routes/cegep/gle";
import type {
   LocalidadeTocada,
   MissaoComLocEsp,
} from "services/routes/cegep/glePesquisa";
import { isoDateToString } from "utils/dateHandler";
import { contar } from "utils/plural";

import { EsqueletoLista } from "@/components/lista/EsqueletoLista";
import { focarAba } from "@/components/ui/tabs";
import { GrupoBadge } from "../components/GrupoBadge";
import type { usePesquisa } from "./usePesquisa";

export function PesquisaPage({
   pesquisa,
   localidades,
   onIrParaLocalidades,
}: {
   pesquisa: ReturnType<typeof usePesquisa>;
   localidades: ReturnType<typeof useLocalidades>;
   onIrParaLocalidades: () => void;
}) {
   const {
      data,
      isError,
      isFetching,
      isPlaceholderData,
      error,
      refetch,
      podeConsultar,
      padrao,
      daUrl,
      exibido,
      escolher,
      gravarData,
      tirarFiltro,
      abertas,
      setAbertas,
      temFiltro,
   } = pesquisa;
   const alternar = (id: number) =>
      setAbertas((ids) =>
         ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]
      );

   const nomeDoLocal = (id: string) => {
      const loc = localidades.data?.find((l) => String(l.id) === id);
      return loc && `${loc.cidade.nome} - ${loc.cidade.uf}`;
   };
   const chips = (
      [
         ["ini", `De ${isoDateToString(exibido.ini)}`],
         ["fim", `Até ${isoDateToString(exibido.fim)}`],
         ["grupo", `Grupo ${grupoLetra(Number(exibido.grupo))}`],
         ["local", nomeDoLocal(exibido.local) ?? "Localidade"],
      ] as const
   )
      .filter(([chave]) => exibido[chave] !== padrao[chave])
      .map(([key, label]) => ({
         key,
         label,
         onRemove: () => tirarFiltro(key),
      }));

   // A lista vazia do filtro anterior não diz nada sobre o filtro novo.
   const carregando = !data || (isPlaceholderData && data.missoes.length === 0);
   const missoes = data?.missoes ?? [];

   return (
      <div className="space-y-2 pt-2">
         <ListFilters
            className="border-0 p-0"
            // A 320px os dois campos não cabem lado a lado: o segundo desce.
            antes={
               <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <label className="min-w-25 flex-1 md:w-34 md:flex-none">
                     <span className="sr-only">De</span>
                     <DateFilterInput
                        id="gle-de"
                        value={exibido.ini}
                        // Limites pela URL: pelo exibido mudariam no meio do
                        // clique que troca de campo.
                        max={daUrl.fim}
                        onCommit={(v) => gravarData("ini", v)}
                     />
                  </label>
                  <span aria-hidden className="max-[379px]:hidden">
                     até
                  </span>
                  <label className="min-w-25 flex-1 md:w-34 md:flex-none">
                     <span className="sr-only">Até</span>
                     <DateFilterInput
                        id="gle-ate"
                        value={exibido.fim}
                        min={daUrl.ini}
                        onCommit={(v) => gravarData("fim", v)}
                     />
                  </label>
               </div>
            }
            chips={chips}
            onClear={() => escolher(padrao)}
            resultado={
               carregando || isFetching
                  ? "Ver missões"
                  : `Ver ${contar(missoes.length, ["missão", "missões"])}`
            }
         >
            <div className="md:w-40">
               <NativeSelect
                  aria-label="Grupo"
                  value={exibido.grupo}
                  onChange={(e) =>
                     escolher({ ...exibido, grupo: e.target.value })
                  }
               >
                  <option value="">Todos os grupos</option>
                  <option value={GRUPO_A}>Grupo A</option>
                  <option value={GRUPO_B}>Grupo B</option>
               </NativeSelect>
            </div>
            <div className="md:w-56">
               <NativeSelect
                  aria-label="Localidade"
                  value={exibido.local}
                  disabled={localidades.isLoading}
                  onChange={(e) =>
                     escolher({ ...exibido, local: e.target.value })
                  }
               >
                  <option value="">Todas as localidades</option>
                  {localidades.data?.map((loc) => (
                     <option key={loc.id} value={loc.id}>
                        {loc.cidade.nome} - {loc.cidade.uf}
                     </option>
                  ))}
               </NativeSelect>
            </div>
         </ListFilters>

         {/* Sem a lista, o seletor só tem "Todas": diz por quê. */}
         {localidades.isError && !localidades.data && (
            <StaleNotice
               role="alert"
               message="Não foi possível carregar as localidades do filtro"
               onRetry={localidades.refetch}
               retrying={localidades.isFetching}
            />
         )}

         {/* Resultado vazio pode ser localidade que falta no cadastro: a
             ressalva é permanente e aponta para onde resolver. */}
         <p className="flex gap-1.5 text-xs text-slate-600">
            <HiOutlineInformationCircle
               aria-hidden
               className="size-4 shrink-0 text-slate-500"
            />
            <span>
               Só entram as localidades cadastradas. Faltou alguma missão?
               Confira em{" "}
               <button
                  type="button"
                  onClick={onIrParaLocalidades}
                  className="text-primary-700 hover:text-primary-800 min-h-[24px] font-semibold underline underline-offset-2"
               >
                  Localidades
               </button>
               .
            </span>
         </p>

         {!podeConsultar ? (
            <EmptyState
               icon={HiSearch}
               title="Consulta indisponível"
               description="A pesquisa cruza as etapas de voo registradas, e você não tem permissão para consultá-las. Peça acesso a “Etapas” em Estatística."
            />
         ) : isError && !data ? (
            <ErrorState
               title="Não foi possível pesquisar"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : carregando ? (
            <EsqueletoLista
               nome="as missões"
               colunas={["Missão", "Período", "Localidades", "Etapas"]}
            />
         ) : (
            <>
               {isError && (
                  <StaleNotice
                     message="Não foi possível atualizar o resultado"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               {missoes.length === 0 ? (
                  <EmptyState
                     icon={TbMapPin}
                     title="Nenhuma missão passou por localidade especial"
                     description={
                        temFiltro
                           ? "Nenhuma missão no período ou na localidade escolhida. Ajuste os filtros — ou confira se a localidade está cadastrada."
                           : "Quando uma etapa decolar de ou pousar numa localidade especial cadastrada, a missão aparece aqui."
                     }
                     action={
                        temFiltro && (
                           <Button
                              variant="outline"
                              size="xs"
                              onClick={() => {
                                 escolher(padrao);
                                 focarAba();
                              }}
                           >
                              Limpar filtros
                           </Button>
                        )
                     }
                  />
               ) : (
                  <div
                     className={clsx(
                        "overflow-clip rounded border border-slate-200 bg-white shadow-sm transition-opacity",
                        isFetching && "opacity-50"
                     )}
                  >
                     <ul className="divide-y divide-slate-100 md:hidden">
                        {missoes.map((missao) => {
                           const aberta = abertas.includes(missao.missao_id);
                           return (
                              <li key={missao.missao_id}>
                                 <button
                                    type="button"
                                    aria-expanded={aberta}
                                    onClick={() => alternar(missao.missao_id)}
                                    className="focus-visible:ring-primary block w-full space-y-1.5 px-3.5 py-2.5 text-left text-xs outline-hidden focus-visible:ring-2 focus-visible:ring-inset active:bg-slate-50"
                                 >
                                    <span className="flex items-baseline gap-2">
                                       <Om titulo={missao.titulo} />
                                       <span className="flex-1 text-slate-600">
                                          {periodo(missao)}
                                       </span>
                                       <Contagem
                                          missao={missao}
                                          aberta={aberta}
                                       />
                                    </span>
                                    <Locais locais={missao.localidades} />
                                 </button>
                                 {aberta && <Etapas missao={missao} />}
                              </li>
                           );
                        })}
                     </ul>
                     <Table
                        containerClassName="max-md:hidden"
                        className="[--cell-px:--spacing(3.5)]"
                     >
                        <TableHeader>
                           <TableRow>
                              <TableHead>Missão</TableHead>
                              <TableHead>Período</TableHead>
                              <TableHead>Localidades</TableHead>
                              <TableHead className="text-right">
                                 Etapas
                              </TableHead>
                           </TableRow>
                        </TableHeader>
                        {missoes.map((missao) => {
                           const aberta = abertas.includes(missao.missao_id);
                           return (
                              <TableBody
                                 key={missao.missao_id}
                                 className="border-border border-t"
                              >
                                 <TableRow
                                    onClick={(e) => {
                                       if (
                                          (e.target as Element).closest(
                                             "button"
                                          ) ||
                                          window.getSelection()?.toString()
                                       )
                                          return;
                                       alternar(missao.missao_id);
                                    }}
                                    className="cursor-pointer hover:bg-gray-50"
                                 >
                                    <TableCell className="whitespace-nowrap">
                                       <Om titulo={missao.titulo} />
                                    </TableCell>
                                    <TableCell className="whitespace-nowrap">
                                       {periodo(missao)}
                                    </TableCell>
                                    <TableCell>
                                       <Locais locais={missao.localidades} />
                                    </TableCell>
                                    <TableCell className="text-right">
                                       <Button
                                          variant="ghost"
                                          size="xs"
                                          aria-expanded={aberta}
                                          onClick={() =>
                                             alternar(missao.missao_id)
                                          }
                                       >
                                          <Contagem
                                             missao={missao}
                                             aberta={aberta}
                                          />
                                       </Button>
                                    </TableCell>
                                 </TableRow>
                                 {aberta && (
                                    <TableRow>
                                       <td colSpan={4}>
                                          <Etapas missao={missao} />
                                       </td>
                                    </TableRow>
                                 )}
                              </TableBody>
                           );
                        })}
                     </Table>
                  </div>
               )}
            </>
         )}
      </div>
   );
}

const periodo = ({ primeira_data, ultima_data }: MissaoComLocEsp) =>
   primeira_data === ultima_data
      ? isoDateToString(primeira_data)
      : `${isoDateToString(primeira_data)} – ${isoDateToString(ultima_data)}`;

/** A Ordem de Missão é o que o usuário reconhece e procura. */
function Om({ titulo }: { titulo: string | null }) {
   if (!titulo) return <span className="text-slate-500">Sem OM</span>;
   return (
      <span
         className="inline-block max-w-40 truncate align-bottom font-mono font-bold text-slate-900"
         title={`Ordem de Missão ${titulo}`}
      >
         OM {titulo}
      </span>
   );
}

function Contagem({
   missao,
   aberta,
}: {
   missao: MissaoComLocEsp;
   aberta: boolean;
}) {
   return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-slate-600">
         {contar(missao.total_etapas, ["etapa", "etapas"])}
         <HiChevronDown
            aria-hidden
            className={clsx("size-3.5", aberta && "rotate-180")}
         />
      </span>
   );
}

function Locais({ locais }: { locais: LocalidadeTocada[] }) {
   return (
      <span className="flex flex-wrap gap-x-3 gap-y-1">
         {locais.map((loc) => (
            <span
               key={loc.loc_esp_id}
               className="inline-flex items-center gap-1.5 whitespace-nowrap"
            >
               <GrupoBadge grupo={loc.grupo} />
               <span className="font-medium text-slate-900">{loc.cidade}</span>
               <span className="text-slate-500">{loc.uf}</span>
            </span>
         ))}
      </span>
   );
}

function Etapas({ missao }: { missao: MissaoComLocEsp }) {
   return (
      <ul
         aria-label="Etapas"
         className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50 text-xs"
      >
         {missao.etapas.map((etapa) => (
            <li
               key={etapa.etapa_id}
               className="flex flex-wrap items-center gap-x-3.5 gap-y-1 px-3.5 py-2 md:pl-7"
            >
               <span className="font-mono text-slate-600">
                  {isoDateToString(etapa.data)}
               </span>
               <span className="flex items-center gap-1.5 font-mono font-semibold">
                  {[etapa.origem, etapa.destino].map((icao, i) => {
                     const especial = etapa.icaos_loc_esp.includes(icao);
                     return (
                        <span key={i} className="flex items-center gap-1.5">
                           {i === 1 && <span aria-hidden>→</span>}
                           <span
                              className={clsx(
                                 "rounded border px-1.5 py-0.5",
                                 especial
                                    ? "border-slate-800 bg-slate-800 text-white"
                                    : "border-slate-200 bg-white text-slate-600"
                              )}
                              title={
                                 especial
                                    ? `${icao} — localidade especial`
                                    : icao
                              }
                           >
                              {icao}
                              {especial && (
                                 <span className="sr-only">
                                    {" "}
                                    (localidade especial)
                                 </span>
                              )}
                           </span>
                        </span>
                     );
                  })}
               </span>
               <span className="font-mono text-slate-600">{etapa.anv}</span>
            </li>
         ))}
      </ul>
   );
}
