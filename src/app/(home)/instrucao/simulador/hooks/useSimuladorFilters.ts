"use client";

import { startTransition, useEffect, useMemo } from "react";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { todayIso } from "@/../utils/dateHandler";
import { getYearOptions } from "@/../utils/years";
import { useSimuladorDuplas } from "./useSimuladorDuplas";

function getCurrentYear(): number {
   return Number(todayIso().slice(0, 4));
}

export function useSimuladorFilters() {
   // Escritas pelo `setParams` compartilhado: ele compõe sobre a última query
   // pretendida, não sobre a do render — duas escritas seguidas (ex.: o
   // debounce do piloto e a troca de ano) não se desfazem. Ver
   // `docs/ai/notes/frontend-armadilhas.md`.
   const { searchParams, setParams: updateParams } = useSearchParamsUpdater();
   const currentYear = getCurrentYear();

   const rawAno = searchParams.get("ano") ?? "";
   const urlAno = /^\d{4}$/.test(rawAno) ? rawAno : String(currentYear);
   const anoUrl = Number(urlAno);
   const urlPiloto = searchParams.get("piloto") ?? "";

   useEffect(() => {
      if (rawAno === urlAno) return;

      updateParams({ ano: urlAno });
      // Semeia o default somente na primeira montagem. Mudanças posteriores
      // são feitas pelos handlers ou pela navegação do navegador.
   }, []);

   // Piloto: rascunho local + gravação adiada na URL. `useCampoDaUrl` ignora o
   // eco das próprias gravações (apagar o campo antes do commit de uma
   // gravação anterior não ressuscita o texto) e adota a URL que vem por fora.
   const [filterPiloto, setFilterPiloto, limparPiloto] = useCampoDaUrl(
      urlPiloto,
      (value) => updateParams({ piloto: value || undefined }),
      350
   );
   // O filtro é local (não vai à API): segue o rascunho com a mesma pausa de
   // antes.
   const debouncedPiloto = useDebouncedValue(filterPiloto, 350);

   // Ano: a escolha vale na hora (select, chip, Limpar) e a URL só a alcança
   // no commit. O ano que alimenta a consulta segue a URL (`anoUrl`): não
   // dispara por uma escolha que a navegação pode descartar.
   const [anoExibido, escolherAno] = useEscolhaDaUrl(urlAno, (ano) =>
      updateParams({ ano })
   );

   // A troca de ano por select abre o ano inteiro, sem herdar a busca
   // anterior: o campo zera já (fora da transição, o rascunho é `useState`) e
   // ano e piloto saem numa só escrita (um único router.replace), dentro da
   // transição que segura o ano otimista até o commit.
   const escolherAnoSemPiloto = (ano: string) => {
      limparPiloto();
      startTransition(() => {
         escolherAno(ano, { gravar: false });
         updateParams({ ano, piloto: undefined });
      });
   };

   const handleAnoChange = escolherAnoSemPiloto;

   const clearFilters = () => escolherAnoSemPiloto(String(currentYear));

   const removeAnoFilter = () => escolherAno(String(currentYear));

   const removePilotoFilter = () => {
      limparPiloto();
      updateParams({ piloto: undefined });
   };

   const duplaState = useSimuladorDuplas(anoUrl);

   // Ao limpar o campo (inclusive numa troca de ano), remove o filtro sem
   // esperar o debounce antigo expirar.
   const termo = filterPiloto.trim()
      ? debouncedPiloto.trim().toLowerCase()
      : "";

   const filteredDuplas = useMemo(() => {
      if (!termo) {
         return { displayed: duplaState.duplas, matched: duplaState.duplas };
      }

      const matched = duplaState.duplas.filter((dupla) =>
         dupla.pilots.some(
            (pilot) =>
               pilot.nome_guerra.toLowerCase().includes(termo) ||
               pilot.trig.toLowerCase().includes(termo)
         )
      );

      return { displayed: matched, matched };
   }, [termo, duplaState.duplas]);

   const { displayed: duplas, matched } = filteredDuplas;

   const anoExibidoNum = Number(anoExibido);
   const yearOptions = getYearOptions({ incluir: [anoUrl, anoExibidoNum] });

   // "Tem filtro" pelo que o operador vê (ano escolhido, texto do campo), não
   // pela URL, que só chega no commit.
   const anoActive = anoExibidoNum !== currentYear;
   const pilotoActive = filterPiloto.trim().length > 0;
   const activeFilterCount = (anoActive ? 1 : 0) + (pilotoActive ? 1 : 0);

   // A lista em tela foi filtrada, pelo ano da URL comitada (a consulta) e pelo
   // termo aplicado: é isso que as duplas, ou a falta delas, representam.
   // Entre o "Limpar" e o commit, uma lista vazia ainda é a do ano antigo.
   const listaFiltrada = anoUrl !== currentYear || termo !== "";

   return {
      isLoading: duplaState.isLoading,
      isFetching: duplaState.isFetching,
      isPlaceholderData: duplaState.isPlaceholderData,
      isError: duplaState.isError,
      refetch: duplaState.refetch,
      duplas,
      // Antes do filtro de piloto: o aviso de erro precisa saber se há dados
      // em cache, não se o filtro deixou algum à mostra.
      hasDuplas: duplaState.duplas.length > 0,
      anoUrl,
      anoExibido: anoExibidoNum,
      currentYear,
      yearOptions,
      filterPiloto,
      setFilterPiloto,
      handleAnoChange,
      removeAnoFilter,
      removePilotoFilter,
      clearFilters,
      activeFilterCount,
      hasActiveFilters: activeFilterCount > 0,
      listaFiltrada,
      anoActive,
      pilotoActive,
      totalDuplas: matched.length,
      isRefetching: !duplaState.isLoading && duplaState.isFetching,
   };
}
