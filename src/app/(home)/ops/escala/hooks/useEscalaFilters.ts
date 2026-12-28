"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useFuncoes } from "@/hooks/queries";
import { useQuadsTypes } from "@/hooks/queries/useQuads";
import type { EscalaSort } from "services/routes/ops/escala";
import { isDataIsoValida, todayIso } from "utils/dateHandler";

interface EscalaFiltersState {
   date_start: string;
   date_end: string;
   tipo_quad_id: number | null;
   funcs: string[];
   sort: EscalaSort;
}

/** Os mesmos de `ESCALA_ELIGIBLE_GROUPS` na API, que recusa os demais. */
const GRUPOS = new Set(["sobr", "nasc", "local", "inter"]);

const STORAGE_KEY = "escala.filters";
const VALID_SORTS: EscalaSort[] = ["horas_voo", "quads_asc"];

/**
 * Puxa uma janela que ficou no passado de volta para hoje.
 *
 * O estado inteiro é persistido no localStorage, datas incluídas — então na
 * sessão seguinte o filtro voltava com a data de ontem, abaixo do `min={today}`
 * do próprio input, e a consulta saía para uma janela passada sem nada na tela
 * indicando isso. Como CEMAL e desadaptação são calculados contra `date_end`,
 * a escala inteira vinha datada de ontem. O default do módulo também não
 * salvava: `todayIso()` roda uma vez, na carga.
 */
function clampToToday(filters: EscalaFiltersState): EscalaFiltersState {
   const today = todayIso();
   // O fim só se move se ficar antes do início: uma janela que atravessa hoje
   // mantém a data final que o usuário escolheu.
   const start = filters.date_start < today ? today : filters.date_start;
   const end = filters.date_end < start ? start : filters.date_end;
   if (start === filters.date_start && end === filters.date_end) return filters;
   return { ...filters, date_start: start, date_end: end };
}

function parseFromUrl(
   sp: URLSearchParams,
   fallback: EscalaFiltersState
): { value: EscalaFiltersState; hasAny: boolean } {
   const date_start = sp.get("date_start");
   const date_end = sp.get("date_end");
   const tipo_quad_id = sp.get("tipo_quad_id");
   const funcs = sp.get("funcs");
   const sortParam = sp.get("sort");

   const hasAny = Boolean(
      date_start || date_end || tipo_quad_id || funcs || sortParam
   );

   const parsedTipo =
      tipo_quad_id !== null && tipo_quad_id !== ""
         ? Number.parseInt(tipo_quad_id, 10)
         : fallback.tipo_quad_id;

   const parsedSort = VALID_SORTS.includes(sortParam as EscalaSort)
      ? (sortParam as EscalaSort)
      : fallback.sort;

   return {
      value: {
         date_start: isDataIsoValida(date_start ?? "")
            ? date_start
            : fallback.date_start,
         date_end: isDataIsoValida(date_end ?? "")
            ? date_end
            : fallback.date_end,
         tipo_quad_id:
            Number.isFinite(parsedTipo) && (parsedTipo ?? 0) > 0
               ? (parsedTipo as number)
               : fallback.tipo_quad_id,
         funcs: funcs ? funcs.split(",").filter(Boolean) : fallback.funcs,
         sort: parsedSort,
      },
      hasAny,
   };
}

function toQueryString(filters: EscalaFiltersState): string {
   const sp = new URLSearchParams();
   if (filters.date_start) sp.set("date_start", filters.date_start);
   if (filters.date_end) sp.set("date_end", filters.date_end);
   if (filters.tipo_quad_id !== null) {
      sp.set("tipo_quad_id", String(filters.tipo_quad_id));
   }
   if (filters.funcs.length > 0) sp.set("funcs", filters.funcs.join(","));
   if (filters.sort) sp.set("sort", filters.sort);
   return sp.toString();
}

export function useEscalaFilters() {
   const router = useRouter();
   const searchParams = useSearchParams();
   const [filters, setFilters] = usePersistedState<EscalaFiltersState>(
      STORAGE_KEY,
      {
         date_start: todayIso(),
         date_end: todayIso(),
         tipo_quad_id: null,
         funcs: [],
         sort: "quads_asc",
      }
   );
   const initialized = useRef(false);
   const [iniciado, setIniciado] = useState(false);
   // O mais recente, ainda que o render dele não tenha saído: a data gravada na
   // saída do campo e o clique que a tirou dele vêm no mesmo gesto.
   const atual = useRef(filters);

   useEffect(() => {
      if (initialized.current) return;
      initialized.current = true;
      setIniciado(true);

      const sp = new URLSearchParams(searchParams.toString());
      const { value, hasAny } = parseFromUrl(sp, filters);

      // Vale para as duas origens: tanto o que veio do localStorage quanto um
      // link antigo colado na barra de endereço podem trazer data vencida.
      const resolved = clampToToday(hasAny ? value : filters);
      atual.current = resolved;
      const next = toQueryString(resolved);

      // `clampToToday` devolve o MESMO objeto quando não há nada a corrigir,
      // então a comparação por identidade cobre as duas origens: só grava se a
      // URL trouxe filtro novo ou se a data precisou ser puxada para hoje.
      if (resolved !== filters) setFilters(resolved);
      if (next) router.replace(`?${next}`, { scroll: false });
   }, []);

   const mudar = (mudanca: Partial<EscalaFiltersState>) => {
      atual.current = { ...atual.current, ...mudanca };
      // Fora da transição em que o campo de data grava: nela, a data aceita só
      // chegaria à tela com a resposta da rota, e uma recusada logo depois
      // devolveria o campo à anterior.
      queueMicrotask(() => setFilters(atual.current));
      // Aqui, e não num efeito: o clique num link do menu também tira o foco da
      // data. O efeito da URL rodaria depois dele e desfaria a navegação; o da
      // memória, com a tela já desmontada, não rodaria.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(atual.current));
      router.replace(`?${toQueryString(clampToToday(atual.current))}`, {
         scroll: false,
      });
   };

   // Pelo `atual`: a outra data pode ter mudado no mesmo gesto. Com o foco no
   // início, o fim que ele ultrapassa só é ajustado na leitura: as setas do
   // calendário gravam cada dia por onde passam, e o Esc precisa trazê-lo de
   // volta.
   const gravarData = (campo: "date_start" | "date_end", valor: string) => {
      if (!isDataIsoValida(valor) || valor < todayIso()) return false;
      const { date_start } = clampToToday(atual.current);
      if (campo === "date_end" && valor < date_start) return false;
      mudar({ [campo]: valor });
      return true;
   };

   /** Ao sair do início, o período mostrado passa a ser o guardado. */
   const fecharPeriodo = () => {
      const periodo = clampToToday(atual.current);
      if (periodo !== atual.current) mudar(periodo);
   };

   const funcoes = useFuncoes();
   const consultaTipos = useQuadsTypes();
   const tipos = useMemo(
      () =>
         consultaTipos.data
            ?.filter((grupo) => GRUPOS.has(grupo.short))
            .flatMap((grupo) =>
               grupo.types.map((tipo) => ({
                  id: tipo.id,
                  // Com o grupo: "preto" existe em mais de um.
                  label: `${grupo.long.charAt(0).toUpperCase()}${grupo.long.slice(1)} · ${tipo.long.toUpperCase()}`,
               }))
            ),
      [consultaTipos.data]
   );

   // Só vale o que ainda é opção: o salvo pode ser de outra organização, ou de
   // um cadastro que mudou.
   const [tentandoFuncoes, setTentandoFuncoes] = useState(false);
   const semFuncoes = funcoes.isError || tentandoFuncoes;
   // Não `isError`: sem dado, ele volta a `false` durante a nova tentativa.
   const semTipos = !tipos && consultaTipos.errorUpdateCount > 0;
   const filtros: EscalaFiltersState = {
      // De novo aqui: a tela pode atravessar a meia-noite aberta, e o início
      // escolhido pode passar do fim.
      ...clampToToday(filters),
      tipo_quad_id:
         !tipos || tipos.some((t) => t.id === filters.tipo_quad_id)
            ? filters.tipo_quad_id
            : null,
      funcs:
         semFuncoes || funcoes.isLoading
            ? filters.funcs
            : funcoes.principais
                 .map((f) => f.cod)
                 .filter((cod) => filters.funcs.includes(cod)),
   };

   return {
      filtros,
      mudar,
      gravarData,
      fecharPeriodo,
      /** Os filtros já foram lidos e conferidos: antes disso, a consulta sairia
       *  com um valor que não vale mais. */
      pronto:
         iniciado &&
         (!!tipos || semTipos) &&
         (semFuncoes || !funcoes.isLoading),
      consultaTipos,
      tipos,
      semTipos,
      funcoes,
      semFuncoes,
      tentandoFuncoes,
      tentarFuncoes: () => {
         setTentandoFuncoes(true);
         funcoes.refetch().finally(() => setTentandoFuncoes(false));
      },
   };
}
