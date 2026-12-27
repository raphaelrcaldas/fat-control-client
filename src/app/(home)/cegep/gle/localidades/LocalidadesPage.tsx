"use client";

import clsx from "clsx";
import { HiChevronRight } from "react-icons/hi";
import { TbMapPin } from "react-icons/tb";

import { ListFilters } from "@/components/lista/ListFilters";
import { LinhaLista } from "@/components/lista/MilitarRow";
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
import { nomeContem } from "@/utils/buscaNome";
import {
   fusoLabel,
   GRUPO_A,
   GRUPO_B,
   grupoLetra,
   type LocEsp,
} from "services/routes/cegep/gle";
import { contar } from "utils/plural";

import { EsqueletoLista } from "@/components/lista/EsqueletoLista";
import { focarAba } from "@/components/ui/tabs";
import { GrupoBadge } from "../components/GrupoBadge";

const COLUNAS = ["Município", "UF", "Grupo", "Fuso", "Aeródromos"];
export const SEM_FILTRO = { busca: "", grupo: "", uf: "" };
const SEM_ICAO = "sem aeródromo";

export function LocalidadesPage({
   consulta,
   filtro,
   onFiltrar,
   onAbrir,
}: {
   consulta: ReturnType<typeof useLocalidades>;
   filtro: typeof SEM_FILTRO;
   onFiltrar: (filtro: typeof SEM_FILTRO) => void;
   onAbrir: (localidade: LocEsp) => void;
}) {
   const { data, isError, isFetching, error, refetch } = consulta;
   const { busca, grupo, uf } = filtro;
   const mudar = (parte: Partial<typeof SEM_FILTRO>) =>
      onFiltrar({ ...filtro, ...parte });

   const lista = data
      ?.filter(
         (l) =>
            (!grupo || l.grupo === Number(grupo)) &&
            (!uf || l.cidade.uf === uf) &&
            nomeContem(busca, l.cidade.nome, ...l.icaos)
      )
      .toSorted((a, b) => a.cidade.nome.localeCompare(b.cidade.nome, "pt-BR"));
   const ufs = [...new Set(data?.map((l) => l.cidade.uf))].sort();
   const temFiltro = Boolean(busca || grupo || uf);
   const limpar = () => onFiltrar(SEM_FILTRO);
   const chips = [
      grupo && {
         key: "grupo",
         label: `Grupo ${grupoLetra(Number(grupo))}`,
         onRemove: () => mudar({ grupo: "" }),
      },
      uf && { key: "uf", label: uf, onRemove: () => mudar({ uf: "" }) },
   ].filter(Boolean) as { key: string; label: string; onRemove: () => void }[];

   return (
      <div className="space-y-2 pt-2">
         {isError && data && (
            <StaleNotice onRetry={refetch} retrying={isFetching} />
         )}
         <ListFilters
            className="border-0 p-0"
            busca={{
               label: "Buscar por município ou ICAO",
               placeholder: "Município ou ICAO",
               value: busca,
               onChange: (busca) => mudar({ busca }),
            }}
            chips={chips}
            onClear={limpar}
            resultado={
               lista
                  ? `Ver ${contar(lista.length, ["localidade", "localidades"])}`
                  : "Ver localidades"
            }
         >
            <div className="md:w-40">
               <NativeSelect
                  aria-label="Grupo"
                  value={grupo}
                  onChange={(e) => mudar({ grupo: e.target.value })}
               >
                  <option value="">Todos os grupos</option>
                  <option value={GRUPO_A}>Grupo A</option>
                  <option value={GRUPO_B}>Grupo B</option>
               </NativeSelect>
            </div>
            <div className="md:w-36">
               <NativeSelect
                  aria-label="UF"
                  value={uf}
                  onChange={(e) => mudar({ uf: e.target.value })}
               >
                  <option value="">Todas as UFs</option>
                  {ufs.map((sigla) => (
                     <option key={sigla}>{sigla}</option>
                  ))}
               </NativeSelect>
            </div>
         </ListFilters>

         {isError && !data ? (
            <ErrorState
               title="Não foi possível carregar as localidades"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : !lista ? (
            <EsqueletoLista nome="as localidades" colunas={COLUNAS} />
         ) : lista.length === 0 ? (
            <EmptyState
               icon={TbMapPin}
               title={
                  temFiltro
                     ? "Nenhuma localidade para este filtro"
                     : "Nenhuma localidade especial cadastrada"
               }
               description={
                  temFiltro
                     ? "Ajuste a busca, o grupo ou a UF."
                     : "Cadastre os municípios classificados como localidade especial para que as etapas de voo passem a ser identificadas."
               }
               action={
                  temFiltro && (
                     <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                           limpar();
                           // O botão some com o filtro.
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
                  {lista.map((l) => (
                     <li key={l.id}>
                        <button
                           type="button"
                           aria-haspopup="dialog"
                           onClick={() => onAbrir(l)}
                           className="focus-visible:ring-primary flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-600 outline-hidden focus-visible:ring-2 focus-visible:ring-inset active:bg-slate-50"
                        >
                           <GrupoBadge grupo={l.grupo} />
                           <span className="min-w-0 flex-1">
                              <span className="block truncate">
                                 <span className="font-bold text-slate-900">
                                    {l.cidade.nome}
                                 </span>{" "}
                                 {l.cidade.uf}
                              </span>
                              <span className="block">
                                 {fusoLabel(l.fuso)} ·{" "}
                                 <span className="font-mono">
                                    {l.icaos.join(" · ") || SEM_ICAO}
                                 </span>
                              </span>
                           </span>
                           <HiChevronRight
                              aria-hidden
                              className="size-4 shrink-0 text-slate-400"
                           />
                        </button>
                     </li>
                  ))}
               </ul>
               <Table
                  containerClassName="max-md:hidden"
                  className="text-slate-700 [--cell-px:--spacing(3.5)]"
               >
                  <TableHeader>
                     <TableRow>
                        {COLUNAS.map((coluna) => (
                           <TableHead key={coluna}>{coluna}</TableHead>
                        ))}
                        <TableHead className="w-16">
                           <span className="sr-only">Detalhes</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {lista.map((l) => (
                        <LinhaLista
                           key={l.id}
                           nome={`${l.cidade.nome} - ${l.cidade.uf}`}
                           onOpen={() => onAbrir(l)}
                        >
                           <TableCell className="w-1/4 max-w-0">
                              <span
                                 className="block truncate font-bold text-slate-900"
                                 title={l.cidade.nome}
                              >
                                 {l.cidade.nome}
                              </span>
                           </TableCell>
                           <TableCell>{l.cidade.uf}</TableCell>
                           <TableCell>
                              <GrupoBadge grupo={l.grupo} />
                           </TableCell>
                           <TableCell className="whitespace-nowrap">
                              {fusoLabel(l.fuso)}
                           </TableCell>
                           <TableCell>
                              <span className="flex flex-wrap gap-1 font-mono font-semibold">
                                 {l.icaos.map((icao) => (
                                    <span
                                       key={icao}
                                       className="rounded border border-slate-200 bg-slate-50 px-1.5"
                                    >
                                       {icao}
                                    </span>
                                 ))}
                              </span>
                              {l.icaos.length === 0 && (
                                 <span
                                    className="text-amber-700"
                                    title="Sem ICAO, esta localidade não aparece na pesquisa de etapas"
                                 >
                                    {SEM_ICAO}
                                 </span>
                              )}
                           </TableCell>
                        </LinhaLista>
                     ))}
                  </TableBody>
               </Table>
            </div>
         )}
      </div>
   );
}
